/**
 * What left the Frisco queue: items marked Bought or Dropped, newest first.
 * Once settled they vanish from the dashboard, so this is the only place to
 * look back at what was bought recently.
 */

import Link from 'next/link';

import { formatTime } from '@/lib/format';
import { requireUser } from '@/lib/supabase-auth';
import { getStore } from '@/lib/supabase-store';
import type { CartItem } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const LIMIT = 100;

export default async function HistoryPage() {
  await requireUser();

  let rows: CartItem[] = [];
  let loadError: string | null = null;
  try {
    rows = await getStore().listFinishedCart(LIMIT);
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'Could not reach the database';
  }

  return (
    <main>
      <header className="masthead">
        <div>
          <h1>History</h1>
          <p className="muted">The last {LIMIT} items bought or dropped from the Frisco queue.</p>
        </div>
        <Link className="button ghost" href="/">
          Back to the dashboard
        </Link>
      </header>

      <section className="panel">
        {loadError ? (
          <p>{loadError}</p>
        ) : rows.length === 0 ? (
          <p className="muted">Nothing bought or dropped yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th className="num">Qty</th>
                <th>Status</th>
                {/* The queue only records when a row was added, not when it was settled. */}
                <th>Queued</th>
                <th>Frisco product</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td className="num">{row.qty}</td>
                  <td>
                    {row.status === 'done' ? (
                      <span className="pill pill-in">Bought</span>
                    ) : (
                      <span className="pill pill-out">Dropped</span>
                    )}
                  </td>
                  <td className="muted when">
                    <time dateTime={row.ts}>{formatTime(row.ts)}</time>
                  </td>
                  <td className="muted">{row.frisco_product_name ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
