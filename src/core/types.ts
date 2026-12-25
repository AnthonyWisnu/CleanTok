/**
 * Core domain types for CleanTok.
 *
 * Pure TypeScript only: must never import browser, chrome, window, or document APIs.
 */

export type LanguageCode = 'id' | 'en';

export type CleanerTargetType = 'liked_videos' | 'favorites' | 'reposts';

export type FavoritesScope =
  | { mode: 'all_posts' }
  | {
      mode: 'collection';
      collectionId?: string;
      collectionName?: string;
      collectionUrl?: string;
    };

export interface CollectionInfo {
  id: string;
  name: string;
  url: string;
  itemCount?: number;
}

export type CleanerState =
  | 'IDLE'
  | 'CHECKING'
  | 'RUNNING'
  | 'BREAKING'
  | 'PAUSED_USER'
  | 'PAUSED_CAPTCHA'
  | 'STOPPED_SESSION_LIMIT'
  | 'STOPPED_RATE_LIMITED'
  | 'COMPLETED'
  | 'ERROR';

export type SafetyPresetId = 'ultra_safe' | 'balanced' | 'custom';

export interface SafetyConfig {
  preset: SafetyPresetId;
  minDelayMs: number;
  maxDelayMs: number;
  microBreakEnabled: boolean;
  microBreakEveryMin: number;
  microBreakEveryMax: number;
  microBreakDurationMinMs: number;
  microBreakDurationMaxMs: number;
  /** Maximum successfully removed items per batch, or null for unlimited. */
  sessionCap: number | null;
  /** Consecutive snap-backs/failures before circuit breaker stops the session. */
  maxConsecutiveFailures: number;
  /** Maximum automatic tab refreshes per batch when recovering from pagination cutoffs. */
  maxPaginationRefreshes: number;
  /** Auto-mute the TikTok tab and auto-pause videos while cleaning. */
  quietMode: boolean;
  /** Opt-in: wait a longer cooldown between batches instead of stopping after 1 batch. */
  batchCooldownEnabled: boolean;
  /** Minimum randomized cooldown between batches in milliseconds (default 10 minutes). */
  batchCooldownMinMs: number;
  /** Maximum randomized cooldown between batches in milliseconds (default 15 minutes). */
  batchCooldownMaxMs: number;
  /** Maximum consecutive batches allowed in one unattended run (default 4). */
  maxBatches: number;
  /** Normalized lowercase creator handles (without leading @) excluded from removal. */
  whitelist: string[];
}

export type ActionButtonState = 'ACTIVE' | 'INACTIVE' | 'UNKNOWN';

export type HeartState = 'LIKED' | 'UNLIKED' | 'UNKNOWN';

export type ItemActionStatus =
  | 'removed'
  | 'skipped_whitelisted'
  | 'skipped_already_clean'
  | 'skipped_unknown_state'
  | 'skipped_missing'
  | 'failed_snapback'
  | 'failed_error';

export interface ActionLogEntry {
  id: string;
  timestamp: number;
  url: string;
  author?: string;
  target: CleanerTargetType;
  status: ItemActionStatus;
  note?: string;
}

export interface SessionStats {
  removed: number;
  skipped: number;
  failed: number;
  consecutiveFailures: number;
  paginationRefreshes: number;
  currentBatch: number;
  batchRemoved: number;
  startedAt: number | null;
  lastActionAt: number | null;
  averageItemMs: number | null;
  estimatedRemainingMs: number | null;
}

export type BreakKind = 'micro_break' | 'batch_cooldown';

export interface BreakInfo {
  kind?: BreakKind;
  completedBatch?: number;
  maxBatches?: number;
  startedAt: number;
  endsAt: number;
  totalMs: number;
  remainingMs: number;
}

export interface PageContextStatus {
  isTikTokTab: boolean;
  isLoggedIn: boolean;
  isOnTargetTab: boolean;
  isVideoModalOpen: boolean;
  url: string;
  availableCollections?: CollectionInfo[];
  activeCollection?: CollectionInfo | null;
  isRepostTabHidden?: boolean;
}

export type CleanerErrorCode =
  | 'NOT_ON_TIKTOK'
  | 'NOT_LOGGED_IN'
  | 'NOT_ON_TARGET_TAB'
  | 'COLLECTION_NOT_FOUND'
  | 'NO_ITEMS_FOUND'
  | 'SELECTOR_NOT_FOUND'
  | 'TAB_DISCONNECTED'
  | 'UNEXPECTED_ERROR';

export interface CleanerSnapshot {
  state: CleanerState;
  target: CleanerTargetType;
  favoritesScope: FavoritesScope;
  config: SafetyConfig;
  stats: SessionStats;
  breakInfo: BreakInfo | null;
  pageStatus: PageContextStatus;
  errorCode: CleanerErrorCode | null;
  errorMessage: string | null;
  recentLogs: ActionLogEntry[];
  updatedAt: number;
}

export type RuntimeCommand =
  | { type: 'GET_STATE' }
  | {
      type: 'START';
      target?: CleanerTargetType;
      favoritesScope?: FavoritesScope;
      config?: Partial<SafetyConfig>;
    }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'STOP' }
  | { type: 'RESET' }
  | { type: 'SET_TARGET'; target: CleanerTargetType }
  | { type: 'SET_FAVORITES_SCOPE'; scope: FavoritesScope }
  | { type: 'SCAN_COLLECTIONS' }
  | { type: 'UPDATE_CONFIG'; config: Partial<SafetyConfig> }
  | { type: 'CHECK_PAGE_CONTEXT' }
  | { type: 'NAVIGATE_TO_TARGET'; target: CleanerTargetType; favoritesScope?: FavoritesScope };

export type RuntimeEvent = {
  type: 'STATE_SNAPSHOT';
  snapshot: CleanerSnapshot;
};

export type RuntimeResponse<T = CleanerSnapshot> =
  { ok: true; data: T } | { ok: false; error: string };
