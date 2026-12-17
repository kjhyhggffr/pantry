import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { CartItem, CartStatus } from '../lib/store';
import { MemoryStore } from './memory-store';

let store: MemoryStore;

const add = (barcode: string, status: CartStatus, qty = 1): Promise<void> =>
  store.insertCartItem({
    ts: '2026-12-01T10:00:00Z',
    barcode,
    name: barcode,
    qty,
    status,
    frisco_product_id: null,
    frisco_product_name: null,
    note: null,
  } satisfies Omit<CartItem, 'id'>);

beforeEach(() => {
  store = new MemoryStore();
});

test('lists bought and dropped rows, newest first', async () => {
  await add('a', 'done');
  await add('b', 'pending');
  await add('c', 'cancelled');
  await add('d', 'failed');
  await add('e', 'done');

  const rows = await store.listFinishedCart(100);
  assert.deepEqual(
    rows.map((r) => [r.barcode, r.status]),
    [
      ['e', 'done'],
      ['c', 'cancelled'],
      ['a', 'done'],
    ],
  );
});

test('leaves out rows that undo cancelled at zero', async () => {
  await add('a', 'cancelled', 0);
  assert.deepEqual(await store.listFinishedCart(100), []);
});

test('respects the limit, keeping the newest', async () => {
  for (const barcode of ['a', 'b', 'c']) await add(barcode, 'done');
  const rows = await store.listFinishedCart(2);
  assert.deepEqual(
    rows.map((r) => r.barcode),
    ['c', 'b'],
  );
});
