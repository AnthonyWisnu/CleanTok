/**
 * TikTok Web selectors specific to Liked Videos (Disukai).
 */

export const LIKES_SELECTORS = {
  likedTab: [
    '[data-e2e="liked-tab"]',
    '[role="tab"][aria-label*="Liked" i]',
    '[role="tab"][aria-label*="Disukai" i]',
  ],
  likedItemList: ['[data-e2e="user-liked-item-list"]'],
  likedItemCard: [
    '[data-e2e="user-liked-item"]',
    '[data-e2e="user-liked-item-list"] a[href*="/video/"]',
    '[data-e2e="user-liked-item-list"] a[href*="/photo/"]',
  ],
  likedEmptyState: ['[data-e2e="user-liked-empty"]', '[data-e2e="empty-state"]'],
  likeIcon: ['[data-e2e="browse-like-icon"]', '[data-e2e="like-icon"]'],
  likeButtonFallback: [
    'button[aria-label*="Unlike" i]',
    'button[aria-label*="Like video" i]',
    'button[aria-label*="Batal suka" i]',
    'button[aria-label*="Sukai video" i]',
  ],
} as const;
