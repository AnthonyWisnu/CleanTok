/**
 * Shared DOM query helpers and inbox-drawer guard for TikTok Web.
 */

export const SELECTORS_VERSION = '2026.12';

const INBOX_DRAWER_SELECTOR = '[data-e2e="inbox-list"], [data-e2e="inbox-list-item"]';

export function isInsideInboxDrawer(element: Element | null): boolean {
  if (!element) {
    return false;
  }
  return Boolean(element.closest(INBOX_DRAWER_SELECTOR));
}

export function queryFirst<T extends Element = Element>(
  root: ParentNode,
  selectors: readonly string[],
): T | null {
  for (const selector of selectors) {
    try {
      const match = root.querySelector<T>(selector);
      if (match) {
        return match;
      }
    } catch {
      // Ignore unsupported CSS selector syntax and continue to the next fallback.
    }
  }
  return null;
}

export function queryAllFirstMatch<T extends Element = Element>(
  root: ParentNode,
  selectors: readonly string[],
): T[] {
  for (const selector of selectors) {
    try {
      const matches = Array.from(root.querySelectorAll<T>(selector));
      if (matches.length > 0) {
        return matches;
      }
    } catch {
      // Ignore unsupported selector syntax and continue to the next fallback.
    }
  }
  return [];
}

/**
 * Scans every match across fallback selectors in priority order and returns the first
 * node satisfying `predicate` (e.g. visible and outside hidden background drawers).
 */
export function queryFirstMatching<T extends Element = Element>(
  root: ParentNode,
  selectors: readonly string[],
  predicate: (el: T) => boolean,
): T | null {
  for (const selector of selectors) {
    try {
      const matches = root.querySelectorAll<T>(selector);
      for (const el of matches) {
        if (predicate(el)) {
          return el;
        }
      }
    } catch {
      // Ignore unsupported CSS selector syntax and continue to the next fallback.
    }
  }
  return null;
}
