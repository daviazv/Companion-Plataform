import { col } from '@/database';
import { deliverSpontaneous } from '@/modules/chat/spontaneous';
import { deliverReminder } from '@/modules/notifications/reminders';
import { validMaintenanceRequest } from '@/modules/security/maintenance';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (!validMaintenanceRequest(request)) return new Response(null, { status: 403 });
  const now = new Date();
  const due = await col('companions').find(
    { 'checkIn.enabled': true, archived: { $ne: true }, next_check_in_at: { $lte: now } },
    { projection: { id: 1, owner_id: 1 } },
  ).sort({ next_check_in_at: 1 }).limit(8).toArray();
  let sent = 0;
  let failed = 0;
  for (const companion of due) {
    try {
      if (await deliverSpontaneous(companion.owner_id, companion.id)) sent++;
    } catch {
      failed++;
    }
  }
  const reminders = await col('chat_reminders').find({ delivered_at: null, due_at: { $lte: now } }, {
    projection: { id: 1, owner_id: 1 },
  }).sort({ due_at: 1 }).limit(50).toArray();
  let remindersSent = 0;
  for (const reminder of reminders) {
    try {
      if (await deliverReminder(reminder.owner_id, reminder.id)) remindersSent++;
    } catch {
      failed++;
    }
  }
  return Response.json({ sent, remindersSent, failed }, { headers: { 'Cache-Control': 'no-store' } });
}
