import type { ActionButtonState } from '../core/types';

export type SleepFn = (ms: number, signal?: AbortSignal) => Promise<boolean>;

export function abortableSleep(ms: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) {
    return Promise.resolve(false);
  }

  const duration = Math.max(0, ms);
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, duration);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Triggers a single genuine click on an interactive element without double-firing
 * React synthetic click listeners.
 */
export function safeClick(element: HTMLElement | null): boolean {
  if (!element || !element.isConnected) {
    return false;
  }
  if (
    (element instanceof HTMLButtonElement && element.disabled) ||
    element.getAttribute('aria-disabled') === 'true'
  ) {
    return false;
  }

  if (typeof element.focus === 'function') {
    try {
      element.focus({ preventScroll: true });
    } catch {
      // Ignore focus errors on non-focusable elements.
    }
  }

  element.click();
  return true;
}

export function pressKey(target: Document | HTMLElement, key: string): void {
  const doc = target instanceof Document ? target : target.ownerDocument;
  const active = doc?.activeElement;
  if (
    active instanceof HTMLElement &&
    (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)
  ) {
    // Blur editable fields (like TikTok's comment box) so ArrowDown reaches the post navigator.
    active.blur();
  }

  const event = new KeyboardEvent('keydown', {
    key,
    code: key,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
}

export interface WaitOptions {
  timeoutMs?: number;
  intervalMs?: number;
  signal?: AbortSignal;
  sleep?: SleepFn;
}

export async function waitForCondition<T>(
  predicate: () => T | null | undefined | false,
  options: WaitOptions = {},
): Promise<T | null> {
  const timeoutMs = options.timeoutMs ?? 4000;
  const intervalMs = options.intervalMs ?? 120;
  const sleep = options.sleep ?? abortableSleep;
  const deadline = Date.now() + timeoutMs;

  while (!options.signal?.aborted) {
    const value = predicate();
    if (value) {
      return value;
    }
    if (Date.now() >= deadline) {
      return null;
    }
    const remaining = Math.max(1, deadline - Date.now());
    const completed = await sleep(Math.min(intervalMs, remaining), options.signal);
    if (!completed) {
      return null;
    }
  }

  return null;
}

export type ActionTransitionOutcome = 'deactivated' | 'snapback' | 'unknown' | 'aborted';

export interface TransitionVerifyOptions {
  verifyWaitMs?: number;
  settleWaitMs?: number;
  pollIntervalMs?: number;
  signal?: AbortSignal;
  sleep?: SleepFn;
}

/**
 * Generalized post-click DOM verification across Likes, Favorites, and Reposts:
 * waits for the button to transition to INACTIVE, then waits a settle window to catch
 * soft rate-limit snap-backs reverting to ACTIVE.
 */
export async function waitForActionDeactivation(
  readState: () => ActionButtonState,
  options: TransitionVerifyOptions = {},
): Promise<ActionTransitionOutcome> {
  const verifyWaitMs = options.verifyWaitMs ?? 1200;
  const settleWaitMs = options.settleWaitMs ?? 900;
  const pollIntervalMs = options.pollIntervalMs ?? 100;
  const sleep = options.sleep ?? abortableSleep;

  const deactivated = await waitForCondition(() => (readState() === 'INACTIVE' ? true : null), {
    timeoutMs: verifyWaitMs,
    intervalMs: pollIntervalMs,
    signal: options.signal,
    sleep,
  });

  if (options.signal?.aborted) {
    return 'aborted';
  }

  if (!deactivated) {
    return readState() === 'ACTIVE' ? 'snapback' : 'unknown';
  }

  const settled = await sleep(settleWaitMs, options.signal);
  if (!settled) {
    return 'aborted';
  }

  const finalState = readState();
  if (finalState === 'INACTIVE') {
    return 'deactivated';
  }
  return finalState === 'ACTIVE' ? 'snapback' : 'unknown';
}
