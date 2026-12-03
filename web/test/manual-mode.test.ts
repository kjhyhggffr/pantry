import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseManualMode } from '../lib/manual-mode';

test('remembers "out" so the dropdown stays on it', () => {
  assert.equal(parseManualMode('out'), 'out');
});

test('falls back to "in" for missing or unexpected values', () => {
  assert.equal(parseManualMode(undefined), 'in');
  assert.equal(parseManualMode('in'), 'in');
  assert.equal(parseManualMode('garbage'), 'in');
});
