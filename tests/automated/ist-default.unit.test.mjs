import test from 'node:test';
import assert from 'node:assert/strict';
import { installIstDefault } from '../../lib/ist-default.js';

installIstDefault();
const d = new Date('2026-12-24T03:30:00Z'); // 9:00 AM in India

test('times format in India time by default', () => {
  assert.match(d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }), /^9:00\s?am$/i);
  assert.match(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(d), /^9:00\s?am$/i);
});
test('dates near midnight use the India date', () => {
  const late = new Date('2026-12-24T20:00:00Z'); // 1:30 AM on 25 Dec in India
  assert.match(late.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), /^25 Dec$/);
});
test('an explicit timeZone is respected', () => {
  assert.match(d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }), /^03:30$/);
});
