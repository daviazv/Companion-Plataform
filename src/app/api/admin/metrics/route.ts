import { z } from 'zod';
import { staff } from '@/modules/admin/access';
import { adminMetrics, metricPeriods } from '@/modules/admin/metrics';

const daysSchema = z.literal(metricPeriods);
const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request) {
  if ((await staff())?.role !== 'owner') return new Response(null, { status: 403, headers });
  const value = new URL(request.url).searchParams.get('days');
  const parsed = daysSchema.safeParse(value === null ? 30 : Number(value));
  if (!parsed.success) return new Response('Escolha um período válido.', { status: 400, headers });
  try {
    return Response.json(await adminMetrics(parsed.data), { headers });
  } catch {
    return new Response('Não foi possível consultar os indicadores.', { status: 503, headers });
  }
}
