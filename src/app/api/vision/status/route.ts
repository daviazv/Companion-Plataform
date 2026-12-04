import { allowedVisionModel } from '@/modules/ai/models';
import { session } from '@/modules/auth/session';

export async function GET() {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  return Response.json({ available: Boolean(await allowedVisionModel(account.user.id)) }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
