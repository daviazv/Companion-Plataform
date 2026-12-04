import { z } from 'zod';
import { session } from '@/modules/auth/session';
import { changeGroup, groupAction, readGroup } from '@/modules/groups/store';
import { sameOrigin } from '@/modules/security/origin';
import { enforceRate } from '@/modules/security/rate';

type Route = { params: Promise<{ id: string }> };
const cursorValue = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)).optional();
const cursorSchema = z.object({ before: cursorValue, after: cursorValue }).refine(cursor => cursor.before === undefined || cursor.after === undefined);

export async function GET(request: Request, { params }: Route) {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const cursor = cursorSchema.safeParse({ after: query.get('after') ?? undefined, before: query.get('before') ?? undefined });
  if (!cursor.success) return new Response(null, { status: 400 });
  const { status, ...result } = await readGroup(id, account.user.id, cursor.data);
  return Response.json(result, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request, { params }: Route) {
  const account = await session();
  if (!account || !sameOrigin(request)) return new Response(null, { status: 403 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const input = groupAction.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'Confira os dados e tente novamente.' }, { status: 400 });
  const limited = await enforceRate(account.user.id, input.data.action === 'message' ? 'groupMessage' : 'groupManagement');
  if (limited) return limited;
  const { status, ...result } = await changeGroup(id, account.user.id, input.data);
  return Response.json(result, { status });
}
