import { z } from 'zod';
import { col } from '@/database';
import { billingMode } from '@/integrations/zpay/client';
import { staff } from '@/modules/admin/access';
import { recordRefund } from '@/modules/billing/refunds';
import { sameOrigin } from '@/modules/security/origin';
import { boundedBody } from '@/modules/storage/policy';

const schema = z.object({
  orderId: z.string().uuid(),
  reference: z.string().trim().min(6).max(128).regex(/^[A-Za-z0-9_./:-]+$/),
  amountCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  externallyConfirmed: z.literal(true),
}).strict();
const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  if ((await staff())?.role !== 'owner') return new Response(null, { status: 403 });
  let sandbox: boolean;
  try { sandbox = billingMode(); } catch { return Response.json({ enabled: false, orders: [] }, { headers }); }
  const id = new URL(request.url).searchParams.get('order');
  if (id !== null && !z.string().uuid().safeParse(id).success) return new Response('ID do pedido inválido.', { status: 400, headers });
  const orders = await col('billing_orders').find({
    sandbox, status: { $in: ['paid', 'refunded'] }, provider_id: { $type: 'string' }, ...(id ? { id } : {}),
  }, { projection: { _id: 0, id: 1, plan_id: 1, price_cents: 1, status: 1, provider_id: 1, paid_at: 1, refund: 1 } })
    .sort({ paid_at: -1 }).limit(30).toArray();
  return Response.json({ enabled: true, sandbox, orders }, { headers });
}

export async function POST(request: Request) {
  const actor = await staff();
  if (actor?.role !== 'owner' || !sameOrigin(request)) return new Response(null, { status: 403 });
  let sandbox: boolean;
  try { sandbox = billingMode(); } catch { return new Response('Modo financeiro indisponível.', { status: 503, headers }); }
  const input = await boundedBody(request.body, 4096).then(bytes => JSON.parse(bytes.toString('utf8'))).catch(() => null);
  const parsed = schema.safeParse(input);
  if (!parsed.success) return new Response('Informe a referência, o valor e a confirmação externa.', { status: 400, headers });
  try {
    const status = await recordRefund(actor.id, sandbox, parsed.data);
    if (status === 200) return Response.json({ status: 'refunded' }, { headers });
    const messages: Record<number, string> = {
      404: 'Pedido não encontrado neste ambiente.',
      409: 'O estado do pedido ou a referência impede o registro.',
      422: 'O valor informado precisa corresponder ao valor integral do pedido.',
    };
    return new Response(messages[status], { status, headers });
  } catch {
    return new Response('Não foi possível registrar o estorno neste ambiente.', { status: 503, headers });
  }
}
