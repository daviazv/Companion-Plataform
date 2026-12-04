import { nextAnniversary, type AnnualReminder } from './anniversary';
import { col, insert, lockOwner, transaction } from '@/database';

export const MAX_PENDING_REMINDERS = 20;
export const MAX_REMINDER_DAYS = 365;

export async function deliverReminder(owner: string, id: string) {
  return transaction(async session => {
    await lockOwner(owner, session);
    const options = { session };
    const now = new Date();
    const pending = { id, owner_id: owner, due_at: { $lte: now }, delivered_at: null };
    const reminder = await col('chat_reminders').findOne(pending, options);
    if (!reminder) return false;
    const companion = await col('companions').findOne({ id: reminder.companion_id, owner_id: owner }, {
      ...options, projection: { name: 1 },
    });
    if (!companion) {
      await col('chat_reminders').deleteOne(pending, options);
      return false;
    }
    const annual = reminder.annual as AnnualReminder | undefined;
    const occurrence = annual ? id + ':' + new Date(reminder.due_at).getTime() : id;
    await insert('notifications', {
      owner_id: owner, actor: 'reminders', publication: occurrence, reminder_id: id, kind: 'reminder', name: companion.name,
      companion_id: reminder.companion_id, text: reminder.text, due_at: reminder.due_at, read: false,
    }, session);
    await col('chat_reminders').updateOne(pending, {
      $set: annual ? { due_at: nextAnniversary(annual, now), last_delivered_at: now } : { delivered_at: now },
    }, options);
    return true;
  });
}
