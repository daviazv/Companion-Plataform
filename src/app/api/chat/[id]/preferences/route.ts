import { z } from 'zod';
import { col, lockOwner, transaction } from '@/database';
import { narrativeEventIds } from '@/engines/behavior/events';
import { checkInIntervals, nextCheckIn } from '@/engines/behavior/check-in';
import { validTimezone } from '@/engines/behavior/routine';
import { session } from '@/modules/auth/session';
import { validReplyId } from '@/modules/chat/history';
import { sameOrigin } from '@/modules/security/origin';

const hour = z.number().int().min(0).max(23);
const checkIn = z.object({
  enabled: z.boolean(),
  intervalHours: z.literal(checkInIntervals),
  timezone: z.string().max(80).refine(validTimezone),
  quietStart: hour,
  quietEnd: hour,
}).strict().refine(value => value.quietStart !== value.quietEnd);

const schema = z.object({
  pinned: z.boolean().optional(),
  narrativeEvent: z.enum(narrativeEventIds).nullable().optional(),
  consecutiveReplies: z.boolean().optional(),
  archived: z.boolean().optional(),
  narrative: z.object({ setting: z.string().trim().max(300), situation: z.string().trim().max(600) }).strict().optional(),
  routine: z.object({
    enabled: z.boolean(), timezone: z.string().max(80).refine(validTimezone),
    morning: z.string().max(300), afternoon: z.string().max(300), evening: z.string().max(300),
  }).optional(),
  checkIn: checkIn.optional(),
}).strict();

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const { id } = await params;
  if (!validReplyId(id)) return new Response(null, { status: 404 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !Object.keys(parsed.data).length) return new Response('Preferências inválidas.', { status: 400 });

  const owner = account.user.id;
  const preferences = parsed.data.checkIn;
  const exists = await transaction(async session => {
    await lockOwner(owner, session);
    const filter = { id, owner_id: owner };
    const companion = await col('companions').findOne(filter, { session });
    if (!companion) return false;
    let schedule = {};
    if (preferences) {
      const newest = preferences.enabled ? await col('messages').find({ companion_id: id }, { session, projection: { created_at: 1, edited_at: 1 } })
        .sort({ created_at: -1, id: -1 }).limit(1).next() : null;
      schedule = { next_check_in_at: !preferences.enabled ? null : newest
        ? nextCheckIn(new Date(newest.edited_at ?? newest.created_at), preferences) : new Date() };
    }
    await col('companions').updateOne(filter, { $set: { ...parsed.data, ...schedule } }, { session });
    return true;
  });
  return new Response(null, { status: exists ? 204 : 404 });
}
