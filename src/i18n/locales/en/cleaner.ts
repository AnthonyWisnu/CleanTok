import type { CleanerMessages } from '../../types';

export const enCleaner: CleanerMessages = {
  setup: {
    heading: 'Before you start',
    stepOpenTikTok: 'Open tiktok.com in this tab',
    stepLogin: 'Sign in to your TikTok account',
    stepTargetByMode: {
      liked_videos: 'Open Profile, then the Liked tab',
      favorites: 'Open Profile, then the Favorites tab',
      reposts: 'Open Profile, then the Reposts tab',
    },
    stepCollectionTarget: 'Open the selected Collection page',
    doneLabel: 'Ready',
    pendingLabel: 'Needed',
    openTikTokBtn: 'Open tiktok.com',
    goToTargetBtn: {
      liked_videos: 'Go to Liked tab',
      favorites: 'Go to Favorites tab',
      reposts: 'Go to Reposts tab',
    },
    goToCollectionBtn: 'Open selected collection',
    recheckBtn: 'Recheck tab',
    keepTabOpenHint:
      'Keep the TikTok window visible while running so browser timers do not throttle.',
  },
  status: {
    loading: 'Connecting to active tab...',
    connectionErrorTitle: 'Not connected to the TikTok tab yet',
    connectionErrorAction: 'Reload the tiktok.com tab, then click Recheck tab.',
    batchCooldownLabel: 'Batch cooldown',
    repostAlreadyCleanNote: 'Your Reposts tab is currently empty on this account.',
    labels: {
      IDLE: 'Ready to run',
      CHECKING: 'Checking page',
      RUNNING: 'Cleaning in progress',
      BREAKING: 'Taking a short break',
      PAUSED_USER: 'Paused',
      PAUSED_CAPTCHA: 'Captcha detected',
      STOPPED_SESSION_LIMIT: 'Session limit reached',
      STOPPED_RATE_LIMITED: 'Stopped for safety',
      COMPLETED: 'Completed',
      ERROR: 'Needs attention',
    },
    descriptions: {
      IDLE: 'Pick a feature and safety pace below, then click Start cleaning.',
      CHECKING: 'Verifying active tab, login session, and item list...',
      RUNNING: 'Processing items one by one with randomized human delays.',
      BREAKING: 'Resting briefly to keep account activity natural.',
      BATCH_COOLDOWN:
        'Resting between batches so your account stays safe before continuing to the next batch.',
      PAUSED_USER: 'Session paused. Click Resume whenever ready.',
      PAUSED_CAPTCHA:
        'Solve the verification puzzle manually on the TikTok page, then click Resume.',
      STOPPED_SESSION_LIMIT:
        'This session safety cap is complete. Give your account a short rest before running again.',
      STOPPED_RATE_LIMITED:
        'TikTok limited rapid actions. Stopped automatically to protect your account; try again in 1 to 24 hours.',
      COMPLETED: 'All posts in the currently loaded list have been processed.',
      ERROR: 'Could not continue automatically. Check the message below.',
    },
  },
  errors: {
    NOT_ON_TIKTOK: 'Active tab is not tiktok.com. Open tiktok.com first.',
    NOT_LOGGED_IN: 'Not signed in on TikTok. Sign in on the TikTok tab first.',
    NOT_ON_TARGET_TAB: 'Open your Profile and the selected tab on TikTok first.',
    COLLECTION_NOT_FOUND:
      'Collection page is not open yet. Pick a collection and click Open collection first.',
    NO_ITEMS_FOUND: 'No posts found in this list.',
    SELECTOR_NOT_FOUND: 'Could not find the TikTok action button. Reload tiktok.com and try again.',
    TAB_DISCONNECTED: 'Lost connection to the TikTok tab. Reload the page and retry.',
    UNEXPECTED_ERROR: 'An unexpected error occurred. Reload the TikTok tab and retry.',
  },
  controls: {
    start: 'Start cleaning',
    pause: 'Pause',
    resume: 'Resume',
    stop: 'Stop',
    reset: 'Start over',
  },
  metrics: {
    heading: 'Progress',
    sessionRemoved: 'Removed this session',
    sessionCapSuffix: 'of {cap}',
    batchCapSuffix: 'of {cap} (Batch {batch}/{maxBatches})',
    noCapSuffix: 'no cap',
    etaLabel: 'Estimated time left',
    etaCalculating: 'Measuring live pace...',
    todayRemoved: 'Today',
    lifetimeRemoved: 'Total for mode',
    skipped: 'Skipped',
    failed: 'Failed',
  },
};
