import type { ActionButtonState, HeartState } from '../../core/types';
import { isAchromaticNeutral, isVividHeartRed, parseColorToRgb } from '../color';
import {
  LIKES_SELECTORS,
  isInsideInboxDrawer,
  queryAllFirstMatch,
  queryFirst,
  queryFirstMatching,
} from '../selectors';
import { isElementVisible } from '../visibility';

function classifyHeartColor(value: string | null | undefined): HeartState | null {
  const rgb = parseColorToRgb(value);
  if (!rgb) {
    return null;
  }
  if (isVividHeartRed(rgb)) {
    return 'LIKED';
  }
  if (isAchromaticNeutral(rgb)) {
    return 'UNLIKED';
  }
  return null;
}

function inspectAriaLabelState(label: string | null): HeartState | null {
  if (!label) {
    return null;
  }
  const trimmed = label.trim();
  if (/^(unlike|remove like|batal suka|hapus suka)/i.test(trimmed)) {
    return 'LIKED';
  }
  if (/^(like video|like this|sukai video|sukai)/i.test(trimmed)) {
    return 'UNLIKED';
  }
  return null;
}

export function findLikedTabElement(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(
    doc,
    LIKES_SELECTORS.likedTab,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function detectOnLikedTab(doc: Document = document): boolean {
  const likedTab = findLikedTabElement(doc);
  if (
    likedTab &&
    (likedTab.getAttribute('aria-selected') === 'true' ||
      likedTab.getAttribute('data-active') === 'true')
  ) {
    return true;
  }

  const list = queryFirstMatching(
    doc,
    LIKES_SELECTORS.likedItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  if (list) {
    return true;
  }

  if (detectExplicitLikedEmptyState(doc)) {
    return true;
  }

  return findLikedItemCards(doc).length > 0;
}

export function findLikedItemCards(doc: Document = document): HTMLElement[] {
  return queryAllFirstMatch<HTMLElement>(doc, LIKES_SELECTORS.likedItemCard).filter(
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function detectExplicitLikedEmptyState(doc: Document = document): boolean {
  return Boolean(
    queryFirstMatching(
      doc,
      LIKES_SELECTORS.likedEmptyState,
      (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
    ),
  );
}

export function detectLikedTabEmpty(doc: Document = document): boolean {
  if (detectExplicitLikedEmptyState(doc)) {
    return true;
  }
  const list = queryFirstMatching(
    doc,
    LIKES_SELECTORS.likedItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  return Boolean(list) && findLikedItemCards(doc).length === 0;
}

export function findLikeButton(doc: Document = document): HTMLElement | null {
  const icon = queryFirstMatching<HTMLElement>(doc, LIKES_SELECTORS.likeIcon, isElementVisible);
  if (icon) {
    const parentButton = icon.closest('button');
    if (parentButton && isElementVisible(parentButton)) {
      return parentButton;
    }
    return icon;
  }
  return queryFirstMatching<HTMLElement>(doc, LIKES_SELECTORS.likeButtonFallback, isElementVisible);
}

/**
 * Strictly inspects whether a Like button represents LIKED or UNLIKED.
 * Fail-safe: returns 'UNKNOWN' on ambiguity so CleanTok never performs blind re-likes.
 */
export function inspectHeartState(likeElement: Element | null): HeartState {
  if (!likeElement) {
    return 'UNKNOWN';
  }

  const button = likeElement.closest('button') ?? likeElement;
  const iconHost = queryFirst(button, LIKES_SELECTORS.likeIcon) ?? likeElement;

  const ariaPressed = button.getAttribute('aria-pressed') ?? iconHost.getAttribute('aria-pressed');
  if (ariaPressed === 'true') {
    return 'LIKED';
  }
  if (ariaPressed === 'false') {
    return 'UNLIKED';
  }

  const dataLiked = button.getAttribute('data-liked') ?? iconHost.getAttribute('data-liked');
  if (dataLiked === 'true') {
    return 'LIKED';
  }
  if (dataLiked === 'false') {
    return 'UNLIKED';
  }

  const colorCandidates: Array<string | null | undefined> = [];
  const view = likeElement.ownerDocument?.defaultView;
  const svgNodes = Array.from(iconHost.querySelectorAll('svg, path, use, g'));

  if (iconHost instanceof HTMLElement) {
    colorCandidates.push(iconHost.style.color);
    if (svgNodes.length > 0 && view && typeof view.getComputedStyle === 'function') {
      colorCandidates.push(view.getComputedStyle(iconHost).color);
    }
  }

  for (const node of svgNodes) {
    const fillOpacity = node.getAttribute('fill-opacity');
    if (fillOpacity !== null && Number(fillOpacity) <= 0.1) {
      continue;
    }
    const attrFill = node.getAttribute('fill');
    colorCandidates.push(attrFill);
    if (node instanceof SVGElement) {
      colorCandidates.push(node.style.color, node.style.fill);
    }
    if (view && typeof view.getComputedStyle === 'function') {
      const computed = view.getComputedStyle(node);
      if (node.tagName.toLowerCase() !== 'svg' || attrFill) {
        colorCandidates.push(computed.fill);
      }
      colorCandidates.push(computed.color);
    }
  }

  let sawLikedColor = false;
  let sawUnlikedColor = false;
  for (const candidate of colorCandidates) {
    const classified = classifyHeartColor(candidate);
    if (classified === 'LIKED') {
      sawLikedColor = true;
    } else if (classified === 'UNLIKED') {
      sawUnlikedColor = true;
    }
  }

  if (sawLikedColor) {
    return 'LIKED';
  }

  const ariaLabel = button.getAttribute('aria-label') ?? iconHost.getAttribute('aria-label');
  const labelState = inspectAriaLabelState(ariaLabel);
  if (labelState) {
    return labelState;
  }

  return sawUnlikedColor ? 'UNLIKED' : 'UNKNOWN';
}

export function inspectLikeButtonState(likeElement: Element | null): ActionButtonState {
  const heart = inspectHeartState(likeElement);
  if (heart === 'LIKED') {
    return 'ACTIVE';
  }
  if (heart === 'UNLIKED') {
    return 'INACTIVE';
  }
  return 'UNKNOWN';
}
