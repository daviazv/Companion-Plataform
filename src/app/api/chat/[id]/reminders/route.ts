import { z } from 'zod';
import { col, insert, lockOwner, transaction } from '@/database';
import { validTimezone } from '@/engines/behavior/routine';
import { annualReminderStart } from '@/modules/notifications/anniversary';
import { session } from '@/modules/auth/session';
import { validReplyId } from '@/modules/chat/history';
import { MAX_PENDING_REMINDERS, MAX_REMINDER_DAYS } from '@/modules/notifications/reminders';
import { sameOrigin } from '@/modules/security/origin';
import { enforceRate } from '@/modules/security/rate';
import { boundedBody } from '@/modules/storage/policy';

type Params = { params: Promise<{ id: string }> };
const bodySchema = z.object({
  id: z.string().uuid(),
  text: z.string().trim().min(1).max(240),
  dueAt: z.iso.datetime(),
  annual: z.object({
    local: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    timezone: z.string().min(1).max(80).refine(validTimezone),
  }).strict().optional(),
}).strict();
const headers = { 'Cache-Control': 'private, no-store' };
const projection = { _id: 0 as const, id: 1, text: 1, due_at: 1, delivered_at: 1, last_delivered_at: 1, annual: 1 };

export async function GET(_: Request, { params }: Params) {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  const { id } = await params;
  const owner = account.user.id;
  if (!validReplyId(id) || !await col('companions').findOne({ id, owner_id: owner })) {
    return new Response(null, { status: 404 });
  }
  const reminders = await col('chat_reminders').find({ companion_id: id, owner_id: owner }, { projection })
    .sort({ delivered_at: 1, due_at: -1 }).limit(40).toArray();
  return Response.json({ reminders, deliveryConfigured: (process.env.MAINTENANCE_SECRET?.length ?? 0) >= 32 }, { headers });
}

export async function POST(request: Request, { params }: Params) {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const { id } = await params;
  if (!validReplyId(id)) return new Response(null, { status: 404 });
  const limited = await enforceRate(account.user.id, 'reminder');
  if (limited) return limited;
  const input = await boundedBody(request.body, 4096).then(buffer => JSON.parse(buffer.toString('utf8'))).catch(() => null);
  const parsed = bodySchema.safeParse(input);
  if (!parsed.success) return new Response('Preencha o lembrete e escolha uma data válida.', { status: 400 });
  const { id: reminderId, text, dueAt, annual } = parsed.data;
  const due = new Date(dueAt);
  if (annual) {
    try {
      if (+annualReminderStart(annual) !== +due) throw Error('Horário divergente');
    } catch {
      return new Response('Confirme a data e o fuso da recorrência anual.', { status: 422, headers });
    }
  }
  const owner = account.user.id;
  const result = await transaction(async session => {
    await lockOwner(owner, session);
    const options = { session };
    if (!await col('companions').findOne({ id, owner_id: owner }, options)) return { status: 404 };
    const filter = { owner_id: owner, companion_id: id };
    const existing = await col('chat_reminders').findOne({ owner_id: owner, id: reminderId }, { ...options, projection: { ...projection, companion_id: 1, initial_due_at: 1 } });
    if (existing) {
      return existing.companion_id === id && existing.text === text && +(existing.initial_due_at ?? existing.due_at) === +due &&
          existing.annual?.local === annual?.local && existing.annual?.timezone === annual?.timezone
        ? { status: 200, row: {
          id: reminderId, text, due_at: existing.due_at, delivered_at: existing.delivered_at,
          last_delivered_at: existing.last_delivered_at, annual: existing.annual,
        } } : { status: 409 };
    }
    const now = Date.now();
    if (!Number.isFinite(+due) || +due <= now || +due > now + MAX_REMINDER_DAYS * 86_400_000) return { status: 422 };
    if (await col('chat_reminders').countDocuments({ owner_id: owner, delivered_at: null }, options) >= MAX_PENDING_REMINDERS) {
      return { status: 429 };
    }
    const row = { id: reminderId, text, due_at: due, delivered_at: null, ...(annual ? { annual } : {}) };
    await insert('chat_reminders', { ...filter, ...row, initial_due_at: due }, session);
    return { status: 201, row };
  });
  if (result.row) return Response.json(result.row, { status: result.status, headers });
  const errors: Record<number, string> = {
    409: 'O identificador já foi usado. Tente salvar novamente.',
    422: 'Escolha um horário futuro dentro dos próximos 365 dias.',
    429: 'O limite é de 20 lembretes pendentes por conta.',
  };
  return new Response(errors[result.status] ?? null, { status: result.status, headers });
}

export async function DELETE(request: Request, { params }: Params) {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const { id } = await params;
  const reminderId = new URL(request.url).searchParams.get('reminder') ?? '';
  if (!validReplyId(id) || !validReplyId(reminderId)) return new Response(null, { status: 404 });
  const owner = account.user.id;
  const status = await transaction(async session => {
    await lockOwner(owner, session);
    const options = { session };
    if (!await col('companions').findOne({ id, owner_id: owner }, options)) return 404;
    await col('chat_reminders').deleteOne({ id: reminderId, owner_id: owner, companion_id: id }, options);
    await col('notifications').deleteMany({ owner_id: owner, actor: 'reminders', kind: 'reminder', reminder_id: reminderId, companion_id: id }, options);
    return 204;
  });
  return new Response(null, { status, headers });
}
