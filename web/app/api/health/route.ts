/**
 * GET /api/health -> { ok: true } after one trivial database read.
 *
 * A free Supabase project pauses after about a week without traffic, which
 * breaks sign-in and the dashboard until someone restores it by hand. Vercel
 * Cron calls this once a day (see vercel.json) so there is always traffic.
 *
 * Left out of the login middleware, since the cron has no session. Guarded by
 * CRON_SECRET when that is set; either way the body never says why it failed.
 */

import { NextResponse } from 'next/server';

import { isCronAuthorized } from '@/lib/cron';
import { adminClient } from '@/lib/supabase-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isCronAuthorized(request.headers.get('authorization'), process.env.CRON_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const { error } = await adminClient().from('products').select('barcode').limit(1);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Details go to the function log, not to whoever is asking.
    console.error('health check failed:', error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
