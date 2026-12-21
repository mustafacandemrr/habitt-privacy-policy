import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redirectSystemPath } from '../src/app/+native-intent';

const r = (path: string) => redirectSystemPath({ path, initial: true });

test('expired Supabase link with a third slash and a hash reaches /auth-callback', () => {
  const out = r('miva:///auth-callback?error=access_denied&error_code=otp_expired&error_description=Email%20link%20is%20invalid%20or%20has%20expired#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired&sb=');
  assert.ok(out.startsWith('/auth-callback?'));
  const q = new URLSearchParams(out.split('?')[1]);
  assert.equal(q.get('error_code'), 'otp_expired');
  assert.equal(q.get('error_description'), 'Email link is invalid or has expired');
  assert.equal(q.has('sb'), false);
});

test('values only after # become the query', () => {
  assert.equal(r('miva://auth-callback#error_description=bad'), '/auth-callback?error_description=bad');
});

test('a normal code link keeps its code and next', () => {
  assert.equal(r('miva://auth-callback?code=abc&next=reset'), '/auth-callback?code=abc&next=reset');
});

test('other links are left alone', () => {
  assert.equal(r('/goals'), '/goals');
});
