/**
 * Filtering for the dashboard's search box. Kept out of the component so the
 * matching rule can be tested without a browser.
 */

/** The text a row is searched by: name, brand and barcode, lower-cased once. */
export function searchText(item: { name: string; brand: string; barcode: string }): string {
  return `${item.name} ${item.brand} ${item.barcode}`.toLowerCase();
}

/** Case-insensitive substring match; an empty or blank query matches everything. */
export function matchesQuery(text: string, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return needle === '' || text.toLowerCase().includes(needle);
}
