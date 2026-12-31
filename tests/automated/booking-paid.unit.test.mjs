// What a cancelled booking refunds to the wallet: only money actually received.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookingPaidInr } from '../../lib/loyalty.js';

test('bookingPaidInr — online paid, counter-marked, and unpaid', () => {
  assert.equal(bookingPaidInr({ payment: 'online', paymentStatus: 'paid', total: 960 }), 960);
  assert.equal(bookingPaidInr({ payment: 'online', paymentStatus: 'captured', total: 960 }), 960);
  assert.equal(bookingPaidInr({ payment: 'online', total: 960 }), 0); // checkout abandoned
  assert.equal(bookingPaidInr({ payment: 'at-visit', total: 960 }), 0); // not marked paid
  assert.equal(bookingPaidInr({ payment: 'at-visit', paymentStatus: 'paid', total: 960,
    paidAtCounter: { method: 'cash', amountInr: 960 } }), 960);
  assert.equal(bookingPaidInr({ payment: 'at-visit', paymentStatus: 'paid', total: 960 }), 0); // no counter record
  assert.equal(bookingPaidInr({ payment: 'membership', paymentStatus: 'paid', total: 960 }), 0);
  assert.equal(bookingPaidInr({ payment: 'offline', total: 960 }), 0); // old-site import
  assert.equal(bookingPaidInr(null), 0);
});
