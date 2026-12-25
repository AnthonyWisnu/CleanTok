import type { ActionButtonState } from '../../core/types';
import {
  COMMON_SELECTORS,
  REPOSTS_SELECTORS,
  isInsideInboxDrawer,
  queryAllFirstMatch,
  queryFirst,
  queryFirstMatching,
} from '../selectors';
import { isElementVisible } from '../visibility';

const REMOVE_REPOST_LABEL_PATTERN =
  /(hapus\s+postingan?\s+ulang|remove\s+repost|undo\s+repost|cancel\s+repost|batal\s+posting\s+ulang)/i;
const ADD_REPOST_LABEL_PATTERN = /^(posting\s+ulang|repost)$/i;

export function findRepostTabElement(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(
    doc,
    REPOSTS_SELECTORS.repostTab,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

/**
 * TikTok Web renders `[data-e2e="repost-tab"]` with `display: none` when the account has
 * zero reposted posts. Detect this explicitly so CleanTok treats it as cleanly empty.
 */
export function detectRepostTabHidden(doc: Document = document): boolean {
  const rawTab = queryFirst<HTMLElement>(doc, REPOSTS_SELECTORS.repostTab);
  if (!rawTab) {
    return false;
  }
  const hasVisibleProfileTabs = Boolean(
    queryFirstMatching(doc, COMMON_SELECTORS.videosTab, isElementVisible),
  );
  return hasVisibleProfileTabs && !isElementVisible(rawTab);
}

export function detectOnRepostTab(doc: Document = document): boolean {
  const tab = findRepostTabElement(doc);
  if (
    tab &&
    (tab.getAttribute('aria-selected') === 'true' || tab.getAttribute('data-active') === 'true')
  ) {
    return true;
  }

  const list = queryFirstMatching(
    doc,
    REPOSTS_SELECTORS.repostItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  if (list) {
    return true;
  }

  if (detectExplicitRepostEmptyState(doc)) {
    return true;
  }

  return findRepostItemCards(doc).length > 0;
}

export function findRepostItemCards(doc: Document = document): HTMLElement[] {
  return queryAllFirstMatch<HTMLElement>(doc, REPOSTS_SELECTORS.repostItemCard).filter(
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function detectExplicitRepostEmptyState(doc: Document = document): boolean {
  return Boolean(
    queryFirstMatching(
      doc,
      REPOSTS_SELECTORS.repostEmptyState,
      (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
    ),
  );
}

export function detectRepostTabEmpty(doc: Document = document): boolean {
  if (detectRepostTabHidden(doc) || detectExplicitRepostEmptyState(doc)) {
    return true;
  }
  const list = queryFirstMatching(
    doc,
    REPOSTS_SELECTORS.repostItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  return Boolean(list) && findRepostItemCards(doc).length === 0;
}

export function findRepostButton(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(
    doc,
    REPOSTS_SELECTORS.repostShareButton,
    isElementVisible,
  );
}

/**
 * 3-layer verification for TikTok Web's Repost state (calibrated live 2026):
 *   1. Accessible aria-label on `[data-e2e="video-share-repost"]` ("Hapus postingan ulang" vs "Posting ulang")
 *   2. Presence of visible `[data-e2e="repost-tag"]` ("Anda memposting ulang" / "You reposted")
 *   3. Language-independent SVG checkmark path count inside `[data-e2e="video-share-repost"]` (3 paths vs 2 paths)
 */
export function inspectRepostButtonState(
  repostElement: Element | null,
  doc: Document = repostElement?.ownerDocument ?? document,
): ActionButtonState {
  if (!repostElement) {
    return 'UNKNOWN';
  }

  const ariaLabel = repostElement.getAttribute('aria-label')?.trim() ?? '';
  if (REMOVE_REPOST_LABEL_PATTERN.test(ariaLabel)) {
    return 'ACTIVE';
  }
  if (ADD_REPOST_LABEL_PATTERN.test(ariaLabel)) {
    return 'INACTIVE';
  }

  const repostTag = queryFirstMatching(doc, REPOSTS_SELECTORS.repostTag, isElementVisible);
  if (repostTag) {
    return 'ACTIVE';
  }

  const svg = repostElement.querySelector('svg');
  if (svg) {
    const pathCount = svg.querySelectorAll('path').length;
    if (pathCount >= 3) {
      return 'ACTIVE';
    }
    if (pathCount === 2) {
      return 'INACTIVE';
    }
  }

  return 'UNKNOWN';
}
