/**
 * Who may call the keep-alive endpoint. Vercel Cron sends
 * `Authorization: Bearer <CRON_SECRET>` when that variable is set on the
 * project; without it the endpoint stays open, which is fine because it
 * answers nothing more than "ok" or "not ok".
 */

import { timingSafeEqual } from './auth';

export function isCronAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret) return true;
  const presented = (header ?? '').replace(/^Bearer\s+/i, '').trim();
  return presented !== '' && timingSafeEqual(presented, secret);
}
