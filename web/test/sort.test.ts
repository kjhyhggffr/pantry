import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_SORT, nextSort, sortRows, type SortFields } from '../lib/sort';

const row = (name: string, qty: number, lastSeen: string) => ({
  sort: { name, qty, lastSeen } satisfies SortFields,
});

const rows = [
  row('Żurek', 1, '2026-12-01T10:00:00Z'),
  row('Łosoś', 5, '2026-12-03T10:00:00Z'),
  row('makaron', 2, '2026-12-02T10:00:00Z'),
  row('Lody', 2, '2026-12-04T10:00:00Z'),
  row('Śledź', 3, '2026-11-30T10:00:00Z'),
  row('Sól', 4, '2026-11-29T10:00:00Z'),
];

const names = (list: typeof rows) => list.map((r) => r.sort.name);

test('names sort by Polish rules, ignoring case', () => {
  assert.deepEqual(names(sortRows(rows, { key: 'name', dir: 'asc' })), [
    'Lody',
    'Łosoś',
    'makaron',
    'Sól',
    'Śledź',
    'Żurek',
  ]);
});

test('descending reverses the order', () => {
  assert.deepEqual(
    names(sortRows(rows, { key: 'name', dir: 'desc' })),
    names(sortRows(rows, { key: 'name', dir: 'asc' })).reverse(),
  );
});

test('quantity ties fall back to name', () => {
  assert.deepEqual(names(sortRows(rows, { key: 'qty', dir: 'desc' })), [
    'Łosoś',
    'Sól',
    'Śledź',
    'Lody',
    'makaron',
    'Żurek',
  ]);
});

test('the default is newest scan first', () => {
  assert.deepEqual(names(sortRows(rows, DEFAULT_SORT)), [
    'Lody',
    'Łosoś',
    'makaron',
    'Żurek',
    'Śledź',
    'Sól',
  ]);
});

test('does not mutate the input', () => {
  const before = names(rows);
  sortRows(rows, { key: 'qty', dir: 'asc' });
  assert.deepEqual(names(rows), before);
});

test('clicking the active column flips it, another column starts fresh', () => {
  assert.deepEqual(nextSort({ key: 'name', dir: 'asc' }, 'name'), { key: 'name', dir: 'desc' });
  assert.deepEqual(nextSort({ key: 'name', dir: 'desc' }, 'name'), { key: 'name', dir: 'asc' });
  assert.deepEqual(nextSort({ key: 'name', dir: 'desc' }, 'qty'), { key: 'qty', dir: 'desc' });
  assert.deepEqual(nextSort(DEFAULT_SORT, 'name'), { key: 'name', dir: 'asc' });
});
