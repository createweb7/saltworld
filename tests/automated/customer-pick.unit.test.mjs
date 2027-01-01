import test from 'node:test';
import assert from 'node:assert/strict';
import { pickBestCustomer } from '../../lib/customer-pick.js';

const r = (id, o = {}) => ({ id, created_at: '2026-12-18T00:00:00Z', last_login_at: null, wallet_balance: 0, ...o });

test('one or no record', () => {
  assert.equal(pickBestCustomer([]), null);
  assert.equal(pickBestCustomer([r('a')]).id, 'a');
});

test('membership wins over a newer login and more bookings', () => {
  const rows = [r('a', { last_login_at: '2027-01-02T00:00:00Z' }), r('b')];
  assert.equal(pickBestCustomer(rows, { subsByCustomer: { b: true }, bookingsByCustomer: { a: 9 } }).id, 'b');
});

test('then most recent sign-in, then most bookings, then wallet, then oldest', () => {
  assert.equal(pickBestCustomer([r('a', { last_login_at: '2027-01-01T00:00:00Z' }), r('b', { last_login_at: '2027-01-02T00:00:00Z' })]).id, 'b');
  assert.equal(pickBestCustomer([r('a'), r('b')], { bookingsByCustomer: { a: 1, b: 3 } }).id, 'b');
  assert.equal(pickBestCustomer([r('a'), r('b', { wallet_balance: 500 })]).id, 'b');
  assert.equal(pickBestCustomer([r('a', { created_at: '2026-12-20T00:00:00Z' }), r('b', { created_at: '2026-12-18T00:00:00Z' })]).id, 'b');
});
