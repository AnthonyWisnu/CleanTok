/**
 * Shared TikTok Web selectors used across all 3 cleaning features.
 */

export const COMMON_SELECTORS = {
  userPage: ['[data-e2e="user-page"]'],
  loginButton: [
    '[data-e2e="top-login-button"]',
    '#header-login-button',
    'button[data-e2e="login-button"]',
  ],
  profileNavLink: [
    '[data-e2e="nav-profile"]',
    '[data-e2e="profile-icon"]',
    '[data-e2e="user-avatar"]',
    'a[href^="/@"][data-e2e*="profile"]',
  ],
  videosTab: [
    '[data-e2e="videos-tab"]',
    '[role="tab"][aria-label*="Videos" i]',
    '[role="tab"][aria-label*="Video" i]',
  ],
  videoModalContainer: [
    '[data-e2e="browse-video"]',
    '[data-e2e="browse-video-desc"]',
    '[data-e2e="browse-like-icon"]',
    '[data-e2e="browse-favorite-icon"]',
  ],
  videoModalClose: [
    '[data-e2e="browse-close"]',
    'button[aria-label="Close" i]',
    'button[aria-label="Tutup" i]',
  ],
  nextVideoButton: [
    'button[aria-label*="next video" i]',
    'button[aria-label*="video berikutnya" i]',
    'button[aria-label*="go to next" i]',
    'button[aria-label*="next post" i]',
    '[data-e2e="arrow-right"]',
  ],
  photoCarouselAncestors: [
    '[data-e2e*="carousel" i]',
    '[data-e2e*="photo-mode" i]',
    '[class*="swiper" i]',
    '[class*="carousel" i]',
    '[class*="PhotoMode" i]',
  ],
  videoAuthor: [
    '[data-e2e="browse-username"]',
    '[data-e2e="video-author-uniqueid"]',
    '[data-e2e="browse-user-avatar"] + a',
  ],
  browseUserAvatar: ['[data-e2e="browse-user-avatar"]'],
  activeVideoLink: [
    '[data-e2e="browse-video"] a[href*="/video/"]',
    '[data-e2e="browse-video"] a[href*="/photo/"]',
  ],
  captchaOverlay: [
    '#captcha-verify-image',
    '#captcha_container',
    '.captcha_verify_container',
    '.secsdk-captcha-drag-wrapper',
    '[id*="captcha" i][role="dialog"]',
    'iframe[src*="captcha" i]',
    'iframe[src*="verify" i]',
  ],
  toastAlert: ['[role="alert"]', '[role="status"]', '[data-e2e="toast"]', '.tiktok-toast'],
} as const;
