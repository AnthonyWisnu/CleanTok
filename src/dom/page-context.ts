import type {
  CleanerTargetType,
  CollectionInfo,
  FavoritesScope,
  PageContextStatus,
} from '../core/types';
import {
  detectOnCollectionPage,
  detectOnFavoritesTab,
  detectOnLikedTab,
  detectOnRepostTab,
  detectRepostTabHidden,
  extractActiveCollectionInfo,
  findFavoriteButton,
  findFavoritesTabElement,
  findLikeButton,
  findLikedTabElement,
  findRepostButton,
  scanDomCollections,
} from './inspectors';
import { COMMON_SELECTORS, isInsideInboxDrawer, queryFirst, queryFirstMatching } from './selectors';
import { isElementVisible } from './visibility';

const TIKTOK_HOST_PATTERN = /^(www\.)?tiktok\.com$/i;
const VIDEO_PATH_PATTERN = /\/(video|photo)\/\d+/i;
const URL_AUTHOR_PATTERN = /\/@([^/?#]+)\/(?:video|photo)\/\d+/i;
const HREF_HANDLE_PATTERN = /\/@([^/?#]+)/i;

export interface VideoMetadata {
  url: string;
  author?: string;
}

export function isTikTokUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && TIKTOK_HOST_PATTERN.test(parsed.hostname);
  } catch {
    return false;
  }
}

export function detectLoggedIn(doc: Document = document): boolean {
  const loginButton = queryFirst(doc, COMMON_SELECTORS.loginButton);
  if (loginButton && isElementVisible(loginButton)) {
    return false;
  }

  const profileIndicator = queryFirst(doc, COMMON_SELECTORS.profileNavLink);
  if (profileIndicator && isElementVisible(profileIndicator)) {
    return true;
  }

  const hasProfileTab = Boolean(findLikedTabElement(doc) || findFavoritesTabElement(doc));
  const modal = queryFirstMatching(doc, COMMON_SELECTORS.videoModalContainer, isElementVisible);
  return hasProfileTab || Boolean(modal);
}

export function detectVideoModalOpen(
  doc: Document = document,
  url: string = doc.location?.href ?? '',
): boolean {
  const modal = queryFirstMatching(doc, COMMON_SELECTORS.videoModalContainer, isElementVisible);
  if (modal) {
    return true;
  }
  const closeBtn = queryFirstMatching(doc, COMMON_SELECTORS.videoModalClose, isElementVisible);
  if (closeBtn) {
    return true;
  }
  return (
    VIDEO_PATH_PATTERN.test(url) &&
    Boolean(findLikeButton(doc) || findFavoriteButton(doc) || findRepostButton(doc))
  );
}

export function findVideosTabElement(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(
    doc,
    COMMON_SELECTORS.videosTab,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
}

export function findProfileNavElement(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(doc, COMMON_SELECTORS.profileNavLink, isElementVisible);
}

export function findVideoModalCloseButton(doc: Document = document): HTMLElement | null {
  return queryFirstMatching<HTMLElement>(doc, COMMON_SELECTORS.videoModalClose, isElementVisible);
}

export function findCardClickTarget(card: HTMLElement): HTMLElement {
  return card.querySelector<HTMLElement>('a') ?? card;
}

function mergeCollections(
  domCollections: readonly CollectionInfo[],
  cachedCollections: readonly CollectionInfo[],
  activeCollection: CollectionInfo | null,
): CollectionInfo[] {
  const byId = new Map<string, CollectionInfo>();
  for (const item of cachedCollections) {
    byId.set(item.id, item);
  }
  for (const item of domCollections) {
    byId.set(item.id, item);
  }
  if (activeCollection && !byId.has(activeCollection.id)) {
    byId.set(activeCollection.id, activeCollection);
  }
  return Array.from(byId.values());
}

export function inspectPageContext(
  target: CleanerTargetType = 'liked_videos',
  favoritesScope: FavoritesScope = { mode: 'all_posts' },
  doc: Document = document,
  url: string = doc.location?.href ?? '',
  cachedCollections: readonly CollectionInfo[] = [],
): PageContextStatus {
  if (!isTikTokUrl(url)) {
    return {
      isTikTokTab: false,
      isLoggedIn: false,
      isOnTargetTab: false,
      isVideoModalOpen: false,
      url,
    };
  }

  const activeCollection = extractActiveCollectionInfo(doc, url);
  const availableCollections = mergeCollections(
    scanDomCollections(doc),
    cachedCollections,
    activeCollection,
  );
  const isRepostTabHidden = detectRepostTabHidden(doc);

  let isOnTargetTab: boolean;
  if (target === 'liked_videos') {
    isOnTargetTab = detectOnLikedTab(doc);
  } else if (target === 'favorites') {
    isOnTargetTab =
      favoritesScope.mode === 'collection'
        ? detectOnCollectionPage(doc, url)
        : detectOnFavoritesTab(doc);
  } else {
    isOnTargetTab = detectOnRepostTab(doc) || isRepostTabHidden;
  }

  return {
    isTikTokTab: true,
    isLoggedIn: detectLoggedIn(doc),
    isOnTargetTab,
    isVideoModalOpen: detectVideoModalOpen(doc, url),
    url,
    availableCollections,
    activeCollection,
    isRepostTabHidden,
  };
}

function normalizeDisplayAuthor(raw: string | null | undefined): string | undefined {
  if (!raw) {
    return undefined;
  }
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return undefined;
  }
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

export function extractCurrentVideoMetadata(
  doc: Document = document,
  fallbackUrl: string = doc.location?.href ?? '',
): VideoMetadata {
  let url = fallbackUrl;
  if (!VIDEO_PATH_PATTERN.test(url)) {
    const activeLink = queryFirst<HTMLAnchorElement>(doc, COMMON_SELECTORS.activeVideoLink);
    if (activeLink?.href) {
      url = activeLink.href;
    }
  }

  // Prefer canonical @handle from URL or avatar profile link over formatted display names.
  const urlHandleMatch = URL_AUTHOR_PATTERN.exec(url);
  let author = normalizeDisplayAuthor(urlHandleMatch?.[1]);

  if (!author) {
    const avatarLink = queryFirst<HTMLAnchorElement>(doc, COMMON_SELECTORS.browseUserAvatar);
    const hrefMatch = HREF_HANDLE_PATTERN.exec(avatarLink?.getAttribute('href') ?? '');
    author = normalizeDisplayAuthor(hrefMatch?.[1]);
  }

  if (!author) {
    const authorEl = queryFirst(doc, COMMON_SELECTORS.videoAuthor);
    const closestLinkHref = authorEl?.closest('a')?.getAttribute('href');
    const linkHandleMatch = HREF_HANDLE_PATTERN.exec(closestLinkHref ?? '');
    author = normalizeDisplayAuthor(linkHandleMatch?.[1] ?? authorEl?.textContent);
  }

  return author ? { url, author } : { url };
}
