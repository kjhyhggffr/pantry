/**
 * CSV export of the pantry. Pure functions, so the escaping rules can be
 * tested without a request.
 */

import type { PantryItem } from './store';

export const PANTRY_CSV_COLUMNS = [
  'barcode',
  'name',
  'brand',
  'size',
  'qty',
  'first_seen',
  'last_seen',
] as const satisfies readonly (keyof PantryItem)[];

// Excel only reads a CSV as UTF-8 (rather than the local code page, which
// mangles ą, ł, ż...) when the file starts with a byte-order mark.
const BOM = '﻿';

/**
 * One field, RFC 4180 style: quoted when it holds a comma, quote or line
 * break, with inner quotes doubled. Text starting with = + - or @ gets a
 * leading apostrophe so a spreadsheet shows it instead of running it as a
 * formula -- product names come from Open Food Facts, which anyone can edit.
 */
export function csvField(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** The whole file: BOM, header row, one row per item, CRLF line ends. */
export function pantryCsv(items: PantryItem[]): string {
  const lines = [
    PANTRY_CSV_COLUMNS.join(','),
    ...items.map((item) => PANTRY_CSV_COLUMNS.map((col) => csvField(item[col])).join(',')),
  ];
  return BOM + lines.join('\r\n') + '\r\n';
}

/** e.g. pantry-2026-12-17.csv, dated in Polish time so it matches the kitchen clock. */
export function pantryCsvFilename(now: Date): string {
  // sv-SE formats dates as YYYY-MM-DD.
  const day = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
  return `pantry-${day}.csv`;
}
