export interface Bookmark {
  url: string;
  slug: string;
}

const slugPattern = /^mona-[A-Za-z0-9]{4}$/;
const hostPortPattern = /^(?:localhost|[A-Za-z0-9.-]+):\d+(?:[/?#]|$)/;
const base62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export function normalizeUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;

  const value = input.trim();
  if (!value) return null;

  const scheme = value.match(/^([a-z][a-z\d+.-]*):/i)?.[1]?.toLowerCase();
  let candidate: string;

  if (scheme === 'http' || scheme === 'https') {
    if (!/^https?:\/\//i.test(value)) return null;
    candidate = value;
  } else if (scheme) {
    if (!hostPortPattern.test(value)) return null;
    candidate = `https://${value}`;
  } else {
    candidate = value.startsWith('//') ? `https:${value}` : `https://${value}`;
  }

  try {
    const url = new URL(candidate);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function parseStoredBookmarks(raw: unknown): Bookmark[] {
  if (typeof raw !== 'string' || raw.length === 0) return [];

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(value)) return [];

  const bookmarks: Bookmark[] = [];
  for (const item of value) {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) continue;

    const url = normalizeUrl(item.url);
    if (!url || typeof item.slug !== 'string' || !slugPattern.test(item.slug)) continue;

    bookmarks.push({ url, slug: item.slug });
  }

  return bookmarks;
}

export function generateSlug(existingSlugs: Iterable<string> = []): string {
  const occupied = new Set(existingSlugs);
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) throw new Error('Secure random numbers are unavailable.');

  for (let attempt = 0; attempt < 128; attempt += 1) {
    let suffix = '';
    while (suffix.length < 4) {
      const bytes = cryptoApi.getRandomValues(new Uint8Array(8));
      for (const byte of bytes) {
        if (byte < 248) suffix += base62[byte % base62.length];
        if (suffix.length === 4) break;
      }
    }

    const slug = `mona-${suffix}`;
    if (!occupied.has(slug)) return slug;
  }

  throw new Error('Could not generate a unique bookmark slug.');
}

export function formatBookmark(bookmark: Bookmark): string {
  return `${bookmark.url} :: ${bookmark.slug}`;
}
