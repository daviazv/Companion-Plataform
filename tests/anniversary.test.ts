import assert from 'node:assert/strict';
import { test } from 'node:test';
import { annualReminderStart, nextAnniversary } from '../src/modules/notifications/anniversary.ts';

test('annual reminder follows its original time zone across DST changes', () => {
  const anniversary = { local: '2026-03-08T09:30', timezone: 'America/New_York' };
  assert.equal(annualReminderStart(anniversary).toISOString(), '2026-03-08T13:30:00.000Z');
  assert.equal(nextAnniversary(anniversary, new Date('2026-03-08T13:30:00Z')).toISOString(), '2027-03-08T14:30:00.000Z');
});

test('February 29 uses the last day of February in other years and returns to 29 on a leap year', () => {
  const anniversary = { local: '2028-02-29T12:00', timezone: 'America/Bahia' };
  assert.equal(nextAnniversary(anniversary, new Date('2028-12-31T00:00:00Z')).toISOString(), '2029-02-28T15:00:00.000Z');
  assert.equal(nextAnniversary(anniversary, new Date('2031-12-31T00:00:00Z')).toISOString(), '2032-02-29T15:00:00.000Z');
});

test('a nonexistent wall time moves forward through a DST gap', () => {
  assert.equal(annualReminderStart({ local: '2026-03-08T02:30', timezone: 'America/New_York' }).toISOString(), '2026-03-08T07:30:00.000Z');
});
