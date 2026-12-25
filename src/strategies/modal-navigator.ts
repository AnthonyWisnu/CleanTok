import { extractPostId } from '../core';
import {
  detectCaptcha,
  extractCurrentVideoMetadata,
  findCardClickTarget,
  findNextVideoButton,
  findProfileNavElement,
  findVideoModalCloseButton,
  findVideosTabElement,
  pressKey,
  safeClick,
  waitForCondition,
  type SleepFn,
} from '../dom';
import type { AdvanceResult, PrepareResult } from './types';

export interface ModalNavContext {
  doc: Document;
  getUrl: () => string;
  signal?: AbortSignal;
  sleep: SleepFn;
  navigationWaitMs: number;
}

export async function openFirstCardInModal(
  ctx: ModalNavContext,
  findCards: () => HTMLElement[],
  findActionButton: () => HTMLElement | null,
): Promise<PrepareResult> {
  const firstCard = findCards()[0];
  if (!firstCard) {
    return { ok: false, reason: 'empty' };
  }

  const clickable = findCardClickTarget(firstCard);
  if (!safeClick(clickable)) {
    return {
      ok: false,
      reason: 'error',
      errorCode: 'SELECTOR_NOT_FOUND',
      message: 'Could not open the first video card.',
    };
  }

  const ready = await waitForCondition(
    () => {
      if (detectCaptcha(ctx.doc)) {
        return 'captcha' as const;
      }
      return findActionButton() ? ('ready' as const) : null;
    },
    { timeoutMs: ctx.navigationWaitMs, signal: ctx.signal, sleep: ctx.sleep },
  );

  if (ready === 'captcha' || detectCaptcha(ctx.doc)) {
    return { ok: false, reason: 'captcha' };
  }
  if (ready !== 'ready') {
    return {
      ok: false,
      reason: 'error',
      errorCode: 'SELECTOR_NOT_FOUND',
      message: 'Timed out waiting for the video modal action button.',
    };
  }
  return { ok: true };
}

/**
 * Advances to the next post strictly verifying that the canonical Post ID actually changed.
 * Protects against photo-carousel slide arrows and non-advancing clicks.
 */
export async function advanceModalToNextPost(ctx: ModalNavContext): Promise<AdvanceResult> {
  if (detectCaptcha(ctx.doc)) {
    return { status: 'captcha' };
  }

  const previousMeta = extractCurrentVideoMetadata(ctx.doc, ctx.getUrl());
  const previousPostId = extractPostId(previousMeta.url);

  const hasAdvanced = (): 'captcha' | 'advanced' | null => {
    if (detectCaptcha(ctx.doc)) {
      return 'captcha';
    }
    const currentMeta = extractCurrentVideoMetadata(ctx.doc, ctx.getUrl());
    const currentPostId = extractPostId(currentMeta.url);

    if (previousPostId) {
      return currentPostId && currentPostId !== previousPostId ? 'advanced' : null;
    }

    const urlChanged = currentMeta.url !== previousMeta.url;
    const authorChanged = Boolean(currentMeta.author) && currentMeta.author !== previousMeta.author;
    return urlChanged || authorChanged ? 'advanced' : null;
  };

  const nextButton = findNextVideoButton(ctx.doc);
  if (nextButton && safeClick(nextButton)) {
    const buttonResult = await waitForCondition(hasAdvanced, {
      timeoutMs: Math.min(1500, ctx.navigationWaitMs),
      signal: ctx.signal,
      sleep: ctx.sleep,
    });
    if (buttonResult === 'captcha' || detectCaptcha(ctx.doc)) {
      return { status: 'captcha' };
    }
    if (buttonResult === 'advanced') {
      return { status: 'advanced' };
    }
  }

  pressKey(ctx.doc, 'ArrowDown');
  const keyResult = await waitForCondition(hasAdvanced, {
    timeoutMs: Math.min(1500, ctx.navigationWaitMs),
    signal: ctx.signal,
    sleep: ctx.sleep,
  });

  if (keyResult === 'captcha' || detectCaptcha(ctx.doc)) {
    return { status: 'captcha' };
  }
  return keyResult === 'advanced' ? { status: 'advanced' } : { status: 'end_of_list' };
}

export async function closeModalAndBounceTab(
  ctx: ModalNavContext,
  findTargetTab: () => HTMLElement | null,
): Promise<boolean> {
  const closeBtn = findVideoModalCloseButton(ctx.doc);
  if (closeBtn) {
    safeClick(closeBtn);
  } else {
    pressKey(ctx.doc, 'Escape');
  }

  const closed = await ctx.sleep(350, ctx.signal);
  if (!closed || ctx.signal?.aborted) {
    return false;
  }

  const videosTab = findVideosTabElement(ctx.doc);
  const targetTab = findTargetTab();
  if (videosTab && targetTab) {
    safeClick(videosTab);
    const bounced = await ctx.sleep(450, ctx.signal);
    if (!bounced || ctx.signal?.aborted) {
      return false;
    }
    safeClick(targetTab);
  } else if (targetTab) {
    safeClick(targetTab);
  }

  return true;
}

export async function navigateToProfileTab(
  ctx: ModalNavContext,
  findTargetTab: () => HTMLElement | null,
  isOnTargetTab: () => boolean,
): Promise<boolean> {
  let tab = findTargetTab();
  if (!tab) {
    const profileLink = findProfileNavElement(ctx.doc);
    if (!profileLink || !safeClick(profileLink)) {
      return false;
    }
    tab = await waitForCondition(findTargetTab, {
      timeoutMs: ctx.navigationWaitMs,
      signal: ctx.signal,
      sleep: ctx.sleep,
    });
    if (!tab) {
      return false;
    }
  }

  if (!safeClick(tab)) {
    return false;
  }

  await waitForCondition(() => (isOnTargetTab() ? true : null), {
    timeoutMs: Math.min(1200, ctx.navigationWaitMs),
    intervalMs: 80,
    signal: ctx.signal,
    sleep: ctx.sleep,
  });
  return true;
}
