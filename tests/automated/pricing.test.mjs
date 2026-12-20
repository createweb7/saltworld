// Every therapy and combo, Solo and Couple, Float 60/90: the price the site
// charges must match the agreed price list (fixtures/combo-prices.json,
// taken from the client's final price sheet, Dec 2026). Read-only — only calls the price
// calculator, never creates anything.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api, loadJson, bookLines, guestsFor } from './support/helpers.mjs';

const PRICES = loadJson('../fixtures/combo-prices.json');

async function quote(slugs, mode, floatMin) {
  const r = await api('/api/pricing/quote', {
    method: 'POST',
    body: { therapies: bookLines(slugs, mode, floatMin), guests: guestsFor(slugs, mode) },
  });
  assert.equal(r.status, 200);
  return r.json;
}

for (const row of PRICES) {
  const label = `${row.name}${row.floatMin ? ` (Float ${row.floatMin})` : ''}`;

  test(`price — ${label} — Solo ₹${row.solo}`, async () => {
    const q = await quote(row.slugs, 'single', row.floatMin);
    assert.equal(q.payableInr, row.solo);
  });

  test(`price — ${label} — Couple ₹${row.couple}`, async () => {
    const q = await quote(row.slugs, 'couple', row.floatMin);
    assert.equal(q.payableInr, row.couple);
  });

  if (row.slugs.length > 1) {
    test(`price — ${label} — combo cheaper than booking separately`, () => {
      assert.ok(row.solo < row.soloSeparate, `Solo ${row.solo} should be < ${row.soloSeparate}`);
      assert.ok(row.couple < row.coupleSeparate, `Couple ${row.couple} should be < ${row.coupleSeparate}`);
    });
  }
}

// The gift page quotes Float at 60 min for Solo and 90 min for Couple; the
// server charges the gift with those same inputs.
test('gift prices — Couple Float ₹5,420, Couple Salt + Sauna + Float ₹9,550', async () => {
  assert.equal((await quote(['float-therapy'], 'couple', 90)).payableInr, 5420);
  assert.equal((await quote(['salt-therapy', 'infrared-sauna', 'float-therapy'], 'couple', 90)).payableInr, 9550);
});

test('no bundle price when children are on the booking', async () => {
  const r = await api('/api/pricing/quote', {
    method: 'POST',
    body: { therapies: bookLines(['salt-therapy', 'float-therapy'], 'single', 60), guests: 1, children: 1 },
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.discounts?.bundle ?? null, null);
});

// Group and Kids (agreed Nov 2026): Salt ₹1,335 each for 3–7, Cold Plunge
// ₹720 each for 3–5, Kids ₹1,600 per child with one adult free.
const PARTY = [
  ['Group Salt Cave 3', 'salt-therapy', 3, 0, 4005],
  ['Group Salt Cave 7', 'salt-therapy', 7, 0, 9345],
  ['Group Cold Plunge 3', 'cold-plunge', 3, 0, 2160],
  ['Group Cold Plunge 5', 'cold-plunge', 5, 0, 3600],
  ['Kids — 1 child + 1 adult', 'salt-therapy', 1, 1, 1600],
  ['Kids — 2 children + 1 adult', 'salt-therapy', 1, 2, 3200],
  ['Kids — 1 child + 2 adults', 'salt-therapy', 2, 1, 2935],
];
for (const [name, slug, guests, children, price] of PARTY) {
  test(`price — ${name} — ₹${price}`, async () => {
    const r = await api('/api/pricing/quote', {
      method: 'POST',
      body: { therapies: [{ slug, sessionMode: slug === 'cold-plunge' ? 'single' : undefined }], guests, children },
    });
    assert.equal(r.status, 200);
    assert.equal(r.json.payableInr, price);
  });
}

// Hot & Cold Contrast (agreed Nov 2026): both options cost the same as the
// Sauna + Cold Plunge combo — ₹3,000 solo, ₹4,700 couple. Option 2 is that
// combo (checked above); Option 1 is the hot-cold-contrast therapy.
for (const [mode, price] of [['single', 3000], ['couple', 4700]]) {
  test(`price — Hot & Cold Contrast Option 1 — ${mode === 'single' ? 'Solo' : 'Couple'} ₹${price}`, async () => {
    const r = await api('/api/pricing/quote', {
      method: 'POST',
      body: { therapies: [{ slug: 'hot-cold-contrast', sessionMode: mode }], guests: mode === 'couple' ? 2 : 1 },
    });
    assert.equal(r.status, 200);
    assert.equal(r.json.payableInr, price);
  });
}

// Contrast Experience inside any package: Sauna + Cold Plunge swapped for the
// hot-cold-contrast step must cost exactly the same as the package with them.
for (const row of PRICES.filter((r) => r.slugs.includes('infrared-sauna') && r.slugs.includes('cold-plunge') && r.slugs.length > 2)) {
  const slugs = [...row.slugs.filter((s) => s !== 'infrared-sauna' && s !== 'cold-plunge'), 'hot-cold-contrast'];
  const label = `${row.name}${row.floatMin ? ` (Float ${row.floatMin})` : ''}`;
  for (const [mode, price] of [['single', row.solo], ['couple', row.couple]]) {
    test(`price — ${label} as Contrast Experience — ${mode === 'single' ? 'Solo' : 'Couple'} ₹${price}`, async () => {
      const q = await quote(slugs, mode, row.floatMin);
      assert.equal(q.payableInr, price);
    });
  }
}
