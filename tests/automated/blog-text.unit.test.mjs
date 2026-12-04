import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanBlogHtml, cleanBlogText } from '../../lib/blog-text.js';

test('blog text — literal \\t / \\n / \\r from the old-site import are not shown', () => {
  const body = '<ol> \\t<li> \\t<h2>Skin</h2> \\t</li> </ol>\\n<p>a\\rb</p>';
  const out = cleanBlogHtml(body);
  assert.ok(!/\\[tnr]/.test(out), out);
  assert.match(out, /<h2>Skin<\/h2>/);
});

test('blog text — excerpt trailing "\\n" removed and whitespace tidied', () => {
  assert.equal(cleanBlogText('recovery journey. \\n'), 'recovery journey.');
  assert.equal(cleanBlogText(null), '');
});

test('blog text — real backslashes and normal text left alone', () => {
  assert.equal(cleanBlogHtml('C:\\\\temp'), 'C:\\\\temp');
  assert.equal(cleanBlogHtml('no escapes here'), 'no escapes here');
});
