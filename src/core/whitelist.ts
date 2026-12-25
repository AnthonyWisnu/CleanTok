/**
 * Pure creator whitelist normalization and matching helpers.
 */

export const MAX_WHITELIST_ENTRIES = 200;

const HANDLE_PATTERN = /^[a-z0-9._]{1,64}$/;
const TIKTOK_PROFILE_URL_PATTERN = /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([^/?#\s]+)/i;

/**
 * Normalizes a raw user input (`@handle`, `handle`, or full `tiktok.com/@handle` URL)
 * into a canonical lowercase handle without leading `@`. Returns `null` if invalid.
 */
export function normalizeCreatorHandle(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }

  let candidate = raw.trim();
  if (!candidate) {
    return null;
  }

  const urlMatch = TIKTOK_PROFILE_URL_PATTERN.exec(candidate);
  if (urlMatch?.[1]) {
    candidate = urlMatch[1];
  }

  candidate = candidate.replace(/^@+/, '').trim().toLowerCase();
  if (!HANDLE_PATTERN.test(candidate)) {
    return null;
  }

  return candidate;
}

/**
 * Normalizes, deduplicates, and caps a whitelist array while preserving entry order.
 */
export function sanitizeWhitelist(
  input: unknown,
  maxEntries: number = MAX_WHITELIST_ENTRIES,
): string[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  const cap = Math.max(0, Math.floor(maxEntries));

  for (const item of input) {
    if (typeof item !== 'string') {
      continue;
    }
    const normalized = normalizeCreatorHandle(item);
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    result.push(normalized);
    if (result.length >= cap) {
      break;
    }
  }

  return result;
}

export function isCreatorWhitelisted(
  author: string | null | undefined,
  whitelist: readonly string[],
): boolean {
  if (whitelist.length === 0) {
    return false;
  }
  const normalizedAuthor = normalizeCreatorHandle(author);
  if (!normalizedAuthor) {
    return false;
  }
  for (const entry of whitelist) {
    if (normalizeCreatorHandle(entry) === normalizedAuthor) {
      return true;
    }
  }
  return false;
}
