import type { ActionButtonState } from '../core';
import {
  detectCaptcha,
  detectExplicitLikedEmptyState,
  detectLikedTabEmpty,
  detectOnLikedTab,
  findLikeButton,
  findLikedItemCards,
  findLikedTabElement,
  findVideosTabElement,
  inspectLikeButtonState,
  safeClick,
} from '../dom';
import { BaseModalStrategy } from './base-modal-strategy';
import type { ModalNavContext } from './modal-navigator';

/**
 * Strategy plugin for TikTok Web Liked Videos (Disukai).
 * Inherits the proven 2,190/2,190 verification flow plus 1x soft tab-bounce when TikTok
 * renders a blank Liked tab without an explicit empty-state marker.
 */
export class LikedVideosStrategy extends BaseModalStrategy {
  readonly target = 'liked_videos' as const;

  protected findTargetTab(): HTMLElement | null {
    return findLikedTabElement(this.doc);
  }

  protected isOnTargetTab(): boolean {
    return detectOnLikedTab(this.doc);
  }

  protected findGridCards(): HTMLElement[] {
    return findLikedItemCards(this.doc);
  }

  protected isExplicitEmptyState(): boolean {
    return detectExplicitLikedEmptyState(this.doc);
  }

  protected isTabEmpty(): boolean {
    return detectLikedTabEmpty(this.doc);
  }

  protected findActionButton(): HTMLElement | null {
    return findLikeButton(this.doc);
  }

  protected inspectActionState(button: HTMLElement | null): ActionButtonState {
    return inspectLikeButtonState(button);
  }

  protected override async waitForGridOrEmpty(ctx: ModalNavContext): Promise<void> {
    await super.waitForGridOrEmpty(ctx);

    // Handle TikTok Web's occasional blank black Liked grid with 1x gentle Videos -> Liked bounce.
    if (
      this.findGridCards().length === 0 &&
      !this.isExplicitEmptyState() &&
      !detectCaptcha(this.doc) &&
      !ctx.signal?.aborted
    ) {
      const videosTab = findVideosTabElement(this.doc);
      const likedTab = findLikedTabElement(this.doc);
      if (videosTab && likedTab) {
        safeClick(videosTab);
        const waited = await ctx.sleep(450, ctx.signal);
        if (waited && !ctx.signal?.aborted) {
          safeClick(likedTab);
          await super.waitForGridOrEmpty(ctx);
        }
      }
    }
  }
}
