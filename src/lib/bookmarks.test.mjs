import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBookmark,
  generateSlug,
  normalizeUrl,
  parseStoredBookmarks,
} from './bookmarks.ts';

test('normalizes a URL with or without https:// to the same saved value', () => {
  assert.equal(
    normalizeUrl('www.example.com/path?q=1'),
    normalizeUrl('https://www.example.com/path?q=1'),
  );
  assert.equal(normalizeUrl('www.example.com/path?q=1'), 'https://www.example.com/path?q=1');
});

test('recovers empty, corrupted, legacy, and non-array storage values', () => {
  for (const raw of [
    null,
    '',
    '{invalid json',
    '{"url":"https://example.com","slug":"mona-7fk2"}',
    '"https://example.com"',
    '42',
  ]) {
    assert.deepEqual(parseStoredBookmarks(raw), []);
  }
});

test('drops malformed entries while retaining valid saved bookmarks', () => {
  const raw = JSON.stringify([
    { url: 'https://www.example.com', slug: 'mona-7fk2' },
    { url: 42, slug: 'mona-abcd' },
    { url: 'https://example.com', slug: 'invalid' },
    null,
    'legacy entry',
  ]);

  assert.deepEqual(parseStoredBookmarks(raw), [
    { url: 'https://www.example.com/', slug: 'mona-7fk2' },
  ]);
});

test('formats a saved bookmark with the exact visible separator', () => {
  assert.equal(
    formatBookmark({ url: 'https://www.example.com', slug: 'mona-7fk2' }),
    'https://www.example.com :: mona-7fk2',
  );
});

test('generates a short base62 slug with the mona- prefix', () => {
  assert.match(generateSlug(), /^mona-[A-Za-z0-9]{4}$/);
});
