import { col } from '@/database';
import { session } from '@/modules/auth/session';
import { validReplyId } from '@/modules/chat/history';
import { readChatImage } from '@/modules/storage/chat-images';

export async function GET(_: Request, { params }: { params: Promise<{ id: string; messageId: string }> }) {
  const account = await session();
  const { id, messageId } = await params;
  if (!account || !validReplyId(id) || !validReplyId(messageId)) return new Response(null, { status: 404 });
  const companion = await col('companions').findOne({ id, owner_id: account.user.id }, { projection: { id: 1 } });
  if (!companion) return new Response(null, { status: 404 });
  const message = await col('messages').findOne({ id: messageId, companion_id: id, image: true }, { projection: { id: 1 } });
  if (!message) return new Response(null, { status: 404 });
  try {
    return new Response(new Uint8Array(await readChatImage(id, messageId)), {
      headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
