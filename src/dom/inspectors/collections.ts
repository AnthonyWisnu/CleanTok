import { extractCollectionId, type CollectionInfo } from '../../core';
import {
  FAVORITES_SELECTORS,
  isInsideInboxDrawer,
  queryAllFirstMatch,
  queryFirstMatching,
} from '../selectors';
import { isElementVisible } from '../visibility';

const COLLECTION_URL_PATTERN = /\/collection\/[^/?#]+/i;
const COUNT_NUMBER_PATTERN = /(\d+)/;

function parseCountFromText(raw: string | null | undefined): number | undefined {
  if (!raw) {
    return undefined;
  }
  const match = COUNT_NUMBER_PATTERN.exec(raw.replace(/[.,]/g, ''));
  if (!match?.[1]) {
    return undefined;
  }
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toAbsoluteCollectionUrl(href: string, origin: string): string {
  try {
    return new URL(href, origin || 'https://www.tiktok.com').href;
  } catch {
    return href;
  }
}

export function isCollectionPageUrl(url: string): boolean {
  return COLLECTION_URL_PATTERN.test(url);
}

export function detectOnCollectionPage(
  doc: Document = document,
  url: string = doc.location?.href ?? '',
): boolean {
  return isCollectionPageUrl(url);
}

export function extractActiveCollectionInfo(
  doc: Document = document,
  url: string = doc.location?.href ?? '',
): CollectionInfo | null {
  if (!isCollectionPageUrl(url)) {
    return null;
  }

  const id = extractCollectionId(url) ?? url;
  const h1 = doc.querySelector('h1');
  const h2 = doc.querySelector('h2');
  const nameFromHeading = h1?.textContent?.trim();
  const fallbackName = id;
  const itemCount = parseCountFromText(h2?.textContent);

  return {
    id,
    name: nameFromHeading || fallbackName,
    url,
    ...(itemCount !== undefined ? { itemCount } : {}),
  };
}

/**
 * Scans visible Collection cards on the Favorites -> Koleksi sub-tab.
 * Calibrated live 2026: `[data-e2e="collection-item-list"]` -> `[data-e2e="collection-list-item"]`
 * -> `a[href*="/collection/"]` + `[data-e2e="collection-card-footer"] span`.
 */
export function scanDomCollections(
  doc: Document = document,
  origin: string = doc.location?.origin || 'https://www.tiktok.com',
): CollectionInfo[] {
  const list = queryFirstMatching(
    doc,
    FAVORITES_SELECTORS.collectionItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  const scope: ParentNode = list ?? doc;
  const links = Array.from(scope.querySelectorAll<HTMLAnchorElement>('a[href*="/collection/"]'));

  const seen = new Set<string>();
  const results: CollectionInfo[] = [];

  for (const link of links) {
    if (!isElementVisible(link) || isInsideInboxDrawer(link)) {
      continue;
    }
    const rawHref = link.getAttribute('href');
    if (!rawHref) {
      continue;
    }
    const fullUrl = toAbsoluteCollectionUrl(rawHref, origin);
    const id = extractCollectionId(fullUrl);
    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);

    const footer = link.querySelector('[data-e2e="collection-card-footer"]');
    const spans = footer ? Array.from(footer.querySelectorAll('span')) : [];
    const name =
      spans[0]?.textContent?.trim() ||
      link.querySelector('img')?.getAttribute('alt')?.trim() ||
      link.textContent?.trim() ||
      id;
    const itemCount = parseCountFromText(spans[1]?.textContent);

    results.push({
      id,
      name,
      url: fullUrl,
      ...(itemCount !== undefined ? { itemCount } : {}),
    });
  }

  return results;
}

export function findCollectionVideoCards(doc: Document = document): HTMLElement[] {
  return queryAllFirstMatch<HTMLElement>(doc, FAVORITES_SELECTORS.collectionVideoCard).filter(
    (el) => {
      if (!isElementVisible(el) || isInsideInboxDrawer(el)) {
        return false;
      }
      // Exclude collection folder cards (which link to /collection/ instead of /video/ or /photo/).
      const href =
        el instanceof HTMLAnchorElement
          ? el.getAttribute('href')
          : el.querySelector('a')?.getAttribute('href');
      if (href && COLLECTION_URL_PATTERN.test(href)) {
        return false;
      }
      return true;
    },
  );
}

export function detectCollectionPageEmpty(doc: Document = document): boolean {
  const explicitEmpty = queryFirstMatching(
    doc,
    FAVORITES_SELECTORS.favoritesEmptyState,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  if (explicitEmpty) {
    return true;
  }

  const list = queryFirstMatching(
    doc,
    FAVORITES_SELECTORS.collectionItemList,
    (el) => isElementVisible(el) && !isInsideInboxDrawer(el),
  );
  return Boolean(list) && findCollectionVideoCards(doc).length === 0;
}
