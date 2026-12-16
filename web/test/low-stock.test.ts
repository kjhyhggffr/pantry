import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LOW_STOCK_THRESHOLD, isLowStock } from '../lib/low-stock';

test('the last unit counts as running low', () => {
  assert.equal(isLowStock(1), true);
  assert.equal(isLowStock(LOW_STOCK_THRESHOLD), true);
});

test('more than the threshold is not low', () => {
  assert.equal(isLowStock(LOW_STOCK_THRESHOLD + 1), false);
});

test('an empty item is gone, not low', () => {
  assert.equal(isLowStock(0), false);
});
