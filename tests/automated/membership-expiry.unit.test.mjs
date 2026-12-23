import test from 'node:test';
import assert from 'node:assert/strict';
import { subscriptionIsSpent, toSubscription } from '../../lib/db-mappers.js';

const day = 86400000;
const row = (o) => ({ id: 's1', status: 'active', expires_at: new Date(Date.now() + 10 * day).toISOString(), sessions_remaining: 3, plan_snapshot: { type: 'sessions' }, ...o });

test('active plan within dates and with sessions stays active', () => {
  assert.equal(subscriptionIsSpent(row()), false);
  assert.equal(toSubscription(row()).status, 'active');
});
test('past end date → expired', () => {
  const r = row({ expires_at: new Date(Date.now() - day).toISOString() });
  assert.equal(subscriptionIsSpent(r), true);
  assert.equal(toSubscription(r).status, 'expired');
});
test('session pack with no sessions left → expired', () => {
  assert.equal(toSubscription(row({ sessions_remaining: 0 })).status, 'expired');
});
test('unlimited plan with 0 sessions_remaining is not expired by sessions', () => {
  assert.equal(toSubscription(row({ sessions_remaining: 0, plan_snapshot: { type: 'unlimited' } })).status, 'active');
});
test('frozen / cancelled / pending keep their status', () => {
  for (const status of ['frozen', 'cancelled', 'pending_payment']) {
    assert.equal(toSubscription(row({ status, expires_at: new Date(Date.now() - day).toISOString() })).status, status);
  }
});
