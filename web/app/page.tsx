/**
 * The dashboard: what is in the pantry, what is queued for Frisco, what still
 * needs a name, and a manual entry box for the days the scanner is out of
 * reach. Server-rendered straight off the database on every load.
 */

import { cookies } from 'next/headers';
import Link from 'next/link';

import { isLowStock } from '@/lib/low-stock';
import { MANUAL_MODE_COOKIE, parseManualMode } from '@/lib/manual-mode';
import { UNKNOWN_PREFIX } from '@/lib/openfoodfacts';
import { searchText } from '@/lib/search';
import { requireUser } from '@/lib/supabase-auth';
import { getStore } from '@/lib/supabase-store';
import type { CartItem, LogEntry, PantryItem } from '@/lib/store';
import { ADJUST_SOURCE } from '@/lib/pantry';
import {
  adjustQuantityAction,
  deleteItemAction,
  manualScanAction,
  renameProductAction,
  setQueueStatusAction,
  undoAction,
} from './actions';
import { PantryTable } from './pantry-table';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function DashboardPage() {
  const user = await requireUser();
  const manualMode = parseManualMode((await cookies()).get(MANUAL_MODE_COOKIE)?.value);

  let pantry: PantryItem[] = [];
  let pending: CartItem[] = [];
  let recent: LogEntry[] = [];
  let images: Record<string, string> = {};
  let loadError: string | null = null;

  try {
    const store = getStore();
    [pantry, pending, recent] = await Promise.all([
      store.listPantry(),
      store.listPendingCart(),
      store.recentLog(12),
    ]);
    // Pantry and queue rows do not carry the photo; it lives on the product.
    const barcodes = [...new Set([...pantry, ...pending].map((row) => row.barcode))];
    images = await store.listProductImages(barcodes);
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'Could not reach the database';
  }

  const inStock = pantry.filter((item) => item.qty > 0);
  const unnamed = pantry.filter((item) => item.name.startsWith(UNKNOWN_PREFIX));
  const lowCount = inStock.filter((item) => isLowStock(item.qty)).length;

  // +/- corrections are not scans, so they do not say which mode the scanner is in.
  const lastScan = recent.find((entry) => !entry.undone_at && entry.source !== ADJUST_SOURCE);
  const currentMode = lastScan?.direction === 'out' ? 'out' : 'in';

  if (loadError) {
    return (
      <main>
        <h1>Pantry scanner</h1>
        <div className="panel error">
          <h2>Cannot read the database</h2>
          <p>{loadError}</p>
          <p className="muted">
            Check that the Supabase integration is connected to this Vercel project and
            that the build ran its migrations (<code>scripts/setup-db.mjs</code>).
          </p>
        </div>
      </main>
    );
  }

  return (
    <main>
      <header className="masthead">
        <div>
          <h1>Pantry scanner</h1>
          <p className="muted">
            {inStock.length} items in stock &middot; {pending.length} queued for Frisco
            {lowCount > 0 && (
              <>
                {' '}
                &middot; <span className="low-count">{lowCount} running low</span>
              </>
            )}
          </p>
        </div>
        <div className="masthead-actions">
          <span className={`mode mode-${currentMode}`}>
            last scan: {currentMode === 'out' ? 'cart out' : 'pantry in'}
          </span>
          <Link className="button ghost" href="/barcodes">
            Print control barcodes
          </Link>
          <form action="/auth/signout" method="post">
            <button type="submit" className="button ghost small" title={user.email}>
              Sign out
            </button>
          </form>
        </div>
      </header>

      <section className="panel">
        <h2>Frisco queue</h2>
        {pending.length === 0 ? (
          <p className="muted">
            Nothing waiting. Scan the <strong>CART OUT</strong> card and then an empty
            packet to add something here.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th className="thumb-cell" />
                <th>Item</th>
                <th className="num">Qty</th>
                <th>Barcode</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {pending.map((item) => (
                <tr key={item.id}>
                  <td className="thumb-cell">
                    <Thumb src={images[item.barcode]} alt={item.name} />
                  </td>
                  <td>{item.name}</td>
                  <td className="num">{item.qty}</td>
                  <td className="code">{item.barcode}</td>
                  <td className="row-actions">
                    <form action={setQueueStatusAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="status" value="done" />
                      <button type="submit" className="button small">
                        Bought
                      </button>
                    </form>
                    <form action={setQueueStatusAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="status" value="cancelled" />
                      <button type="submit" className="button small ghost">
                        Drop
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {unnamed.length > 0 && (
        <section className="panel">
          <h2>Needs a name</h2>
          <p className="muted">
            Open Food Facts had never seen these barcodes. Name one once and it sticks
            forever.
          </p>
          <ul className="naming">
            {unnamed.map((item) => (
              <li key={item.barcode}>
                <form action={renameProductAction}>
                  <span className="code">{item.barcode}</span>
                  <input type="hidden" name="barcode" value={item.barcode} />
                  <input name="name" placeholder="What is it?" required />
                  <input name="brand" placeholder="Brand (optional)" />
                  <button type="submit" className="button small">
                    Save
                  </button>
                  <button
                    type="submit"
                    formAction={deleteItemAction}
                    formNoValidate
                    className="button small ghost"
                    title="Remove this item from the pantry"
                  >
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <h2>In the pantry</h2>
        {inStock.length === 0 ? (
          <p className="muted">Empty. Scan the PANTRY IN card and start scanning tins.</p>
        ) : (
          <PantryTable
            head={
              <tr>
                <th className="thumb-cell" />
                <th>Item</th>
                <th>Brand</th>
                <th>Size</th>
                <th className="num">Qty</th>
                <th />
              </tr>
            }
            rows={inStock.map((item) => ({
              key: item.barcode,
              text: searchText(item),
              row: (
                <tr className={isLowStock(item.qty) ? 'low' : undefined}>
                  <td className="thumb-cell">
                    <Thumb src={images[item.barcode]} alt={item.name} />
                  </td>
                  <td>
                    {item.name}
                    {/* Text as well as color, so the hint survives any theme. */}
                    {isLowStock(item.qty) && <span className="low-tag">low</span>}
                    <RenameForm item={item} />
                  </td>
                  <td className="muted">{item.brand}</td>
                  <td className="muted">{item.size}</td>
                  <td className="num">{item.qty}</td>
                  <td className="row-actions">
                    <QtyButton barcode={item.barcode} delta={-1} />
                    <QtyButton barcode={item.barcode} delta={1} />
                  </td>
                </tr>
              ),
            }))}
          />
        )}
      </section>

      <div className="split">
        <section className="panel">
          <h2>Type a barcode</h2>
          <p className="muted">For when the scanner is in the other room.</p>
          <form action={manualScanAction} className="manual">
            {/* key: remount on change so React's post-submit form reset
                lands on the remembered direction, not the first option. */}
            <select name="mode" defaultValue={manualMode} key={manualMode}>
              <option value="in">Into the pantry</option>
              <option value="out">Out to the cart</option>
            </select>
            <input name="barcode" placeholder="5900512300108" required />
            <button type="submit" className="button">
              Record
            </button>
          </form>
        </section>

        <section className="panel">
          <h2>Recent scans</h2>
          {recent.length === 0 ? (
            <p className="muted">No scans yet.</p>
          ) : (
            <ol className="feed">
              {recent.map((entry) => (
                <li key={entry.id} className={entry.undone_at ? 'undone' : ''}>
                  <span className={`pill pill-${entry.direction}`}>{entry.direction}</span>
                  <span className="feed-name">{entry.name}</span>
                  <time dateTime={entry.ts}>{formatTime(entry.ts)}</time>
                </li>
              ))}
            </ol>
          )}
          <form action={undoAction}>
            <button type="submit" className="button ghost small">
              Undo last scan
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

/**
 * Tucked behind a <details> so the table stays readable; opening it edits the
 * name and brand in place. Same action as "Needs a name", so a rename is a
 * manual product entry either way.
 */
function RenameForm({ item }: { item: PantryItem }) {
  return (
    <details className="rename">
      <summary>Rename</summary>
      <form action={renameProductAction}>
        <input type="hidden" name="barcode" value={item.barcode} />
        <input name="name" defaultValue={item.name} aria-label="Name" required />
        <input name="brand" defaultValue={item.brand} placeholder="Brand" aria-label="Brand" />
        <button type="submit" className="button small">
          Save
        </button>
      </form>
    </details>
  );
}

/**
 * A fixed 40px box either way, so rows do not shift as photos arrive or when
 * an item has none. Plain <img>: the files are already small thumbnails from
 * Open Food Facts, so next/image would add a resize hop for nothing.
 */
function Thumb({ src, alt }: { src?: string; alt: string }) {
  if (!src) return <span className="thumb thumb-empty" aria-hidden="true" />;
  return (
    <img
      className="thumb"
      src={src}
      alt={alt}
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
    />
  );
}

/** One step of the +/- pair. Never queues for Frisco; Undo reverses it. */
function QtyButton({ barcode, delta }: { barcode: string; delta: 1 | -1 }) {
  return (
    <form action={adjustQuantityAction}>
      <input type="hidden" name="barcode" value={barcode} />
      <input type="hidden" name="delta" value={delta} />
      <button
        type="submit"
        className="button small ghost qty-step"
        aria-label={delta > 0 ? 'Add one' : 'Remove one'}
      >
        {delta > 0 ? '+' : '\u2212'}
      </button>
    </form>
  );
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
