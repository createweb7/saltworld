// Subscription plans: prices against the package they're sold for, validity,
// and the rule that one session pays for exactly the visit that was bought.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRICING_PACKAGES } from '../../lib/pricing-packages.js';
import { PLAN_PRICES, allSubscriptionPlans } from '../../lib/subscription-plans.js';
import { normalizePlan } from '../../lib/memberships.js';
import { checkPlanVisit, sessionsForBooking, planEndDate, planValidityLabel, visitKeysFor, visitBalances, visitShortfall, visitBalancesAfter } from '../../lib/plan-visit.js';

const plans = allSubscriptionPlans().map(normalizePlan);
const plan = (slug) => plans.find((p) => p.slug === slug);

test('every package has a 4, 8 and 12 session plan', () => {
  assert.deepEqual(Object.keys(PLAN_PRICES).sort(), PRICING_PACKAGES.map((p) => p.slug).sort());
  assert.equal(plans.length, PRICING_PACKAGES.length * 3);
  assert.equal(new Set(plans.map((p) => p.slug)).size, plans.length);
});

test('bigger plans cost more in total and less per visit', () => {
  for (const [slug, [a, b, c]] of Object.entries(PLAN_PRICES)) {
    assert.ok(a < b && b < c, slug);
    assert.ok(a / 4 > b / 8 && b / 8 > c / 12, slug);
  }
});

test('sheet prices, 5% GST, sessions and validity survive normalizePlan', () => {
  const p = plan('solo-float-60-4-sessions');
  assert.equal(p.price, 11200);
  assert.equal(p.gstPercent, 5);
  assert.equal(p.sessionsIncluded, 4);
  assert.equal(planValidityLabel(p), '4 months');
  assert.equal(planValidityLabel(plan('solo-float-60-12-sessions')), '12 months');
  assert.equal(plan('couple-float-and-ice-fusion-2-4-sessions').price, 19550);
  assert.equal(p.visit.floatMin, 60);
});

test('expiry is in calendar months', () => {
  const end = (from, slug) => planEndDate(plan(slug), new Date(from)).toISOString().slice(0, 10);
  assert.equal(end('2026-12-20T10:00:00Z', 'solo-float-60-4-sessions'), '2027-04-20');
  assert.equal(end('2026-12-20T10:00:00Z', 'solo-float-60-12-sessions'), '2027-12-20');
  assert.equal(end('2026-10-31T10:00:00Z', 'solo-float-60-4-sessions'), '2027-02-28');
  assert.equal(planEndDate({ validityDays: 30 }, new Date('2026-12-01T00:00:00Z')).toISOString().slice(0, 10), '2026-12-31');
});

const F = (durationMin, sessionMode = 'single') => ({ slug: 'float-therapy', durationMin, sessionMode });
const L = (slug, sessionMode = 'single') => ({ slug, sessionMode });

test('a Solo Float 60 plan covers only Solo Float 60', () => {
  const p = plan('solo-float-60-4-sessions');
  assert.equal(checkPlanVisit(p, { lines: [F(60)] }).ok, true);
  assert.equal(checkPlanVisit(p, { lines: [F(90)] }).reason, 'float_length_differs');
  assert.equal(checkPlanVisit(p, { lines: [F(60, 'couple')] }).reason, 'plan_is_solo');
  assert.equal(checkPlanVisit(p, { lines: [F(60), L('cold-plunge')] }).reason, 'different_therapies');
  assert.equal(checkPlanVisit(p, { lines: [L('cold-plunge')] }).reason, 'different_therapies');
});

test('Salt Cave: people decide Solo or Couple; groups and kids are not covered', () => {
  const solo = plan('solo-salt-cave-4-sessions'), couple = plan('couple-salt-cave-4-sessions');
  const lines = [{ slug: 'salt-therapy' }];
  assert.equal(checkPlanVisit(solo, { lines }).ok, true);
  assert.equal(checkPlanVisit(solo, { lines, guests: 2 }).reason, 'plan_is_solo');
  assert.equal(checkPlanVisit(couple, { lines, guests: 2 }).ok, true);
  assert.equal(checkPlanVisit(couple, { lines }).reason, 'plan_is_couple');
  assert.equal(checkPlanVisit(couple, { lines, guests: 3 }).reason, 'party_not_covered');
  assert.equal(checkPlanVisit(solo, { lines, children: 1 }).reason, 'party_not_covered');
});

test('a combo plan books any of its therapies, and Hot & Cold Contrast either way', () => {
  const p = plan('solo-wellness-day-out-1-4-sessions');
  assert.deepEqual(checkPlanVisit(p, { lines: [L('salt-therapy'), F(60), L('infrared-sauna'), L('cold-plunge')] }).ok, true);
  assert.equal(checkPlanVisit(p, { lines: [L('salt-therapy'), F(60), L('hot-cold-contrast')] }).ok, true);
  // Just part of the combo on a day is fine.
  assert.deepEqual(checkPlanVisit(p, { lines: [L('salt-therapy')] }), { ok: true, keys: ['salt-therapy'] });
  assert.equal(checkPlanVisit(p, { lines: [F(60)] }).ok, true);
  assert.equal(checkPlanVisit(p, { lines: [F(90)] }).reason, 'float_length_differs');
  // Something outside the combo is not covered.
  assert.equal(checkPlanVisit(p, { lines: [L('salt-therapy'), L('red-light-therapy')] }).reason, 'different_therapies');
  assert.equal(sessionsForBooking(p, 2), 2);
  assert.ok(p.applicableTherapies.includes('hot-cold-contrast'));
});

test('contrast keys: a plan with Contrast needs Sauna + Cold together', () => {
  const p = { visit: { therapies: ['salt-therapy', 'hot-cold-contrast'] } };
  assert.deepEqual(visitKeysFor(p, ['infrared-sauna', 'cold-plunge']), ['hot-cold-contrast']);
  assert.equal(visitKeysFor(p, ['cold-plunge']), null);
  const q = { visit: { therapies: ['cold-plunge', 'infrared-sauna'] } };
  assert.deepEqual(visitKeysFor(q, ['hot-cold-contrast']).sort(), ['cold-plunge', 'infrared-sauna']);
  assert.deepEqual(visitKeysFor(q, ['cold-plunge']), ['cold-plunge']);
});

test('each combo therapy has its own count', () => {
  const sub = { sessionsRemaining: 11, planSnapshot: { type: 'sessions', visit: { therapies: ['salt-therapy', 'float-therapy', 'cold-plunge'] } } };
  // No counts saved yet: every therapy starts at sessions_remaining.
  assert.deepEqual(visitBalances(sub), { 'salt-therapy': 11, 'float-therapy': 11, 'cold-plunge': 11 });
  const a = visitBalancesAfter(sub, ['salt-therapy']);
  assert.deepEqual(a.therapyRemaining, { 'salt-therapy': 10, 'float-therapy': 11, 'cold-plunge': 11 });
  assert.equal(a.sessionsRemaining, 11);
  // Spent only when every therapy is at 0.
  const last = { ...sub, sessionsRemaining: 1, therapyRemaining: { 'salt-therapy': 0, 'float-therapy': 1, 'cold-plunge': 0 } };
  assert.deepEqual(visitShortfall(last, ['salt-therapy', 'float-therapy']), ['salt-therapy']);
  assert.equal(visitBalancesAfter(last, ['float-therapy']).sessionsRemaining, 0);
  // Admin +2 on one therapy.
  assert.equal(visitBalancesAfter(last, ['cold-plunge'], 2).therapyRemaining['cold-plunge'], 2);
  assert.equal(visitBalances({ planSnapshot: { type: 'sessions' } }), null);
});

test('older plans without a visit keep one session per therapy', () => {
  assert.equal(checkPlanVisit({ type: 'sessions' }, { lines: [F(60)] }), null);
  assert.equal(sessionsForBooking({ type: 'sessions' }, 3), 3);
});
