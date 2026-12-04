export const checkInIntervals = [6, 12, 24, 72, 168] as const;
export type CheckIn = {
  enabled: boolean;
  intervalHours: typeof checkInIntervals[number];
  timezone: string;
  quietStart: number;
  quietEnd: number;
};

export const defaultCheckIn: CheckIn = {
  enabled: false, intervalHours: 72, timezone: 'America/Bahia', quietStart: 22, quietEnd: 8,
};

export function nextCheckIn(now: Date, preferences: CheckIn): Date {
  return new Date(+now + preferences.intervalHours * 3_600_000);
}

export function quietAt(now: Date, preferences: CheckIn): boolean {
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: preferences.timezone, hour: '2-digit', hourCycle: 'h23',
  }).format(now);
  const hour = Number(time);
  const { quietStart: start, quietEnd: end } = preferences;
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}
