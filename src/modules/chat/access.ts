import type { ClientSession } from 'mongodb';
import { col } from '@/database';

export async function isChatEligible(owner: string, companionId: string, limit: number, session?: ClientSession): Promise<boolean> {
  if (!Number.isSafeInteger(limit) || limit <= 0) return false;
  const eligible = await col('companions').find({ owner_id: owner }, { session, projection: { id: 1 } })
    .sort({ created_at: 1, id: 1 }).limit(limit).toArray();
  return eligible.some(row => row.id === companionId);
}
