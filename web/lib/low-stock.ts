/**
 * "Running low" on the dashboard. The threshold is one number so it can be
 * raised later (e.g. to 2 for things you never want to run out of) without
 * hunting through the page.
 */

export const LOW_STOCK_THRESHOLD = 1;

/** In stock, but at or under the threshold. Zero means gone, not low. */
export function isLowStock(qty: number): boolean {
  return qty > 0 && qty <= LOW_STOCK_THRESHOLD;
}
