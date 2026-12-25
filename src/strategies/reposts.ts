import type { ActionButtonState } from '../core';
import {
  detectExplicitRepostEmptyState,
  detectOnRepostTab,
  detectRepostTabEmpty,
  detectRepostTabHidden,
  findRepostButton,
  findRepostItemCards,
  findRepostTabElement,
  inspectRepostButtonState,
} from '../dom';
import { BaseModalStrategy } from './base-modal-strategy';
import type { EnvironmentCheckResult, PrepareResult } from './types';

/**
 * Strategy plugin for TikTok Web Reposts (Postingan ulang).
 * Handles TikTok's hidden `[data-e2e="repost-tab"]` (`display: none`) cleanly as an
 * already-empty state rather than reporting a broken selector.
 */
export class RepostsStrategy extends BaseModalStrategy {
  readonly target = 'reposts' as const;

  protected findTargetTab(): HTMLElement | null {
    return findRepostTabElement(this.doc);
  }

  protected isOnTargetTab(): boolean {
    return detectOnRepostTab(this.doc);
  }

  protected findGridCards(): HTMLElement[] {
    return findRepostItemCards(this.doc);
  }

  protected isExplicitEmptyState(): boolean {
    return detectExplicitRepostEmptyState(this.doc) || detectRepostTabHidden(this.doc);
  }

  protected isTabEmpty(): boolean {
    return detectRepostTabEmpty(this.doc);
  }

  protected findActionButton(): HTMLElement | null {
    return findRepostButton(this.doc);
  }

  protected inspectActionState(button: HTMLElement | null): ActionButtonState {
    return inspectRepostButtonState(button, this.doc);
  }

  override async checkEnvironment(): Promise<EnvironmentCheckResult> {
    if (detectRepostTabHidden(this.doc)) {
      const pageStatus = this.inspectPageContext();
      if (pageStatus.isTikTokTab && pageStatus.isLoggedIn) {
        return { ok: true, pageStatus };
      }
    }
    return super.checkEnvironment();
  }

  override async prepare(): Promise<PrepareResult> {
    if (detectRepostTabHidden(this.doc)) {
      return { ok: false, reason: 'empty' };
    }
    return super.prepare();
  }
}
