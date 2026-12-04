import { Temporal } from '@js-temporal/polyfill';

export type AnnualReminder = { local: string; timezone: string };

export function annualReminderStart(reminder: AnnualReminder): Date {
  const local = Temporal.PlainDateTime.from(reminder.local);
  return new Date(local.toZonedDateTime(reminder.timezone).epochMilliseconds);
}

/** Preserve the requested date and wall clock in its original time zone. */
export function nextAnniversary(reminder: AnnualReminder, now: Date): Date {
  const date = Temporal.PlainDateTime.from(reminder.local);
  const localNow = Temporal.Instant.fromEpochMilliseconds(+now).toZonedDateTimeISO(reminder.timezone);
  const year = Math.max(date.year, localNow.year);
  function occurrence(targetYear: number) {
    return new Date(date.with({ year: targetYear }, { overflow: 'constrain' })
      .toZonedDateTime(reminder.timezone).epochMilliseconds);
  }
  const next = occurrence(year);
  return next > now ? next : occurrence(year + 1);
}
