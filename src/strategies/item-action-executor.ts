import {
  extractPostId,
  isCreatorWhitelisted,
  type ActionButtonState,
  type CleanerTargetType,
} from '../core';
import {
  classifyNetworkVerdict,
  detectCaptcha,
  detectRateLimitToast,
  extractCurrentVideoMetadata,
  safeClick,
  waitForActionDeactivation,
  type NetworkObserver,
  type SleepFn,
} from '../dom';
import type { ItemProcessResult } from './types';

export interface ItemActionExecutionContext {
  target: CleanerTargetType;
  doc: Document;
  getUrl: () => string;
  signal?: AbortSignal;
  whitelist: readonly string[];
  findActionButton: () => HTMLElement | null;
  inspectActionState: (button: HTMLElement | null) => ActionButtonState;
  networkObserver?: NetworkObserver;
  sleep: SleepFn;
  verifyWaitMs: number;
  settleWaitMs: number;
  networkVerifyTimeoutMs: number;
}

/**
 * Executes the strict 6-step safety pipeline for a single TikTok modal post:
 *   1. Captcha & rate-limit pre-check
 *   2. Creator Whitelist guard (BEFORE any click)
 *   3. Strict pre-click active-state check (never blind-toggles)
 *   4. Genuine DOM click + parallel passive network verdict observation
 *   5. Post-click DOM settle verification (anti-snap-back)
 *   6. Server verdict precedence over optimistic UI
 */
export async function executeModalItemAction(
  ctx: ItemActionExecutionContext,
): Promise<ItemProcessResult> {
  const meta = extractCurrentVideoMetadata(ctx.doc, ctx.getUrl());
  const expectedItemId = extractPostId(meta.url);

  if (detectCaptcha(ctx.doc)) {
    return {
      status: 'failed_error',
      ...meta,
      captchaDetected: true,
      note: 'Captcha challenge detected before action.',
    };
  }

  if (detectRateLimitToast(ctx.doc)) {
    return {
      status: 'failed_snapback',
      ...meta,
      rateLimitToastDetected: true,
      note: 'Rate-limit warning detected on page.',
    };
  }

  if (isCreatorWhitelisted(meta.author, ctx.whitelist)) {
    return {
      status: 'skipped_whitelisted',
      ...meta,
      note: 'Skipped because creator is in your whitelist.',
    };
  }

  const actionButton = ctx.findActionButton();
  if (!actionButton) {
    return {
      status: 'skipped_missing',
      ...meta,
      note: 'Action button not found for current post.',
    };
  }

  const initialState = ctx.inspectActionState(actionButton);
  if (initialState === 'INACTIVE') {
    return {
      status: 'skipped_already_clean',
      ...meta,
      note: 'Post is already inactive; skipped safely.',
    };
  }
  if (initialState === 'UNKNOWN') {
    return {
      status: 'skipped_unknown_state',
      ...meta,
      note: 'Action state could not be confirmed; skipped safely.',
    };
  }

  const clickStartedAt = Date.now();
  const verdictPromise = ctx.networkObserver
    ? ctx.networkObserver.waitForNextVerdict({
        target: ctx.target,
        expectedItemId,
        sinceTimestamp: clickStartedAt - 50,
        timeoutMs: ctx.networkVerifyTimeoutMs,
        signal: ctx.signal,
      })
    : Promise.resolve(null);

  if (!safeClick(actionButton)) {
    return {
      status: 'failed_error',
      ...meta,
      note: 'Action button could not be clicked.',
    };
  }

  const [domOutcome, verdict] = await Promise.all([
    waitForActionDeactivation(() => ctx.inspectActionState(ctx.findActionButton()), {
      verifyWaitMs: ctx.verifyWaitMs,
      settleWaitMs: ctx.settleWaitMs,
      signal: ctx.signal,
      sleep: ctx.sleep,
    }),
    verdictPromise,
  ]);

  if (detectCaptcha(ctx.doc)) {
    return {
      status: 'failed_error',
      ...meta,
      captchaDetected: true,
      note: 'Captcha appeared after click.',
    };
  }

  if (verdict) {
    const outcome = classifyNetworkVerdict(verdict);
    if (outcome === 'captcha') {
      return {
        status: 'failed_error',
        ...meta,
        captchaDetected: true,
        note: 'TikTok returned verification checkpoint (2483).',
      };
    }
    if (outcome === 'rate_limited') {
      return {
        status: 'failed_snapback',
        ...meta,
        rateLimitToastDetected: true,
        note: `TikTok rate-limited the request (HTTP ${verdict.httpStatus}).`,
      };
    }
    if (outcome === 'rejected') {
      return {
        status: 'failed_snapback',
        ...meta,
        note: `TikTok server rejected action (http=${verdict.httpStatus}, status_code=${String(verdict.statusCode)}).`,
      };
    }
  }

  if (detectRateLimitToast(ctx.doc)) {
    return {
      status: 'failed_snapback',
      ...meta,
      rateLimitToastDetected: true,
      note: 'TikTok rate-limit toast detected after click.',
    };
  }

  if (domOutcome === 'deactivated') {
    return { status: 'removed', ...meta };
  }
  if (domOutcome === 'snapback') {
    return {
      status: 'failed_snapback',
      ...meta,
      note: 'Action button reverted to active state (possible soft rate-limit).',
    };
  }

  return {
    status: 'failed_error',
    ...meta,
    note:
      domOutcome === 'aborted'
        ? 'Verification interrupted by pause/stop.'
        : 'Unable to verify post-click state.',
  };
}
