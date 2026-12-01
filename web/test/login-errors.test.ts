import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  classifySendError,
  isAlreadyRegistered,
  sendFailureMessage,
  sendFailurePath,
} from '../lib/login-errors';

test('the mailer rate limit is recognised by status, code or message', () => {
  assert.equal(classifySendError({ status: 429, message: 'x' }), 'rate-limit');
  assert.equal(classifySendError({ code: 'over_email_send_rate_limit' }), 'rate-limit');
  assert.equal(classifySendError({ message: 'email rate limit exceeded' }), 'rate-limit');
});

test('the per-address cooldown message is a rate limit even without a 429', () => {
  const cooldown = 'For security purposes, you can only request this after 48 seconds.';
  assert.equal(classifySendError({ status: 400, message: cooldown }), 'rate-limit');
  assert.equal(
    classifySendError({ message: 'For security purposes, you can only request this after 1 second.' }),
    'rate-limit',
  );
});

test('the built-in mailer refusing a non-team address is its own case', () => {
  assert.equal(classifySendError({ status: 400, code: 'email_address_not_authorized' }), 'not-authorized');
  assert.equal(classifySendError({ message: 'Email address not authorized' }), 'not-authorized');
});

test('network failures and 5xx (a paused project) read as unavailable', () => {
  assert.equal(classifySendError({ name: 'AuthRetryableFetchError', status: 0 }), 'unavailable');
  assert.equal(classifySendError({ status: 503, message: 'Service Unavailable' }), 'unavailable');
  assert.equal(classifySendError({ status: 540 }), 'unavailable');
  assert.equal(classifySendError(new TypeError('fetch failed')), 'unavailable');
});

test('anything else is generic', () => {
  assert.equal(classifySendError({ status: 400, message: 'Signups not allowed for otp' }), 'other');
  assert.equal(classifySendError('boom'), 'other');
  assert.equal(classifySendError(null), 'other');
});

test('an existing account is not an error when ensuring the user', () => {
  assert.equal(isAlreadyRegistered({ code: 'email_exists', message: 'x' }), true);
  assert.equal(
    isAlreadyRegistered({ message: 'A user with this email address has already been registered' }),
    true,
  );
  assert.equal(isAlreadyRegistered({ status: 500, message: 'Database error' }), false);
});

test('the login page turns a reason into a message, defaulting to generic', () => {
  assert.equal(sendFailurePath('rate-limit'), '/login?error=send&reason=rate-limit');
  assert.match(sendFailureMessage('rate-limit'), /wait a minute/i);
  assert.match(sendFailureMessage('unavailable'), /unavailable/i);
  assert.match(sendFailureMessage('not-authorized'), /SMTP/);
  const generic = sendFailureMessage('other');
  assert.equal(sendFailureMessage(undefined), generic);
  assert.equal(sendFailureMessage('toString'), generic);
  assert.equal(sendFailureMessage('<script>'), generic);
});
