'use server';

/**
 * Server actions behind the dashboard's little forms. Each one re-checks the
 * signed-in user: the middleware already guards the page, but an action is
 * its own POST endpoint and should not rely on that alone.
 */

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

import { renameProduct } from '@/lib/openfoodfacts';
import { adjustQuantity, deletePantryItem, recordScan, undoLastScan } from '@/lib/pantry';
import { requireUser } from '@/lib/supabase-auth';
import { getStore } from '@/lib/supabase-store';
import type { CartStatus } from '@/lib/store';
import type { Mode } from '@/lib/codes';
import { MANUAL_MODE_COOKIE } from '@/lib/manual-mode';

export async function renameProductAction(formData: FormData): Promise<void> {
  await requireUser();
  const barcode = String(formData.get('barcode') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const brand = String(formData.get('brand') ?? '').trim();

  if (!barcode || !name) return;

  await renameProduct(getStore(), barcode, name, brand);
  revalidatePath('/');
}

export async function deleteItemAction(formData: FormData): Promise<void> {
  await requireUser();
  const barcode = String(formData.get('barcode') ?? '').trim();
  if (!barcode) return;

  await deletePantryItem(getStore(), barcode);
  revalidatePath('/');
}

export async function adjustQuantityAction(formData: FormData): Promise<void> {
  await requireUser();
  const barcode = String(formData.get('barcode') ?? '').trim();
  const delta = String(formData.get('delta') ?? '');

  if (!barcode || (delta !== '1' && delta !== '-1')) return;

  await adjustQuantity(getStore(), barcode, delta === '1' ? 1 : -1);
  revalidatePath('/');
}

export async function manualScanAction(formData: FormData): Promise<void> {
  await requireUser();
  const barcode = String(formData.get('barcode') ?? '').trim();
  const mode = (String(formData.get('mode') ?? 'in') === 'out' ? 'out' : 'in') as Mode;

  // Remember the chosen direction so the dropdown stays on it until it is
  // changed by hand, instead of snapping back to "in" after every entry.
  (await cookies()).set(MANUAL_MODE_COOKIE, mode, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  });

  if (!barcode) return;

  await recordScan(getStore(), barcode, mode, 'dashboard');
  revalidatePath('/');
}

export async function undoAction(): Promise<void> {
  await requireUser();
  await undoLastScan(getStore());
  revalidatePath('/');
}

const DASHBOARD_STATUSES: CartStatus[] = ['done', 'cancelled', 'pending'];

export async function setQueueStatusAction(formData: FormData): Promise<void> {
  await requireUser();
  const id = Number(formData.get('id'));
  const status = String(formData.get('status') ?? '') as CartStatus;

  if (!Number.isInteger(id) || !DASHBOARD_STATUSES.includes(status)) return;

  const store = getStore();
  if (!(await store.getCartItem(id))) return;

  await store.updateCartItem(id, { status });
  revalidatePath('/');
}
