import assert from 'node:assert/strict';
import { test } from 'node:test';

import { csvField, pantryCsv, pantryCsvFilename } from '../lib/csv';
import type { PantryItem } from '../lib/store';

const item = (overrides: Partial<PantryItem> = {}): PantryItem => ({
  barcode: '5900512300108',
  name: 'Passata',
  brand: 'Łowicz',
  size: '500 g',
  qty: 2,
  first_seen: '2026-12-01T10:00:00.000Z',
  last_seen: '2026-12-10T10:00:00.000Z',
  ...overrides,
});

test('plain fields are left alone, Polish characters included', () => {
  assert.equal(csvField('Żurek śląski'), 'Żurek śląski');
  assert.equal(csvField(3), '3');
});

test('commas, quotes and line breaks are quoted, inner quotes doubled', () => {
  assert.equal(csvField('Łowicz, Other'), '"Łowicz, Other"');
  assert.equal(csvField('The "best" jam'), '"The ""best"" jam"');
  assert.equal(csvField('two\nlines'), '"two\nlines"');
  assert.equal(csvField('cr\rlf'), '"cr\rlf"');
});

test('text that a spreadsheet would run as a formula is defused', () => {
  assert.equal(csvField('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(csvField('+48'), "'+48");
  assert.equal(csvField('@sum'), "'@sum");
});

test('the file starts with a BOM and a header row, with CRLF line ends', () => {
  const csv = pantryCsv([item(), item({ barcode: '1', name: 'Sól, gruba', qty: 1 })]);
  assert.ok(csv.startsWith('﻿'));
  assert.equal(
    csv.slice(1),
    'barcode,name,brand,size,qty,first_seen,last_seen\r\n' +
      '5900512300108,Passata,Łowicz,500 g,2,2026-12-01T10:00:00.000Z,2026-12-10T10:00:00.000Z\r\n' +
      '1,"Sól, gruba",Łowicz,500 g,1,2026-12-01T10:00:00.000Z,2026-12-10T10:00:00.000Z\r\n',
  );
});

test('an empty pantry still gets the header', () => {
  assert.equal(pantryCsv([]), '﻿barcode,name,brand,size,qty,first_seen,last_seen\r\n');
});

test('the file name carries the date in Polish time', () => {
  assert.equal(pantryCsvFilename(new Date('2026-12-17T12:00:00Z')), 'pantry-2026-12-17.csv');
  // 23:30 UTC is already the next day in Warsaw (UTC+1 in winter).
  assert.equal(pantryCsvFilename(new Date('2026-12-17T23:30:00Z')), 'pantry-2026-12-18.csv');
});
