/**
 * Ordering for the pantry table's sortable headers. Kept out of the component,
 * like lib/search.ts, so the rules can be tested without a browser.
 */

export type SortKey = 'name' | 'qty' | 'lastSeen';
export type SortDir = 'asc' | 'desc';

export interface Sort {
  key: SortKey;
  dir: SortDir;
}

/** The values a row is sorted by. lastSeen is an ISO timestamp. */
export interface SortFields {
  name: string;
  qty: number;
  lastSeen: string;
}

/** What the table shows before anyone clicks: newest scan first, as before. */
export const DEFAULT_SORT: Sort = { key: 'lastSeen', dir: 'desc' };

/**
 * The direction a column starts in when first clicked: names A to Z, but
 * quantities and dates biggest/newest first, since that is usually the question.
 */
const FIRST_DIR: Record<SortKey, SortDir> = { name: 'asc', qty: 'desc', lastSeen: 'desc' };

// Polish rules put Ł after L and Ś after S, where a plain code-point compare
// would push them past Z. Base sensitivity also ignores case.
const collator = new Intl.Collator('pl', { sensitivity: 'base', numeric: true });

/** Clicking the active column flips it; clicking another starts it fresh. */
export function nextSort(current: Sort, clicked: SortKey): Sort {
  if (current.key === clicked) {
    return { key: clicked, dir: current.dir === 'asc' ? 'desc' : 'asc' };
  }
  return { key: clicked, dir: FIRST_DIR[clicked] };
}

function compare(key: SortKey, a: SortFields, b: SortFields): number {
  if (key === 'qty') return a.qty - b.qty;
  if (key === 'lastSeen') return Date.parse(a.lastSeen) - Date.parse(b.lastSeen);
  return collator.compare(a.name, b.name);
}

/** A sorted copy. Ties fall back to name A to Z so equal rows do not shuffle. */
export function sortRows<T extends { sort: SortFields }>(rows: T[], sort: Sort): T[] {
  const sign = sort.dir === 'asc' ? 1 : -1;
  return [...rows].sort(
    (a, b) =>
      sign * compare(sort.key, a.sort, b.sort) || collator.compare(a.sort.name, b.sort.name),
  );
}
