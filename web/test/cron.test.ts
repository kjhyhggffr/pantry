import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isCronAuthorized } from '../lib/cron';

test('without a secret anyone may call it', () => {
  assert.equal(isCronAuthorized(null, undefined), true);
  assert.equal(isCronAuthorized(null, ''), true);
});

test('with a secret only the matching bearer token passes', () => {
  assert.equal(isCronAuthorized('Bearer s3cret-value', 's3cret-value'), true);
  assert.equal(isCronAuthorized('Bearer wrong', 's3cret-value'), false);
  assert.equal(isCronAuthorized('s3cret', 's3cret-value'), false);
  assert.equal(isCronAuthorized('Bearer ', 's3cret-value'), false);
  assert.equal(isCronAuthorized(null, 's3cret-value'), false);
});
