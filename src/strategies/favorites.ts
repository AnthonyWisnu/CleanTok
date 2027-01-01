import type { ActionButtonState } from '../core';
import {
  detectCaptcha,
  detectCollectionPageEmpty,
  detectExplicitFavoritesEmptyState,
  detectFavoritesTabEmpty,
  detectOnCollectionPage,
  detectOnFavoritesTab,
  findCollectionVideoCards,
  findFavoriteButton,
  findFavoriteItemCards,
  findFavoritesPostsSubTab,
  findFavoritesTabElement,
  inspectFavoriteButtonState,
  isFavoritesPostsSubTabActive,
  safeClick,
  waitForCondition,
} from '../dom';
import { BaseModalStrategy } from './base-modal-strategy';
import { openFirstCardInModal } from './modal-navigator';
import type { EnvironmentCheckResult, PrepareResult, RefreshResult } from './types';

/**
 * Strategy plugin for TikTok Web Favorites (Favorit).
 * Supports both scopes:
 *   - `all_posts`: Cleans all saved posts under Favorites -> Postingan
 *   - `collection`: Cleans posts strictly inside a chosen or currently open `/collection/...` page
 */
export class FavoritesStrategy extends BaseModalStrategy {
  readonly target = 'favorites' as const;

  private isCollectionScope(): boolean {
    return this.getFavoritesScope().mode === 'collection';
  }

  private resolveTargetCollectionUrl(): string | null {
    const scope = this.getFavoritesScope();
    if (scope.mode !== 'collection') {
      return null;
    }
    if (scope.collectionUrl) {
      return scope.collectionUrl;
    }
    if (scope.collectionId) {
      const found = this.getCachedCollections().find((c) => c.id === scope.collectionId);
      if (found) {
        return found.url;
      }
    }
    return this.getCachedCollections()[0]?.url ?? null;
  }

  protected findTargetTab(): HTMLElement | null {
    return findFavoritesTabElement(this.doc);
  }

  protected isOnTargetTab(): boolean {
    if (this.isCollectionScope()) {
      return detectOnCollectionPage(this.doc, this.getUrl());
    }
    return detectOnFavoritesTab(this.doc);
  }

  protected findGridCards(): HTMLElement[] {
    if (this.isCollectionScope()) {
      return findCollectionVideoCards(this.doc);
    }
    return findFavoriteItemCards(this.doc);
  }

  protected isExplicitEmptyState(): boolean {
    return detectExplicitFavoritesEmptyState(this.doc);
  }

  protected isTabEmpty(): boolean {
    if (this.isCollectionScope()) {
      return detectCollectionPageEmpty(this.doc);
    }
    return detectFavoritesTabEmpty(this.doc);
  }

  protected findActionButton(): HTMLElement | null {
    return findFavoriteButton(this.doc);
  }

  protected inspectActionState(button: HTMLElement | null): ActionButtonState {
    return inspectFavoriteButtonState(button);
  }

  override async checkEnvironment(): Promise<EnvironmentCheckResult> {
    if (this.isCollectionScope()) {
      const pageStatus = this.inspectPageContext();
      if (!pageStatus.isTikTokTab || !pageStatus.isLoggedIn || detectCaptcha(this.doc)) {
        return super.checkEnvironment();
      }
      if (!detectOnCollectionPage(this.doc, this.getUrl()) && !pageStatus.isVideoModalOpen) {
        return {
          ok: false,
          reason: 'error',
          errorCode: 'COLLECTION_NOT_FOUND',
          errorMessage: 'Open the target Collection page first before starting.',
          pageStatus,
        };
      }
      return { ok: true, pageStatus };
    }

    return super.checkEnvironment();
  }

  override async prepare(): Promise<PrepareResult> {
    const ctx = this.getNavContext();

    if (!this.isCollectionScope() && detectOnFavoritesTab(this.doc)) {
      const postsSubTab = findFavoritesPostsSubTab(this.doc);
      if (postsSubTab && !isFavoritesPostsSubTabActive(this.doc)) {
        safeClick(postsSubTab);
        await waitForCondition(() => (isFavoritesPostsSubTabActive(this.doc) ? true : null), {
          timeoutMs: Math.min(2000, this.navigationWaitMs),
          signal: ctx.signal,
          sleep: ctx.sleep,
        });
      }
    }

    return super.prepare();
  }

  override async refreshList(): Promise<RefreshResult> {
    if (!this.isCollectionScope()) {
      return super.refreshList();
    }

    // On a `/collection/...` page there are no profile tabs to bounce; close modal and re-check cards.
    const ctx = this.getNavContext();
    if (detectCaptcha(this.doc)) {
      return { status: 'captcha' };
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

  override async navigateToTarget(): Promise<boolean> {
    if (this.isCollectionScope()) {
      const targetUrl = this.resolveTargetCollectionUrl();
      if (targetUrl) {
        this.navigateToUrl(targetUrl);
        return true;
      }
    }
    return super.navigateToTarget();
  }
}
