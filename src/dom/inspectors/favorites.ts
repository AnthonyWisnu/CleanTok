import type { ActionButtonState } from '../../core/types';
import { isAchromaticNeutral, isBookmarkGold, parseColorToRgb } from '../color';
import {
  FAVORITES_SELECTORS,
  isInsideInboxDrawer,
  queryAllFirstMatch,
  queryFirst,
  queryFirstMatching,
} from '../selectors';
import { isElementVisible } from '../visibility';

function classifyBookmarkColor(value: string | null | undefined): ActionButtonState | null {
  const rgb = parseColorToRgb(value);
  if (!rgb) {
    return null;
  }
  if (isBookmarkGold(rgb)) {
    return 'ACTIVE';
  }
  if (isAchromaticNeutral(rgb)) {
    return 'INACTIVE';
  }
  return null;
}

export function findFavoritesTabElement(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(
    doc,
    FAVORITES_SELECTORS.favoritesTab,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function findFavoritesPostsSubTab(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(
    doc,
    FAVORITES_SELECTORS.subTabPosts,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function findFavoritesCollectionsSubTab(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(
    doc,
    FAVORITES_SELECTORS.subTabCollections,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function isFavoritesPostsSubTabActive(doc: Document = document): boolean {
  const postsBtn = findFavoritesPostsSubTab(doc);
  if (postsBtn) {
    if (postsBtn.getAttribute('aria-selected') === 'true') {
      return true;
    }
    if (postsBtn.className.includes('TUXButton--default')) {
      return true;
    }
  }
  return Boolean(
    queryFirstMatching(
      doc,
      FAVORITES_SELECTORS.favoritesItemList,
      (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
    ),
  );
}

export function detectOnFavoritesTab(doc: Document = document): boolean {
  const tab = findFavoritesTabElement(doc);
  if (
    tab &&
    (tab.getAttribute('aria-selected') === 'true' || tab.getAttribute('data-active') === 'true')
  ) {
    return true;
  }

  const list = queryFirstMatching(
    doc,
    FAVORITES_SELECTORS.favoritesItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  if (list) {
    return true;
  }

  if (findFavoritesPostsSubTab(doc) || findFavoritesCollectionsSubTab(doc)) {
    return true;
  }

  return findFavoriteItemCards(doc).length > 0;
}

export function findFavoriteItemCards(doc: Document = document): HTMLElement[] {
  return queryAllFirstMatch<HTMLElement>(doc, FAVORITES_SELECTORS.favoritesItemCard).filter(
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function detectExplicitFavoritesEmptyState(doc: Document = document): boolean {
  return Boolean(
    queryFirstMatching(
      doc,
      FAVORITES_SELECTORS.favoritesEmptyState,
      (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
    ),
  );
}

export function detectFavoritesTabEmpty(doc: Document = document): boolean {
  if (detectExplicitFavoritesEmptyState(doc)) {
    return true;
  }
  const list = queryFirstMatching(
    doc,
    FAVORITES_SELECTORS.favoritesItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  return Boolean(list) && findFavoriteItemCards(doc).length === 0;
}

export function findFavoriteButton(doc: Document = document): HTMLElement | null {
  const icon = queryFirstMatching<HTMLElement>(
    doc,
    FAVORITES_SELECTORS.favoriteIcon,
    isElementVisible,
  );
  if (icon) {
    const parentButton = icon.closest('button');
    if (parentButton && isElementVisible(parentButton)) {
      return parentButton;
    }
    return icon;
  }
  return queryFirstMatching<HTMLElement>(
    doc,
    FAVORITES_SELECTORS.favoriteButtonFallback,
    isElementVisible,
  );
}

/**
 * Inspects TikTok Web's Bookmark/Favorite button (`[data-e2e="browse-favorite-icon"]`).
 * Calibrated live 2026: active bookmark uses `<path fill="#FACE15">` (`rgb(250, 206, 21)`),
 * inactive bookmark uses `<path fill="currentColor">` inheriting neutral white/gray color.
 */
export function inspectFavoriteButtonState(favElement: Element | null): ActionButtonState {
  if (!favElement) {
    return 'UNKNOWN';
  }

  const button = favElement.closest('button') ?? favElement;
  const iconHost = queryFirst(button, FAVORITES_SELECTORS.favoriteIcon) ?? favElement;

  const ariaPressed = button.getAttribute('aria-pressed') ?? iconHost.getAttribute('aria-pressed');
  if (ariaPressed === 'true') {
    return 'ACTIVE';
  }
  if (ariaPressed === 'false') {
    return 'INACTIVE';
  }

  const colorCandidates: Array<string | null | undefined> = [];
  const view = favElement.ownerDocument?.defaultView;
  const svgNodes = Array.from(iconHost.querySelectorAll('svg, path, use, g'));

  for (const node of svgNodes) {
    const fillOpacity = node.getAttribute('fill-opacity');
    if (fillOpacity !== null && Number(fillOpacity) <= 0.1) {
      continue;
    }
    const attrFill = node.getAttribute('fill');
    colorCandidates.push(attrFill);
    if (node instanceof SVGElement) {
      colorCandidates.push(node.style.fill, node.style.color);
    }
    if (view && typeof view.getComputedStyle === 'function') {
      const computed = view.getComputedStyle(node);
      if (node.tagName.toLowerCase() !== 'svg' || attrFill) {
        colorCandidates.push(computed.fill);
      }
      colorCandidates.push(computed.color);
    }
  }

  let sawGold = false;
  let sawNeutral = false;
  for (const candidate of colorCandidates) {
    const classified = classifyBookmarkColor(candidate);
    if (classified === 'ACTIVE') {
      sawGold = true;
    } else if (classified === 'INACTIVE') {
      sawNeutral = true;
    }
  }

  if (sawGold) {
    return 'ACTIVE';
  }
  if (sawNeutral) {
    return 'INACTIVE';
  }
  return 'UNKNOWN';
}
