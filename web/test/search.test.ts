import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesQuery, searchText } from '../lib/search';

const passata = searchText({ name: 'Passata', brand: 'Łowicz', barcode: '5900512300108' });

test('matches name, brand and barcode, ignoring case', () => {
  assert.equal(matchesQuery(passata, 'PASS'), true);
  assert.equal(matchesQuery(passata, 'łowicz'), true);
  assert.equal(matchesQuery(passata, '0512'), true);
});

test('a blank query matches everything', () => {
  assert.equal(matchesQuery(passata, ''), true);
  assert.equal(matchesQuery(passata, '   '), true);
});

test('text that is not there does not match', () => {
  assert.equal(matchesQuery(passata, 'chickpeas'), false);
});
