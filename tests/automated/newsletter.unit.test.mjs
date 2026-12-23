import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnquiry } from '../../lib/enquiry.js';

test('newsletter: email only, required and valid', () => {
  assert.deepEqual(validateEnquiry({}, 'newsletter').errors, { email: 'Please enter your email.' });
  assert.ok(validateEnquiry({ email: 'nope' }, 'newsletter').errors.email);
  const ok = validateEnquiry({ email: '  Guest@Example.COM ', name: 'ignored' }, 'newsletter');
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.values.email, 'guest@example.com');
  assert.equal(ok.values.topic, 'Newsletter');
  assert.equal(ok.values.name, '');
});
