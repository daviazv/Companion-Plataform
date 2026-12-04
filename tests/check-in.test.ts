import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultCheckIn, nextCheckIn, quietAt } from '../src/engines/behavior/check-in.ts';

test('respects silent hours across midnight in the conversation timezone', () => {
  assert.equal(quietAt(new Date('2026-11-30T01:00Z'), defaultCheckIn), true);
  assert.equal(quietAt(new Date('2026-11-30T10:59Z'), defaultCheckIn), true);
  assert.equal(quietAt(new Date('2026-11-30T11:00Z'), defaultCheckIn), false);
});

test('respects daytime silence and schedules after the configured interval', () => {
  const now = new Date('2026-12-01T13:00Z');
  const preferences = { ...defaultCheckIn, quietStart: 9, quietEnd: 12 };
  assert.equal(quietAt(now, preferences), true);
  assert.equal(quietAt(new Date('2026-12-01T15:00Z'), preferences), false);
  assert.equal(nextCheckIn(now, preferences).toISOString(), '2026-12-04T13:00:00.000Z');
});
