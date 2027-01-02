import test from 'node:test';
import assert from 'node:assert/strict';
import { legsFromSchedule, buildOverridePlan, relaxFinishedBuffers, validateStart, reasonMessage, istTime } from '../../lib/staff-override.js';
import { hasPermission, PERMISSIONS } from '../../lib/permissions.js';

const T = (slug, dur, post, clean, extra = {}) => ({ slug, name: slug, durationMin: dur, preBufferMin: 0, postBufferMin: post, cleaningBufferMin: clean, ...extra });
const FLOAT = T('float-therapy', 60, 30, 30);
const SALT = T('salt-therapy', 60, 15, 5);
const SAUNA = T('infrared-sauna', 30, 30, 0);
const COLD = T('cold-plunge', 30, 30, 0);
const at = (hhmm) => new Date(`2027-01-02T${hhmm}:00+05:30`).getTime();

test('only managers and super admin may override; reception may not', () => {
  assert.equal(hasPermission({ role: 'manager' }, PERMISSIONS.BOOKINGS_OVERRIDE), true);
  assert.equal(hasPermission({ role: 'super_admin' }, PERMISSIONS.BOOKINGS_OVERRIDE), true);
  assert.equal(hasPermission({ role: 'reception' }, PERMISSIONS.BOOKINGS_OVERRIDE), false);
  assert.equal(hasPermission({ role: 'marketing' }, PERMISSIONS.BOOKINGS_OVERRIDE), false);
});

test('Float starts at the chosen time, not the next fixed start', () => {
  const j = buildOverridePlan(at('15:00'), [FLOAT], { 'float-therapy': 90 });
  assert.equal(istTime(new Date(j.plan[0].from).getTime()), '15:00');
  assert.equal(istTime(new Date(j.plan[0].to).getTime()), '16:30');
  assert.equal(istTime(new Date(j.visitTo).getTime()), '17:00'); // + cleaning
});

test('combo legs run back-to-back with the usual changeover', () => {
  const j = buildOverridePlan(at('15:00'), [SALT, FLOAT], {});
  assert.equal(istTime(new Date(j.plan[1].from).getTime()), '16:15'); // 16:00 + max(15, min(5,30))
  const c = buildOverridePlan(at('15:00'), [SAUNA, COLD], {});
  assert.equal(istTime(new Date(c.plan[1].from).getTime()), '15:30'); // Hot & Cold: straight in
});

test('legs come from the schedule in running order; two-room legs count once', () => {
  const legs = legsFromSchedule([
    { therapySlug: 'float-therapy', from: '2027-01-02T10:00:00Z', to: '2027-01-02T11:30:00Z' },
    { therapySlug: 'hot-cold-contrast', from: '2027-01-02T08:00:00Z', to: '2027-01-02T09:00:00Z' },
    { therapySlug: 'hot-cold-contrast', from: '2027-01-02T08:00:00Z', to: '2027-01-02T09:00:00Z' },
  ]);
  assert.deepEqual(legs.map((l) => [l.therapySlug, l.durationMin]), [['hot-cold-contrast', 60], ['float-therapy', 90]]);
});

test('room ready only drops cleaning time of sessions already finished', () => {
  const now = at('15:00');
  const ctx = { scheduleByResource: new Map([['tank', [
    { endsAt: new Date(at('14:50')).toISOString(), bufferMin: 60 },
    { endsAt: new Date(at('17:00')).toISOString(), bufferMin: 60 },
  ]]]) };
  const out = relaxFinishedBuffers(ctx, now).scheduleByResource.get('tank');
  assert.deepEqual(out.map((i) => i.bufferMin), [0, 60]);
  assert.equal(ctx.scheduleByResource.get('tank')[0].bufferMin, 60); // original untouched
});

test('start must be today and at most 30 min ago', () => {
  const now = at('15:00');
  assert.equal(validateStart(at('15:00'), now), null);
  assert.equal(validateStart(at('14:35'), now), null);
  assert.equal(validateStart(at('14:20'), now), 'too_early');
  assert.equal(validateStart(new Date('2027-01-03T10:00:00+05:30').getTime(), now), 'not_today');
  assert.equal(validateStart(NaN, now), 'bad_start');
});

test('room-busy reason says doesn\u2019t fit and names the leg', () => {
  assert.match(reasonMessage('capacity_full_float-therapy', 'Float Therapy'), /Float Therapy.*Doesn.t fit/);
});

test('Salt Cave full says not enough places', () => {
  assert.match(reasonMessage('capacity_full_salt-therapy', 'Salt Therapy'), /not enough places/);
});
