import {
  DEFAULT_FAVORITES_SCOPE,
  getCanonicalPostKey,
  type ActionButtonState,
  type CleanerTargetType,
  type CollectionInfo,
  type FavoritesScope,
  type PageContextStatus,
} from '../core';
import {
  abortableSleep,
  detectCaptcha,
  detectRateLimitToast,
  detectVideoModalOpen,
  extractCurrentVideoMetadata,
  inspectPageContext,
  safeClick,
  waitForCondition,
  type NetworkObserver,
  type SleepFn,
} from '../dom';
import { executeModalItemAction } from './item-action-executor';
import {
  advanceModalToNextPost,
  closeModalAndBounceTab,
  navigateToProfileTab,
  openFirstCardInModal,
  type ModalNavContext,
} from './modal-navigator';
import type {
  AdvanceResult,
  CleanerStrategy,
  EnvironmentCheckResult,
  ItemProcessResult,
  PrepareResult,
  RefreshResult,
  StrategyOptions,
} from './types';

/**
 * Shared modal-cleaning base class for TikTok Web strategies (Likes, Favorites, Reposts).
 * Delegates navigation to `modal-navigator.ts` and item safety verification to `item-action-executor.ts`.
 */
export abstract class BaseModalStrategy implements CleanerStrategy {
  abstract readonly target: CleanerTargetType;

  protected readonly doc: Document;
  protected readonly getUrl: () => string;
  protected readonly navigateToUrl: (url: string) => void;
  protected readonly getSignal: () => AbortSignal | undefined;
  protected readonly getWhitelist: () => readonly string[];
  protected readonly getFavoritesScope: () => FavoritesScope;
  protected readonly getCachedCollections: () => readonly CollectionInfo[];
  protected readonly networkObserver?: NetworkObserver;
  protected readonly sleep: SleepFn;
  protected readonly verifyWaitMs: number;
  protected readonly settleWaitMs: number;
  protected readonly navigationWaitMs: number;
  protected readonly networkVerifyTimeoutMs: number;

  constructor(options: StrategyOptions = {}) {
    this.doc = options.doc ?? document;
    this.getUrl = options.getUrl ?? (() => this.doc.location?.href ?? '');
    this.navigateToUrl =
      options.navigateToUrl ??
      ((url: string) => {
        this.doc.defaultView?.location.assign(url);
      });
    this.getSignal = options.getSignal ?? (() => undefined);
    this.getWhitelist = options.getWhitelist ?? (() => []);
    this.getFavoritesScope = options.getFavoritesScope ?? (() => DEFAULT_FAVORITES_SCOPE);
    this.getCachedCollections = options.getCachedCollections ?? (() => []);
    this.networkObserver = options.networkObserver;
    this.sleep = options.sleep ?? abortableSleep;
    this.verifyWaitMs = options.verifyWaitMs ?? 1200;
    this.settleWaitMs = options.settleWaitMs ?? 900;
    this.navigationWaitMs = options.navigationWaitMs ?? 6000;
    this.networkVerifyTimeoutMs = options.networkVerifyTimeoutMs ?? 1500;
  }

  protected abstract findTargetTab(): HTMLElement | null;
  protected abstract isOnTargetTab(): boolean;
  protected abstract findGridCards(): HTMLElement[];
  protected abstract isExplicitEmptyState(): boolean;
  protected abstract isTabEmpty(): boolean;
  protected abstract findActionButton(): HTMLElement | null;
  protected abstract inspectActionState(button: HTMLElement | null): ActionButtonState;

  protected getNavContext(): ModalNavContext {
    return {
      doc: this.doc,
      getUrl: this.getUrl,
      signal: this.getSignal(),
      sleep: this.sleep,
      navigationWaitMs: this.navigationWaitMs,
    };
  }

  inspectPageContext(): PageContextStatus {
    return inspectPageContext(
      this.target,
      this.getFavoritesScope(),
      this.doc,
      this.getUrl(),
      this.getCachedCollections(),
    );
  }

  getCurrentPostKey(): string {
    const meta = extractCurrentVideoMetadata(this.doc, this.getUrl());
    return getCanonicalPostKey(meta.url, meta.author);
  }

  async checkEnvironment(): Promise<EnvironmentCheckResult> {
    const pageStatus = this.inspectPageContext();

    if (!pageStatus.isTikTokTab) {
      return {
        ok: false,
        reason: 'error',
        errorCode: 'NOT_ON_TIKTOK',
        errorMessage: 'Active tab is not tiktok.com.',
        pageStatus,
      };
    }

    if (detectCaptcha(this.doc)) {
      return { ok: false, reason: 'captcha', pageStatus };
    }

    if (detectRateLimitToast(this.doc)) {
      return { ok: false, reason: 'rate_limited', pageStatus };
    }

    if (!pageStatus.isLoggedIn) {
      return {
        ok: false,
        reason: 'error',
        errorCode: 'NOT_LOGGED_IN',
        errorMessage: 'Please sign in to your TikTok account first.',
        pageStatus,
      };
    }

    const canAutoSwitch = this.findTargetTab() !== null;
    if (!pageStatus.isOnTargetTab && !pageStatus.isVideoModalOpen && !canAutoSwitch) {
      return {
        ok: false,
        reason: 'error',
        errorCode: 'NOT_ON_TARGET_TAB',
        errorMessage: 'Open your TikTok Profile and the selected tab first.',
        pageStatus,
      };
    }

    return { ok: true, pageStatus };
  }

  async prepare(): Promise<PrepareResult> {
    const ctx = this.getNavContext();

    if (detectCaptcha(this.doc)) {
      return { ok: false, reason: 'captcha' };
    }

    if (detectVideoModalOpen(this.doc, this.getUrl()) && this.findActionButton()) {
      return { ok: true };
    }

    if (!this.isOnTargetTab()) {
      const tab = this.findTargetTab();
      if (!tab || !safeClick(tab)) {
        return {
          ok: false,
          reason: 'error',
          errorCode: 'NOT_ON_TARGET_TAB',
          message: 'Could not locate the target tab on the current page.',
        };
      }
    }

    await this.waitForGridOrEmpty(ctx);

    if (detectCaptcha(this.doc)) {
      return { ok: false, reason: 'captcha' };
    }
    if (this.isTabEmpty() || this.findGridCards().length === 0) {
      return { ok: false, reason: 'empty' };
    }

    return openFirstCardInModal(
      ctx,
      () => this.findGridCards(),
      () => this.findActionButton(),
    );
  }

  async processCurrentItem(): Promise<ItemProcessResult> {
    return executeModalItemAction({
      target: this.target,
      doc: this.doc,
      getUrl: this.getUrl,
      signal: this.getSignal(),
      whitelist: this.getWhitelist(),
      findActionButton: () => this.findActionButton(),
      inspectActionState: (btn) => this.inspectActionState(btn),
      networkObserver: this.networkObserver,
      sleep: this.sleep,
      verifyWaitMs: this.verifyWaitMs,
      settleWaitMs: this.settleWaitMs,
      networkVerifyTimeoutMs: this.networkVerifyTimeoutMs,
    });
  }

  async advanceToNext(): Promise<AdvanceResult> {
    return advanceModalToNextPost(this.getNavContext());
  }

  async refreshList(): Promise<RefreshResult> {
    const ctx = this.getNavContext();
    if (detectCaptcha(this.doc)) {
      return { status: 'captcha' };
    }

    const ok = await closeModalAndBounceTab(ctx, () => this.findTargetTab());
    if (!ok) {
      return { status: 'empty' };
    }

    await this.waitForGridOrEmpty(ctx);

    if (detectCaptcha(this.doc)) {
      return { status: 'captcha' };
    }
    if (this.isTabEmpty() || this.findGridCards().length === 0) {
      return { status: 'empty' };
    }

    const reopened = await openFirstCardInModal(
      ctx,
      () => this.findGridCards(),
      () => this.findActionButton(),
    );
    if (!reopened.ok) {
      if (reopened.reason === 'captcha') {
        return { status: 'captcha' };
      }
      if (reopened.reason === 'empty') {
        return { status: 'empty' };
      }
      return {
        status: 'error',
        errorCode: reopened.errorCode ?? 'SELECTOR_NOT_FOUND',
        message: reopened.message,
      };
    }

    return { status: 'has_more_items' };
  }

  async navigateToTarget(): Promise<boolean> {
    return navigateToProfileTab(
      this.getNavContext(),
      () => this.findTargetTab(),
      () => this.isOnTargetTab(),
    );
  }

  protected async waitForGridOrEmpty(ctx: ModalNavContext): Promise<void> {
    if (this.findGridCards().length > 0 || this.isExplicitEmptyState()) {
      return;
    }
    await waitForCondition(
      () =>
        detectCaptcha(this.doc) || this.isExplicitEmptyState() || this.findGridCards().length > 0,
      { timeoutMs: ctx.navigationWaitMs, signal: ctx.signal, sleep: ctx.sleep },
    );
  }
}
