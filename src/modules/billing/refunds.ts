import { col, insert, lockOwner, transaction } from '@/database';
import { ensureMode } from './service';

export type RefundRecord = { orderId: string; reference: string; amountCents: number };

/** Record an externally confirmed full refund. This operation never requests a transfer. */
export async function recordRefund(actor: string, sandbox: boolean, refund: RefundRecord): Promise<number> {
  const filter = { id: refund.orderId, sandbox };
  const order = await col('billing_orders').findOne(filter, { projection: { owner_id: 1 } });
  if (!order) return 404;

  return transaction(async session => {
    await lockOwner(order.owner_id, session);
    await ensureMode(session, sandbox);
    const options = { session };
    const current = await col('billing_orders').findOne({ ...filter, owner_id: order.owner_id }, options);
    if (!current) return 404;

    const providerId = current.provider_id;
    if (typeof providerId !== 'string' || !providerId || providerId.startsWith('sbx_') !== sandbox) return 409;
    if (current.price_cents !== refund.amountCents) return 422;
    if (current.status === 'refunded') {
      return current.refund?.reference === refund.reference && current.refund?.amount_cents === refund.amountCents ? 200 : 409;
    }
    if (current.status !== 'paid') return 409;

    // Serialize receipt use across accounts so concurrent attempts cannot claim the same proof.
    await lockOwner('__billing_refunds__', session);
    if (await col('billing_orders').findOne({ sandbox, 'refund.reference': refund.reference }, options)) return 409;

    const now = new Date();
    const owner = current.owner_id;
    const wallets = col('token_wallets');
    if (current.kind === 'package') {
      await wallets.updateOne({ owner_id: owner, wallet_key: 'extra:' + current.id }, { $min: { expires_at: now } }, options);
    } else {
      const periods = col('subscription_periods');
      const period = await periods.findOne({ order_id: current.id, owner_id: owner }, options);
      if (period) {
        await periods.updateOne({ _id: period._id }, {
          $min: { ends_at: now },
          $set: { refunded_at: now },
        }, options);
        await wallets.updateOne({ owner_id: owner, wallet_key: 'paid:' + period.id }, { $min: { expires_at: now } }, options);
      }
    }
    await col('billing_orders').updateOne({ _id: current._id }, {
      $set: {
        status: 'refunded', pix_code: null, qr_base64: null,
        refund: { reference: refund.reference, amount_cents: refund.amountCents, recorded_at: now },
      },
    }, options);
    await insert('audit_logs', {
      actor, action: 'refund_recorded', target: current.id,
      details: { amount_cents: refund.amountCents, reference: refund.reference, sandbox },
    }, session);
    return 200;
  });
}
