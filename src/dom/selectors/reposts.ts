/**
 * TikTok Web selectors specific to Reposts (Postingan ulang).
 * Calibrated live on TikTok Web 2026.
 */

export const REPOSTS_SELECTORS = {
  repostTab: [
    '[data-e2e="repost-tab"]',
    '[role="tab"][aria-label*="Repost" i]',
    '[role="tab"][aria-label*="Postingan ulang" i]',
  ],
  repostItemList: ['[data-e2e="user-repost-item-list"]'],
  repostItemCard: [
    '[data-e2e="user-repost-item"]',
    '[data-e2e="user-repost-item-list"] a[href*="/video/"]',
    '[data-e2e="user-repost-item-list"] a[href*="/photo/"]',
  ],
  repostEmptyState: ['[data-e2e="user-repost-empty"]', '[data-e2e="empty-state"]'],
  repostTag: ['[data-e2e="repost-tag"]'],
  repostShareButton: [
    '[data-e2e="video-share-repost"]',
    '#icon-element-repost',
    '[data-e2e="browse-share-group"] a[aria-label*="repost" i]',
    '[data-e2e="browse-share-group"] a[aria-label*="posting ulang" i]',
    '[data-e2e="browse-share-group"] a[aria-label*="postingan ulang" i]',
  ],
} as const;
