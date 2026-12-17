/**
 * GET /export -> the in-stock pantry as a CSV download.
 *
 * The middleware already sends signed-out visitors to /login; requireUser()
 * checks again here so the data never depends on the matcher alone.
 */

import { pantryCsv, pantryCsvFilename } from '@/lib/csv';
import { requireUser } from '@/lib/supabase-auth';
import { getStore } from '@/lib/supabase-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  await requireUser();

  // Same rows as the dashboard's "In the pantry": used-up items stay out.
  const items = (await getStore().listPantry()).filter((item) => item.qty > 0);

  return new Response(pantryCsv(items), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${pantryCsvFilename(new Date())}"`,
      'Cache-Control': 'no-store',
    },
  });
}
