import { timingSafeEqual } from 'node:crypto';

export function validMaintenanceRequest(request: Request, secret = process.env.MAINTENANCE_SECRET ?? ''): boolean {
  if (secret.length < 32) return false;
  const expected = Buffer.from('Bearer ' + secret);
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  return actual.length === expected.length && timingSafeEqual(expected, actual);
}
