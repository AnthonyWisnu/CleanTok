import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAFETY_BOUNDS, SafetyEngine } from '../../src/core';

function sequenceRandom(values: number[]): () => number {
  let index = 0;
  return () => {
    const val = values[index % values.length] ?? 0.5;
    index += 1;
    return val;
  };
}

describe('SafetyEngine', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('generates humanized triangular delays strictly inside configured bounds and >= 1500ms', () => {
    const lowEngine = new SafetyEngine(
      { preset: 'custom', minDelayMs: 500, maxDelayMs: 4000 },
      { random: () => 0 },
    );
    expect(lowEngine.nextHumanDelayMs()).toBe(SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS);

    const highEngine = new SafetyEngine({ preset: 'ultra_safe' }, { random: () => 1 });
    expect(highEngine.nextHumanDelayMs()).toBe(6500);

    const midEngine = new SafetyEngine(
      { preset: 'ultra_safe' },
      { random: sequenceRandom([0.5, 0.2, 0.8]) },
    );
    expect(midEngine.nextHumanDelayMs()).toBe(5000);
  });

  it('triggers the rate-limit circuit breaker after consecutive failures and resets on success', () => {
    const engine = new SafetyEngine(
      { preset: 'ultra_safe', maxConsecutiveFailures: 3, sessionCap: 100 },
      { random: () => 0.5 },
    );
    engine.startSession();

    expect(engine.evaluatePostAction('failed_snapback').action).toBe('continue');
    expect(engine.evaluatePostAction('failed_snapback').action).toBe('continue');
    expect(engine.getStats().consecutiveFailures).toBe(2);

    expect(engine.evaluatePostAction('removed').action).toBe('continue');
    expect(engine.getStats().consecutiveFailures).toBe(0);

    expect(engine.evaluatePostAction('failed_snapback').action).toBe('continue');
    expect(engine.evaluatePostAction('failed_error').action).toBe('continue');
    const tripped = engine.evaluatePostAction('failed_snapback');
    expect(tripped).toEqual({
      action: 'stop_rate_limited',
      consecutiveFailures: 3,
      threshold: 3,
    });
    expect(engine.isCircuitBreakerTripped()).toBe(true);
  });

  it('counts skipped_whitelisted and skipped_already_clean without tripping caps or breaker', () => {
    const engine = new SafetyEngine(
      {
        preset: 'custom',
        sessionCap: 50,
        microBreakEnabled: false,
      },
      { random: () => 0.5 },
    );
    engine.startSession();

    for (let i = 0; i < 5; i += 1) {
      expect(engine.evaluatePostAction('skipped_whitelisted').action).toBe('continue');
      expect(engine.evaluatePostAction('skipped_already_clean').action).toBe('continue');
    }
    expect(engine.getStats().skipped).toBe(10);
    expect(engine.getStats().removed).toBe(0);

    for (let i = 0; i < 49; i += 1) {
      expect(engine.evaluatePostAction('removed').action).toBe('continue');
    }

    const capped = engine.evaluatePostAction('removed');
    expect(capped).toEqual({
      action: 'stop_session_limit',
      removedCount: 50,
      cap: 50,
    });
    expect(engine.isSessionLimitReached()).toBe(true);
  });

  it('computes real-time session ETA only after 2 completed items and stays accurate across resume', () => {
    let clock = 10000;
    const engine = new SafetyEngine(
      { preset: 'custom', sessionCap: 50, microBreakEnabled: false },
      { random: () => 0.5, now: () => clock },
    );
    engine.startSession();
    expect(engine.getStats().averageItemMs).toBeNull();
    expect(engine.getStats().estimatedRemainingMs).toBeNull();

    clock += 4000;
    engine.evaluatePostAction('removed');
    expect(engine.getStats().averageItemMs).toBeNull();

    clock += 4000;
    engine.evaluatePostAction('removed');
    expect(engine.getStats().averageItemMs).toBe(4000);
    expect(engine.getStats().estimatedRemainingMs).toBe(48 * 4000);

    // Pause for 5 minutes then resume clock anchor cleanly.
    clock += 300000;
    engine.markResumeClock();
    clock += 4000;
    engine.evaluatePostAction('removed');
    expect(engine.getStats().averageItemMs).toBe(4000);
    expect(engine.getStats().estimatedRemainingMs).toBe(47 * 4000);
  });

  it('schedules micro-breaks and computes remaining break time from wall clock', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T00:00:00.000Z'));

    const engine = new SafetyEngine(
      {
        preset: 'custom',
        microBreakEnabled: true,
        microBreakEveryMin: 5,
        microBreakEveryMax: 5,
        microBreakDurationMinMs: 20000,
        microBreakDurationMaxMs: 30000,
        sessionCap: 100,
      },
      { random: () => 0.5, now: () => Date.now() },
    );
    engine.startSession();

    for (let i = 0; i < 4; i += 1) {
      expect(engine.evaluatePostAction('removed').action).toBe('continue');
    }
    const breakDecision = engine.evaluatePostAction('removed');
    expect(breakDecision).toEqual({
      action: 'take_break',
      durationMs: 25000,
      itemsSinceBreak: 5,
    });

    const breakInfo = engine.createBreakInfo(25000);
    vi.advanceTimersByTime(10000);
    expect(engine.computeRemainingBreakMs(breakInfo)).toBe(15000);
  });

  it('schedules multi-batch cooldowns, resets pagination budget, and preserves whitelist across presets', () => {
    const engine = new SafetyEngine(
      {
        preset: 'custom',
        sessionCap: 50,
        microBreakEnabled: false,
        batchCooldownEnabled: true,
        batchCooldownMinMs: 600000,
        batchCooldownMaxMs: 900000,
        maxBatches: 4,
        maxPaginationRefreshes: 3,
        whitelist: ['@FavoriteCreator'],
      },
      { random: () => 0.5 },
    );
    engine.startSession();
    expect(engine.getEffectiveSessionCap()).toBe(200);

    engine.recordPaginationRefresh();
    engine.recordPaginationRefresh();
    expect(engine.getStats().paginationRefreshes).toBe(2);

    for (let batch = 1; batch <= 3; batch += 1) {
      for (let i = 0; i < 49; i += 1) {
        expect(engine.evaluatePostAction('removed').action).toBe('continue');
      }
      const decision = engine.evaluatePostAction('removed');
      expect(decision).toEqual({
        action: 'take_batch_cooldown',
        durationMs: 750000,
        completedBatch: batch,
        maxBatches: 4,
      });
      expect(engine.getStats().currentBatch).toBe(batch + 1);
      expect(engine.getStats().batchRemoved).toBe(0);
      expect(engine.getStats().paginationRefreshes).toBe(0);
    }

    for (let i = 0; i < 49; i += 1) {
      expect(engine.evaluatePostAction('removed').action).toBe('continue');
    }
    expect(engine.evaluatePostAction('removed')).toEqual({
      action: 'stop_session_limit',
      removedCount: 200,
      cap: 200,
    });

    const switched = engine.updateConfig({ preset: 'balanced' });
    expect(switched.batchCooldownEnabled).toBe(true);
    expect(switched.whitelist).toEqual(['favoritecreator']);
    expect(engine.getEffectiveSessionCap()).toBe(1200);
  });
});
