import { beforeEach, describe, expect, it } from 'vitest';
import {
  detectCaptcha,
  detectOnCollectionPage,
  detectOnFavoritesTab,
  detectRateLimitToast,
  detectRepostTabEmpty,
  detectRepostTabHidden,
  extractActiveCollectionInfo,
  extractCurrentVideoMetadata,
  findCollectionVideoCards,
  findFavoriteButton,
  findFavoriteItemCards,
  findLikeButton,
  findNextVideoButton,
  findRepostButton,
  findRepostItemCards,
  inspectFavoriteButtonState,
  inspectHeartState,
  inspectPageContext,
  inspectRepostButtonState,
  scanDomCollections,
} from '../../src/dom';
import {
  COLLECTION_DETAIL_PAGE_HTML,
  FAVORITES_COLLECTIONS_LIST_HTML,
  FAVORITES_POSTS_GRID_HTML,
  MODAL_BOOKMARK_ACTIVE_HTML,
  MODAL_BOOKMARK_INACTIVE_HTML,
  MODAL_REPOST_ACTIVE_HTML,
  MODAL_REPOST_INACTIVE_HTML,
  PROFILE_TABS_ALL_VISIBLE_HTML,
  PROFILE_TABS_REPOST_HIDDEN_HTML,
  REPOST_GRID_HTML,
} from './fixtures';

describe('DOM inspectors calibrated against live TikTok Web 2026 fixtures', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('inspects Like heart states including leading-dot alpha rgba and returns UNKNOWN on ambiguity', () => {
    document.body.innerHTML = `
      <button type="button" aria-label="34K Suka" aria-pressed="true">
        <span data-e2e="browse-like-icon">
          <svg fill="rgba(255, 59, 92, 1)"><path></path></svg>
        </span>
      </button>
    `;
    expect(inspectHeartState(findLikeButton(document))).toBe('LIKED');

    document.body.innerHTML = `
      <button type="button" aria-label="34K Suka">
        <span data-e2e="browse-like-icon">
          <svg fill="rgba(255, 255, 255, .9)"><path></path></svg>
        </span>
      </button>
    `;
    expect(inspectHeartState(findLikeButton(document))).toBe('UNLIKED');

    document.body.innerHTML = `<button type="button"><span data-e2e="browse-like-icon"></span></button>`;
    expect(inspectHeartState(findLikeButton(document))).toBe('UNKNOWN');
  });

  it('ignores hidden inbox-list-item traps and reads Favorites -> Postingan grid cleanly', () => {
    document.body.innerHTML = FAVORITES_POSTS_GRID_HTML;
    expect(detectOnFavoritesTab(document)).toBe(true);

    const cards = findFavoriteItemCards(document);
    expect(cards).toHaveLength(2);
    expect(cards[0]?.querySelector('a')?.getAttribute('href')).toContain('7486153290074361106');
    expect(cards[1]?.querySelector('a')?.getAttribute('href')).toContain(
      '/photo/7719149650955275528',
    );
  });

  it('distinguishes active gold (#FACE15) vs inactive Bookmark state without aria-pressed', () => {
    document.body.innerHTML = MODAL_BOOKMARK_ACTIVE_HTML;
    expect(inspectFavoriteButtonState(findFavoriteButton(document))).toBe('ACTIVE');

    document.body.innerHTML = MODAL_BOOKMARK_INACTIVE_HTML;
    expect(inspectFavoriteButtonState(findFavoriteButton(document))).toBe('INACTIVE');
  });

  it('scans Collections list and detects active /collection/... detail pages', () => {
    document.body.innerHTML = FAVORITES_COLLECTIONS_LIST_HTML;
    const collections = scanDomCollections(document, 'https://www.tiktok.com');
    expect(collections).toEqual([
      {
        id: '7084614794250046235',
        name: 'JON',
        url: 'https://www.tiktok.com/@username1380102/collection/JON-7084614794250046235',
        itemCount: 1,
      },
    ]);

    document.body.innerHTML = COLLECTION_DETAIL_PAGE_HTML;
    const collUrl = 'https://www.tiktok.com/@username1380102/collection/JON-7084614794250046235';
    expect(detectOnCollectionPage(document, collUrl)).toBe(true);
    expect(extractActiveCollectionInfo(document, collUrl)).toEqual({
      id: '7084614794250046235',
      name: 'JON',
      url: collUrl,
      itemCount: 1,
    });
    expect(findCollectionVideoCards(document)).toHaveLength(1);
  });

  it('detects hidden repost-tab as empty and verifies 3-layer Repost active vs inactive modal state', () => {
    document.body.innerHTML = PROFILE_TABS_REPOST_HIDDEN_HTML;
    expect(detectRepostTabHidden(document)).toBe(true);
    expect(detectRepostTabEmpty(document)).toBe(true);

    const ctx = inspectPageContext(
      'reposts',
      { mode: 'all_posts' },
      document,
      'https://www.tiktok.com/@username1380102',
    );
    expect(ctx.isRepostTabHidden).toBe(true);
    expect(ctx.isOnTargetTab).toBe(true);

    document.body.innerHTML = PROFILE_TABS_ALL_VISIBLE_HTML;
    expect(detectRepostTabHidden(document)).toBe(false);

    document.body.innerHTML = REPOST_GRID_HTML;
    expect(findRepostItemCards(document)).toHaveLength(1);

    document.body.innerHTML = MODAL_REPOST_ACTIVE_HTML;
    expect(inspectRepostButtonState(findRepostButton(document), document)).toBe('ACTIVE');

    document.body.innerHTML = MODAL_REPOST_INACTIVE_HTML;
    expect(inspectRepostButtonState(findRepostButton(document), document)).toBe('INACTIVE');

    // Language-independent SVG checkmark path fallback (no aria-label and no repost-tag).
    document.body.innerHTML = `
      <a data-e2e="video-share-repost" aria-label="再投稿を取り消す">
        <svg><path></path><path></path><path></path></svg>
      </a>
    `;
    expect(inspectRepostButtonState(findRepostButton(document), document)).toBe('ACTIVE');
  });

  it('extracts canonical @handle from URL/avatar and filters carousel arrows, captchas, and toasts', () => {
    document.body.innerHTML = `
      <div data-e2e="browse-video">
        <a data-e2e="browse-user-avatar" href="/@real_handle">Avatar</a>
        <span data-e2e="browse-username">Fancy Display Name</span>
        <div class="swiper-carousel">
          <button data-e2e="arrow-right" aria-label="Next photo">Slide</button>
        </div>
        <button data-e2e="arrow-right" aria-label="Go to next video">Next</button>
      </div>
    `;
    const meta = extractCurrentVideoMetadata(
      document,
      'https://www.tiktok.com/@real_handle/photo/7719149650955275528',
    );
    expect(meta.author).toBe('@real_handle');
    expect(findNextVideoButton(document)?.getAttribute('aria-label')).toBe('Go to next video');

    document.body.innerHTML = `<div role="dialog">Verifikasi untuk melanjutkan</div><div role="alert">Anda mengetuk terlalu cepat</div>`;
    expect(detectCaptcha(document)).toBe(true);
    expect(detectRateLimitToast(document)).toBe(true);
  });
});
