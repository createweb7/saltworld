import test from 'node:test';
import assert from 'node:assert/strict';
import { upgradeOptionsFor } from '../../lib/booking-to-membership.js';

const plan = (o) => ({ active: true, type: 'sessions', ...o });
const coldSolo4 = plan({ id: 'c4', name: 'Solo Ice Cold Plunge · 4 Sessions', price: 3264, sessionsIncluded: 4, visit: { mode: 'solo', therapies: ['cold-plunge'] } });
const coldSolo8 = plan({ id: 'c8', name: 'Solo Ice Cold Plunge · 8 Sessions', price: 5760, sessionsIncluded: 8, visit: { mode: 'solo', therapies: ['cold-plunge'] } });
const coldCouple4 = plan({ id: 'cc4', name: 'Couple Ice Cold Plunge · 4 Sessions', price: 4896, sessionsIncluded: 4, visit: { mode: 'couple', therapies: ['cold-plunge'] } });
const float60 = plan({ id: 'f60', name: 'Solo Float 60 · 4 Sessions', price: 11000, sessionsIncluded: 4, visit: { mode: 'solo', therapies: ['float-therapy'], floatMin: 60 } });
const saltIce = plan({ id: 'si4', name: 'Solo Salt & Ice Duo · 4 Sessions', price: 7650, sessionsIncluded: 4, visit: { mode: 'solo', therapies: ['salt-therapy', 'cold-plunge'] } });
const plans = [coldSolo8, coldCouple4, coldSolo4, float60, saltIce];
const booking = (o = {}) => ({ status: 'confirmed', payment: 'at-visit', customerId: 'c1', therapies: [{ slug: 'cold-plunge', durationMin: 30 }], sessionMode: null, guests: 1, ...o });

test('matching plans only, smallest first, collect = price less what was paid', () => {
  const r = upgradeOptionsFor(booking(), plans, 960);
  assert.equal(r.ok, true);
  assert.deepEqual(r.options.map((o) => [o.planId, o.collectInr]), [['c4', 2304], ['c8', 4800]]);
});

test('a combo plan only for the same combo visit', () => {
  assert.deepEqual(upgradeOptionsFor(booking({ therapies: [{ slug: 'salt-therapy' }, { slug: 'cold-plunge' }] }), plans, 0).options.map((o) => o.planId), ['si4']);
});

test('unpaid visit: full plan price', () => {
  assert.equal(upgradeOptionsFor(booking(), plans, 0).options[0].collectInr, 3264);
});

test('couple booking gets couple plans; float length must match', () => {
  assert.deepEqual(upgradeOptionsFor(booking({ sessionMode: 'couple' }), plans, 0).options.map((o) => o.planId), ['cc4']);
  assert.equal(upgradeOptionsFor(booking({ therapies: [{ slug: 'float-therapy', durationMin: 90 }] }), plans, 0).options.length, 0);
  assert.deepEqual(upgradeOptionsFor(booking({ therapies: [{ slug: 'float-therapy', durationMin: 60 }] }), plans, 0).options.map((o) => o.planId), ['f60']);
});

test('not offered for cancelled, membership-paid, already upgraded or guest bookings', () => {
  assert.equal(upgradeOptionsFor(booking({ status: 'cancelled' }), plans).ok, false);
  assert.equal(upgradeOptionsFor(booking({ payment: 'membership' }), plans).ok, false);
  assert.equal(upgradeOptionsFor(booking({ membershipUpgrade: { planId: 'c4' } }), plans).ok, false);
  assert.equal(upgradeOptionsFor(booking({ customerId: null }), plans).ok, false);
  assert.equal(upgradeOptionsFor(booking(), [{ ...coldSolo4, active: false }]).options.length, 0);
});
