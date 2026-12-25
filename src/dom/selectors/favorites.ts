/**
 * TikTok Web selectors specific to Favorites (Favorit: All Posts & Per Collection).
 * Calibrated live on TikTok Web 2026.
 */

export const FAVORITES_SELECTORS = {
  favoritesTab: [
    '[data-e2e="favorites-tab"]',
    '[role="tab"][aria-label*="Favorites" i]',
    '[role="tab"][aria-label*="Favorit" i]',
  ],
  subTabPosts: ['[data-e2e="sub-tab-posts"]', 'button#posts'],
  subTabCollections: ['[data-e2e="sub-tab-collections"]', 'button#collections'],
  favoritesItemList: ['[data-e2e="favorites-item-list"]', '#favorites-item-list'],
  favoritesItemCard: [
    '[data-e2e="favorites-item"]',
    '[data-e2e="favorites-item-list"] a[href*="/video/"]',
    '[data-e2e="favorites-item-list"] a[href*="/photo/"]',
  ],
  favoritesEmptyState: ['[data-e2e="favorites-empty"]', '[data-e2e="empty-state"]'],
  collectionItemList: ['[data-e2e="collection-item-list"]', '#collection-item-list'],
  collectionListCard: [
    '[data-e2e="collection-list-item"]',
    '[data-e2e="collection-item-list"] a[href*="/collection/"]',
  ],
  collectionVideoCard: [
    '[data-e2e="collection-item-list"] [data-e2e="collection-item"]',
    '[data-e2e="collection-item-list"] a[href*="/video/"]',
    '[data-e2e="collection-item-list"] a[href*="/photo/"]',
  ],
  collectionCardFooter: ['[data-e2e="collection-card-footer"]'],
  favoriteIcon: ['[data-e2e="browse-favorite-icon"]', '[data-e2e="undefined-icon"]'],
  favoriteButtonFallback: [
    'button[aria-label*="Remove from Favorites" i]',
    'button[aria-label*="Add to Favorites" i]',
    'button[aria-label*="Favorit" i]',
  ],
} as const;
