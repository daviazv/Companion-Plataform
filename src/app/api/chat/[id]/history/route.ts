import { sameOrigin } from '@/modules/security/origin';
import { col, lockOwner, transaction } from '@/database';
import { session } from '@/modules/auth/session';
import { validReplyId } from '@/modules/chat/history';
import { leaseActive } from '@/modules/chat/mutation-policy';
import { removeChatImage } from '@/modules/storage/chat-images';
import { enforceRate } from '@/modules/security/rate';

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const account = await session();
  if (!account) return new Response(null, { status: 401 });
  if (!sameOrigin(request)) {
    return new Response(null, { status: 403 });
  }

  const { id } = await params;
  if (!validReplyId(id)) return new Response(null, { status: 404 });
  const owner = account.user.id;
  const limited = await enforceRate(owner, 'messageMutation');
  if (limited) return limited;

  const result = await transaction(async mongoSession => {
    await lockOwner(owner, mongoSession);
    const options = { session: mongoSession };
    const companion = await col('companions').findOne({ id, owner_id: owner }, options);
    if (!companion) return { status: 404, attachments: [] };

    const filter = { companion_id: id };
    const lease = await col('chat_leases').findOne(filter, options);
    if (leaseActive(lease?.expires_at)) return { status: 409, attachments: [] };

    const attachments = await col('messages').find(
      { ...filter, image: true }, { ...options, projection: { id: 1 } },
    ).toArray();
    await col('messages').deleteMany(filter, options);
    await col('companions').updateOne({ id, owner_id: owner }, { $unset: { chat_summary: '' } }, options);
    return { status: 204, attachments };
  });

  for (const attachment of result.attachments) {
    await removeChatImage(id, attachment.id).catch(() => console.error('Falha ao remover um anexo do histórico'));
  }
  return new Response(result.status === 409 ? 'Aguarde a geração terminar.' : null, { status: result.status });
}
