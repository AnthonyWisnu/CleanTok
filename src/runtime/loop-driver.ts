import {
  getCanonicalPostKey,
  type BreakInfo,
  type BreakKind,
  type CleanerErrorCode,
  type CleanerStateMachine,
  type SafetyEngine,
} from '../core';
import type { SleepFn } from '../dom';
import type { CleanerStrategy } from '../strategies';
import type { SessionPersistence } from './session-persistence';

export interface LoopDriverHost {
  readonly fsm: CleanerStateMachine;
  readonly safetyEngine: SafetyEngine;
  readonly persistence: SessionPersistence;
  readonly removedPostKeys: Set<string>;
  readonly sleep: SleepFn;
  readonly breakTickMs: number;
  getActiveStrategy(): CleanerStrategy;
  getSignal(): AbortSignal | undefined;
  isTokenCurrent(token: number): boolean;
  setActiveBreak(info: BreakInfo | null): void;
  setError(code: CleanerErrorCode | null, message: string | null): void;
  emitSnapshot(): void;
}

/**
 * Executes pre-flight checks, the active per-item cleaning loop, micro-breaks / batch cooldowns,
 * and pagination refresh recovery on behalf of `CleanerRunner`.
 */
export async function runSessionFlow(
  host: LoopDriverHost,
  token: number,
  needsPreflight: boolean,
): Promise<void> {
  const strategy = host.getActiveStrategy();

  try {
    if (needsPreflight) {
      const envCheck = await strategy.checkEnvironment();
      if (!host.isTokenCurrent(token)) {
        return;
      }

      if (!envCheck.ok) {
        if (envCheck.reason === 'captcha') {
          host.fsm.dispatch({ type: 'CAPTCHA_DETECTED' });
        } else if (envCheck.reason === 'rate_limited') {
          host.fsm.dispatch({ type: 'RATE_LIMIT_REACHED' });
        } else {
          const code = envCheck.errorCode ?? 'UNEXPECTED_ERROR';
          const msg = envCheck.errorMessage ?? 'Environment check failed.';
          host.setError(code, msg);
          host.fsm.dispatch({ type: 'CHECK_FAILED', errorCode: code, errorMessage: msg });
        }
        host.emitSnapshot();
        return;
      }

      const prepared = await strategy.prepare();
      if (!host.isTokenCurrent(token)) {
        return;
      }

      if (!prepared.ok) {
        if (prepared.reason === 'empty') {
          host.fsm.dispatch({ type: 'COMPLETE' });
        } else if (prepared.reason === 'captcha') {
          host.fsm.dispatch({ type: 'CAPTCHA_DETECTED' });
        } else {
          const code = prepared.errorCode ?? 'UNEXPECTED_ERROR';
          const msg = prepared.message ?? 'Could not prepare the target TikTok tab.';
          host.setError(code, msg);
          host.fsm.dispatch({ type: 'CHECK_FAILED', errorCode: code, errorMessage: msg });
        }
        host.emitSnapshot();
        return;
      }

      host.safetyEngine.markResumeClock();
      host.fsm.dispatch({ type: 'CHECK_PASSED' });
      host.emitSnapshot();
    }

    await runItemLoop(host, strategy, token);
  } catch (error) {
    if (!host.isTokenCurrent(token)) {
      return;
    }
    host.setActiveBreak(null);
    const msg = error instanceof Error ? error.message : 'Unexpected cleaning error.';
    host.setError('UNEXPECTED_ERROR', msg);
    host.fsm.dispatch({ type: 'FAIL', errorCode: 'UNEXPECTED_ERROR', errorMessage: msg });
    host.emitSnapshot();
  }
}

async function runItemLoop(
  host: LoopDriverHost,
  strategy: CleanerStrategy,
  token: number,
): Promise<void> {
  while (host.isTokenCurrent(token) && host.fsm.getState() === 'RUNNING') {
    const result = await strategy.processCurrentItem();
    if (!host.isTokenCurrent(token)) {
      return;
    }

    if (result.captchaDetected) {
      host.fsm.dispatch({ type: 'CAPTCHA_DETECTED' });
      host.emitSnapshot();
      return;
    }

    if (result.rateLimitToastDetected) {
      await host.persistence.recordOutcome(
        strategy.target,
        result.url,
        result.status,
        result.author,
        result.note,
      );
      host.fsm.dispatch({ type: 'RATE_LIMIT_REACHED' });
      host.emitSnapshot();
      return;
    }

    const postKey = getCanonicalPostKey(result.url, result.author);
    let effectiveStatus = result.status;
    let effectiveNote = result.note;

    if (effectiveStatus === 'removed') {
      if (host.removedPostKeys.has(postKey)) {
        effectiveStatus = 'failed_snapback';
        effectiveNote = 'Duplicate post reverted to active state (prevented double-counting).';
      } else {
        host.removedPostKeys.add(postKey);
      }
    }

    await host.persistence.recordOutcome(
      strategy.target,
      result.url,
      effectiveStatus,
      result.author,
      effectiveNote,
    );
    if (!host.isTokenCurrent(token)) {
      return;
    }

    const decision = host.safetyEngine.evaluatePostAction(effectiveStatus);
    host.emitSnapshot();

    if (decision.action === 'stop_rate_limited') {
      host.fsm.dispatch({ type: 'RATE_LIMIT_REACHED' });
      host.emitSnapshot();
      return;
    }

    if (decision.action === 'stop_session_limit') {
      host.fsm.dispatch({ type: 'SESSION_LIMIT_REACHED' });
      host.emitSnapshot();
      return;
    }

    if (decision.action === 'take_break' || decision.action === 'take_batch_cooldown') {
      const meta =
        decision.action === 'take_batch_cooldown'
          ? {
              kind: 'batch_cooldown' as BreakKind,
              completedBatch: decision.completedBatch,
              maxBatches: decision.maxBatches,
            }
          : { kind: 'micro_break' as BreakKind };

      const finished = await runBreak(host, token, decision.durationMs, meta);
      if (!finished || !host.isTokenCurrent(token)) {
        return;
      }
    }

    const advanced = await strategy.advanceToNext();
    if (!host.isTokenCurrent(token)) {
      return;
    }

    if (advanced.status === 'captcha') {
      host.fsm.dispatch({ type: 'CAPTCHA_DETECTED' });
      host.emitSnapshot();
      return;
    }

    if (advanced.status === 'error') {
      const msg = advanced.message ?? 'Failed to navigate to next post.';
      host.setError(advanced.errorCode, msg);
      host.fsm.dispatch({ type: 'FAIL', errorCode: advanced.errorCode, errorMessage: msg });
      host.emitSnapshot();
      return;
    }

    if (advanced.status === 'end_of_list') {
      const recovered = await tryRefreshPagination(host, strategy, token);
      if (!recovered || !host.isTokenCurrent(token)) {
        return;
      }
    }

    const delayMs =
      decision.action === 'continue' ? decision.delayMs : host.safetyEngine.nextHumanDelayMs();
    const slept = await host.sleep(delayMs, host.getSignal());
    if (!slept || !host.isTokenCurrent(token)) {
      return;
    }
  }
}

async function runBreak(
  host: LoopDriverHost,
  token: number,
  durationMs: number,
  meta: { kind: BreakKind; completedBatch?: number; maxBatches?: number },
): Promise<boolean> {
  host.fsm.dispatch({ type: 'ENTER_BREAK' });
  const info = host.safetyEngine.createBreakInfo(durationMs, meta);
  host.setActiveBreak(info);
  host.emitSnapshot();

  while (host.isTokenCurrent(token) && host.fsm.getState() === 'BREAKING') {
    const remaining = host.safetyEngine.computeRemainingBreakMs(info);
    if (remaining <= 0) {
      break;
    }
    const slept = await host.sleep(Math.min(host.breakTickMs, remaining), host.getSignal());
    if (!slept || !host.isTokenCurrent(token)) {
      return false;
    }
    host.emitSnapshot();
  }

  if (!host.isTokenCurrent(token)) {
    return false;
  }

  host.setActiveBreak(null);
  host.safetyEngine.markResumeClock();
  host.fsm.dispatch({ type: 'BREAK_FINISHED' });
  host.emitSnapshot();
  return true;
}

async function tryRefreshPagination(
  host: LoopDriverHost,
  strategy: CleanerStrategy,
  token: number,
): Promise<boolean> {
  if (!host.safetyEngine.canRefreshPagination()) {
    host.fsm.dispatch({ type: 'COMPLETE' });
    host.emitSnapshot();
    return false;
  }

  host.safetyEngine.recordPaginationRefresh();
  const refreshed = await strategy.refreshList();
  if (!host.isTokenCurrent(token)) {
    return false;
  }

  if (refreshed.status === 'has_more_items') {
    const reopenedKey = strategy.getCurrentPostKey?.();
    if (reopenedKey && host.removedPostKeys.has(reopenedKey)) {
      host.fsm.dispatch({ type: 'COMPLETE' });
      host.emitSnapshot();
      return false;
    }
    host.safetyEngine.markResumeClock();
    host.emitSnapshot();
    return true;
  }

  if (refreshed.status === 'captcha') {
    host.fsm.dispatch({ type: 'CAPTCHA_DETECTED' });
    host.emitSnapshot();
    return false;
  }

  if (refreshed.status === 'error') {
    const msg = refreshed.message ?? 'Failed to refresh list.';
    host.setError(refreshed.errorCode, msg);
    host.fsm.dispatch({ type: 'FAIL', errorCode: refreshed.errorCode, errorMessage: msg });
    host.emitSnapshot();
    return false;
  }

  host.fsm.dispatch({ type: 'COMPLETE' });
  host.emitSnapshot();
  return false;
}
