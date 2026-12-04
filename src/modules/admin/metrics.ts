import { col } from '@/database';

export const metricPeriods = [7, 30, 90] as const;
type Days = typeof metricPeriods[number];
type Flow = { _id: { sandbox: boolean; product: string }; total: number; orders: number };
type Model = {
  _id: string; requests: number; failed: number; tokens: number; usageSamples: number;
  averageDurationMs: number | null; estimatedCostMicro: number; costSamples: number;
};

function financialFlow(field: 'paid_at' | 'refund.recorded_at', start: Date, end: Date) {
  const refunded = field === 'refund.recorded_at';
  return col('billing_orders').aggregate<Flow>([
    { $match: {
      status: refunded ? 'refunded' : { $in: ['paid', 'refunded'] },
      [field]: { $gte: start, $lt: end },
      sandbox: { $in: [true, false] },
    } },
    { $group: {
      _id: { sandbox: '$sandbox', product: { $ifNull: ['$plan_id', 'Sem produto'] } },
      total: { $sum: refunded ? '$refund.amount_cents' : '$price_cents' },
      orders: { $sum: 1 },
    } },
  ], { maxTimeMS: 5000 }).toArray();
}

export async function adminMetrics(days: Days, now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const [sessions, subscriptions, pending, payments, refunds, usage] = await Promise.all([
    col('session').aggregate<{ total: number }>([
      { $match: { expiresAt: { $gt: now }, userId: { $exists: true, $ne: null } } },
      { $group: { _id: '$userId' } },
      { $count: 'total' },
    ], { maxTimeMS: 5000 }).toArray(),
    col('subscription_periods').aggregate<{ total: number }>([
      { $match: { starts_at: { $lte: now }, ends_at: { $gt: now } } },
      { $group: { _id: '$owner_id' } },
      { $count: 'total' },
    ], { maxTimeMS: 5000 }).toArray(),
    col('billing_orders').countDocuments({ status: 'pending' }, { maxTimeMS: 5000 }),
    financialFlow('paid_at', start, end),
    financialFlow('refund.recorded_at', start, end),
    col('ai_requests').aggregate<Model>([
      { $match: { created_at: { $gte: start, $lt: end }, model: { $type: 'string' } } },
      { $group: {
        _id: '$model',
        requests: { $sum: 1 },
        failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
        tokens: { $sum: '$total_tokens' },
        usageSamples: { $sum: { $cond: [{ $isNumber: '$total_tokens' }, 1, 0] } },
        averageDurationMs: { $avg: '$duration_ms' },
        estimatedCostMicro: { $sum: '$estimated_cost_micro' },
        costSamples: { $sum: { $cond: [{ $isNumber: '$estimated_cost_micro' }, 1, 0] } },
      } },
      { $sort: { requests: -1, _id: 1 } },
    ], { maxTimeMS: 5000 }).toArray(),
  ]);

  const productTotals = new Map<string, {
    sandbox: boolean; product: string; paid: number; refunds: number; paidOrders: number; refundOrders: number;
  }>();
  function add(rows: Flow[], field: 'paid' | 'refunds') {
    for (const row of rows) {
      const { sandbox, product } = row._id;
      const key = JSON.stringify([sandbox, product]);
      const productTotal = productTotals.get(key) ?? { sandbox, product, paid: 0, refunds: 0, paidOrders: 0, refundOrders: 0 };
      productTotal[field] = row.total;
      productTotal[field === 'paid' ? 'paidOrders' : 'refundOrders'] = row.orders;
      productTotals.set(key, productTotal);
    }
  }
  add(payments, 'paid');
  add(refunds, 'refunds');

  return {
    days, since: start,
    current: { signedInUsers: sessions[0]?.total ?? 0, subscribers: subscriptions[0]?.total ?? 0, pendingPayments: pending },
    finance: Array.from(productTotals.values()).sort((a, b) => Number(a.sandbox) - Number(b.sandbox) || b.paid - a.paid),
    models: usage.map(({ _id, ...model }) => ({ name: _id, ...model })),
  };
}
