/**
 * Pure canonical TikTok post and collection URL identifier helpers.
 */

const POST_ID_PATTERN = /\/(?:video|photo)\/(\d+)/i;
const COLLECTION_PATH_PATTERN = /\/collection\/([^/?#]+)/i;
const TRAILING_DIGITS_PATTERN = /(\d{6,})$/;

export function extractPostId(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  const match = POST_ID_PATTERN.exec(url);
  return match?.[1] ?? null;
}

export function extractCollectionId(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  const match = COLLECTION_PATH_PATTERN.exec(url);
  const slug = match?.[1];
  if (!slug) {
    return null;
  }
  const trailingDigits = TRAILING_DIGITS_PATTERN.exec(slug);
  if (trailingDigits?.[1]) {
    return trailingDigits[1];
  }
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export function getCanonicalPostKey(url: string, author?: string): string {
  const id = extractPostId(url);
  if (id) {
    return `post:${id}`;
  }
  try {
    const parsed = new URL(url);
    return `url:${parsed.origin}${parsed.pathname}${author ? `|${author}` : ''}`;
  } catch {
    return `raw:${url}${author ? `|${author}` : ''}`;
  }
}
