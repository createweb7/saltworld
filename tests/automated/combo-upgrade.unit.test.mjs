import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comboOptions, upgradeBlocker, upgradeWindow, bookingsDueOffer, upgradeToken, bookingIdFromToken, priceKey } from '../../lib/combo-upgrade.js';
import { resolveComboPrice } from '../../lib/combo-pricing.js';

const H = 3600000;
const completedAt = '2026-12-22T06:00:00.000Z'; // 11:30 IST
const floatSolo = (over = {}) => ({
  id: 'b1', ref: 'SW-TEST', status: 'completed', payment: 'online', sessionMode: 'single', guests: 1,
  therapies: [{ slug: 'float-therapy', durationMin: 60 }],
  pricingBreakdown: { payableInr: 2750, lines: [{ slug: 'float-therapy', priceInr: 2750 }] }, total: 2750,
  completedAt, ...over,
});
const at = (h) => new Date(new Date(completedAt).getTime() + h * H);

test('combo upgrade — offers only combos that contain the booked Float 60, solo, paying the difference', () => {
  const opts = comboOptions(floatSolo(), { now: at(1) });
  assert.ok(opts.length > 0);
  for (const o of opts) {
    assert.ok(o.slugs.includes('float-therapy'));
    assert.equal(o.floatDurationMin, 60);
    assert.ok(o.key.startsWith('solo|'));
    assert.deepEqual(o.addSlugs, o.slugs.filter((s) => s !== 'float-therapy'));
    assert.equal(o.payInr, o.comboPriceInr - 2750);
    assert.ok(o.payInr > 0);
  }
  const salt = opts.find((o) => o.slugs.join(',') === 'float-therapy,salt-therapy');
  assert.equal(salt.comboPriceInr, resolveComboPrice({ slugs: ['float-therapy', 'salt-therapy'], sessionMode: 'single', floatDurationMin: 60 }));
  // Fewest added therapies first.
  assert.equal(opts[0].addSlugs.length, 1);
});

test('combo upgrade — couple Float 90 gets couple, 90-minute combos only', () => {
  const opts = comboOptions(floatSolo({ sessionMode: 'couple', therapies: [{ slug: 'float-therapy', durationMin: 90 }] }), { now: at(1) });
  assert.ok(opts.length > 0);
  assert.ok(opts.every((o) => o.key.startsWith('couple|') && o.floatDurationMin === 90));
});

test('combo upgrade — a Salt Cave visit can add a Float of either length', () => {
  const b = floatSolo({ therapies: [{ slug: 'salt-therapy' }], pricingBreakdown: { payableInr: 1780 }, total: 1780 });
  const durations = new Set(comboOptions(b, { now: at(1) }).filter((o) => o.addSlugs.includes('float-therapy')).map((o) => o.floatDurationMin));
  assert.deepEqual([...durations].sort(), [60, 90]);
});

test('combo upgrade — 24-hour window from completion', () => {
  assert.equal(upgradeWindow(floatSolo(), at(0)).deadline, at(24).toISOString());
  assert.equal(upgradeBlocker(floatSolo(), at(23.9)), null);
  assert.equal(upgradeBlocker(floatSolo(), at(24.1)), 'window_closed');
  assert.deepEqual(comboOptions(floatSolo(), { now: at(25) }), []);
});

test('combo upgrade — not offered for memberships, carried-over, cancelled, groups, other therapies, or twice', () => {
  assert.equal(upgradeBlocker(floatSolo({ payment: 'membership' }), at(1)), 'payment_membership');
  assert.equal(upgradeBlocker(floatSolo({ payment: 'carried-over' }), at(1)), 'payment_carried-over');
  assert.equal(upgradeBlocker(floatSolo({ status: 'cancelled' }), at(1)), 'status_cancelled');
  assert.equal(upgradeBlocker(floatSolo({ status: 'confirmed' }), at(1)), 'status_confirmed');
  assert.equal(upgradeBlocker(floatSolo({ guests: 3 }), at(1)), 'group_booking');
  assert.equal(upgradeBlocker(floatSolo({ children: 1 }), at(1)), 'group_booking');
  assert.equal(upgradeBlocker(floatSolo({ therapies: [{ slug: 'kids-salt-therapy' }] }), at(1)), 'not_combo_therapy');
  assert.equal(upgradeBlocker(floatSolo({ comboUpgrade: { at: 'x' } }), at(1)), 'already_upgraded');
  // Checked in but not yet complete: reception can still upgrade.
  assert.equal(upgradeBlocker(floatSolo({ status: 'checked_in', completedAt: undefined, schedule: [{ to: completedAt }] }), at(1)), null);
});

test('combo upgrade — "worth separately" adds up the added therapies own prices', () => {
  const separatePrices = { [priceKey('salt-therapy', 'single', null)]: 1780, [priceKey('cold-plunge', 'single', null)]: 1200 };
  const o = comboOptions(floatSolo(), { now: at(1), separatePrices }).find((x) => x.slugs.join(',') === 'cold-plunge,float-therapy,salt-therapy');
  assert.equal(o.separateInr, 2980);
});

test('combo upgrade — WhatsApp offer waits an hour after Complete, daytime only, once', () => {
  const b = floatSolo();
  assert.equal(bookingsDueOffer([b], at(0.5)).length, 0); // too soon
  assert.equal(bookingsDueOffer([b], at(1.5)).length, 1); // 13:00 IST
  assert.equal(bookingsDueOffer([{ ...b, comboOffer: { sentAt: 'x' } }], at(1.5)).length, 0);
  assert.equal(bookingsDueOffer([b], at(12)).length, 0); // 23:30 IST, quiet hours
  assert.equal(bookingsDueOffer([b], at(21)).length, 1); // 08:30 IST next day, still within 24h
});

test('combo upgrade — guest link is signed and cannot be edited', () => {
  const t = upgradeToken('abc-123');
  assert.equal(bookingIdFromToken(t), 'abc-123');
  assert.equal(bookingIdFromToken(t.replace('abc-123', 'abc-124')), null);
  assert.equal(bookingIdFromToken('abc-123'), null);
  assert.equal(bookingIdFromToken(''), null);
});

test('combo upgrade — combos that cost more than adding the therapy alone are not offered', () => {
  const separatePrices = { [priceKey('cold-plunge', 'single', null)]: 960, [priceKey('salt-therapy', 'single', null)]: 1780 };
  const opts = comboOptions(floatSolo(), { now: at(1), separatePrices });
  assert.equal(opts.find((o) => o.slugs.join(',') === 'cold-plunge,float-therapy'), undefined); // ₹1,070 vs ₹960 alone
  assert.ok(opts.find((o) => o.slugs.join(',') === 'float-therapy,salt-therapy')); // ₹1,710 vs ₹1,780 alone
});
