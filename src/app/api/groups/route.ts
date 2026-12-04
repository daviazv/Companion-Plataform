import { session } from '@/modules/auth/session';
import { createGroup, listGroups, openGroup } from '@/modules/groups/store';
import { sameOrigin } from '@/modules/security/origin';
import { enforceRate } from '@/modules/security/rate';

export async function GET() {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  return Response.json(await listGroups(account.user.id), { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const account = await session();
  if (!account || !sameOrigin(request)) return new Response(null, { status: 403 });
  const input = createGroup.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'Informe um nome de 2 a 70 caracteres.' }, { status: 400 });
  const limited = await enforceRate(account.user.id, 'groupManagement');
  if (limited) return limited;
  const { status, ...result } = await openGroup(account.user.id, input.data.name);
  return Response.json(result, { status });
}
