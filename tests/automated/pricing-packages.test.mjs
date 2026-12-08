// /pricing cards: the price each package card shows (lib/pricing-packages.js
// packagePrice) must be exactly what checkout charges for the booking its
// "Experience Now" button starts. Read-only — only calls the price
// calculator, never creates anything.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { api } from './support/helpers.mjs';
import { PRICING_PACKAGES, packagePrice, packageQuoteInput } from '../../lib/pricing-packages.js';

let meta = {};
before(async () => {
  const r = await api('/api/therapies');
  assert.equal(r.status, 200);
  for (const t of r.json) meta[t.slug] = t;
});

test('package slugs are unique', () => {
  const slugs = PRICING_PACKAGES.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

for (const pkg of PRICING_PACKAGES) {
  test(`/pricing card = checkout — ${pkg.mode} ${pkg.name}`, async () => {
    const shown = packagePrice(pkg, meta);
    assert.ok(shown > 0, 'card has a price');
    const r = await api('/api/pricing/quote', { method: 'POST', body: packageQuoteInput(pkg, meta) });
    assert.equal(r.status, 200);
    assert.equal(r.json.payableInr, shown);
  });
}
