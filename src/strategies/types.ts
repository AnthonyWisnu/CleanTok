import type {
  CleanerErrorCode,
  CleanerTargetType,
  CollectionInfo,
  FavoritesScope,
  ItemActionStatus,
  PageContextStatus,
} from '../core';
import type { NetworkObserver, SleepFn } from '../dom';

export interface EnvironmentCheckResult {
  ok: boolean;
  reason?: 'captcha' | 'rate_limited' | 'error';
  errorCode?: CleanerErrorCode;
  errorMessage?: string;
  pageStatus: PageContextStatus;
}

export interface PrepareResult {
  ok: boolean;
  reason?: 'empty' | 'captcha' | 'error';
  errorCode?: CleanerErrorCode;
  message?: string;
}

export interface ItemProcessResult {
  status: ItemActionStatus;
  url: string;
  author?: string;
  note?: string;
  captchaDetected?: boolean;
  rateLimitToastDetected?: boolean;
}

export type AdvanceResult =
  | { status: 'advanced' }
  | { status: 'end_of_list' }
  | { status: 'captcha' }
  | { status: 'error'; errorCode: CleanerErrorCode; message?: string };

export type RefreshResult =
  | { status: 'has_more_items' }
  | { status: 'empty' }
  | { status: 'captcha' }
  | { status: 'error'; errorCode: CleanerErrorCode; message?: string };

export interface StrategyOptions {
  doc?: Document;
  getUrl?: () => string;
  navigateToUrl?: (url: string) => void;
  getSignal?: () => AbortSignal | undefined;
  getWhitelist?: () => readonly string[];
  getFavoritesScope?: () => FavoritesScope;
  getCachedCollections?: () => readonly CollectionInfo[];
  networkObserver?: NetworkObserver;
  sleep?: SleepFn;
  verifyWaitMs?: number;
  settleWaitMs?: number;
  navigationWaitMs?: number;
  networkVerifyTimeoutMs?: number;
}

export interface CleanerStrategy {
  readonly target: CleanerTargetType;
  inspectPageContext(): PageContextStatus;
  getCurrentPostKey?(): string;
  checkEnvironment(): Promise<EnvironmentCheckResult>;
  prepare(): Promise<PrepareResult>;
  processCurrentItem(): Promise<ItemProcessResult>;
  advanceToNext(): Promise<AdvanceResult>;
  refreshList(): Promise<RefreshResult>;
  navigateToTarget?(): Promise<boolean>;
}
