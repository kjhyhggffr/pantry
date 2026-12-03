/**
 * The dashboard's "Type a barcode" box remembers its last direction in a
 * cookie, so it stays on "Out to the cart" until changed by hand.
 */

import type { Mode } from './codes';

export const MANUAL_MODE_COOKIE = 'manual_mode';

/** Read the remembered direction; anything unexpected means "in". */
export function parseManualMode(value: string | undefined): Mode {
  return value === 'out' ? 'out' : 'in';
}
