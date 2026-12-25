import { EtaTracker, estimateRemainingSessionMs } from './eta';
import { SAFETY_BOUNDS, sanitizeSafetyConfig } from './presets';
import type { BreakInfo, BreakKind, ItemActionStatus, SafetyConfig, SessionStats } from './types';

export type RandomProvider = () => number;
export type ClockProvider = () => number;

export interface SafetyEngineDeps {
  random?: RandomProvider;
  now?: ClockProvider;
}

export type SafetyDecision =
  | { action: 'stop_rate_limited'; consecutiveFailures: number; threshold: number }
  | { action: 'stop_session_limit'; removedCount: number; cap: number }
  | {
      action: 'take_batch_cooldown';
      durationMs: number;
      completedBatch: number;
      maxBatches: number;
    }
  | { action: 'take_break'; durationMs: number; itemsSinceBreak: number }
  | { action: 'continue'; delayMs: number };

export function createEmptySessionStats(startedAt: number | null = null): SessionStats {
  return {
    removed: 0,
    skipped: 0,
    failed: 0,
    consecutiveFailures: 0,
    paginationRefreshes: 0,
    currentBatch: 1,
    batchRemoved: 0,
    startedAt,
    lastActionAt: null,
    averageItemMs: null,
    estimatedRemainingMs: null,
  };
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0.5;
  }
  return Math.min(1, Math.max(0, value));
}

/**
 * Pure safety guardrail engine that computes humanized delays, tracks real-time ETA,
 * schedules micro-breaks and batch cooldowns, enforces caps, and trips the circuit breaker.
 */
export class SafetyEngine {
  private config: SafetyConfig;
  private stats: SessionStats;
  private itemsSinceLastBreak = 0;
  private nextBreakThreshold: number;
  private readonly etaTracker = new EtaTracker();
  private readonly random: RandomProvider;
  private readonly now: ClockProvider;

  constructor(config?: Partial<SafetyConfig>, deps?: SafetyEngineDeps) {
    this.random = deps?.random ?? Math.random;
    this.now = deps?.now ?? Date.now;
    this.config = sanitizeSafetyConfig(config);
    this.stats = createEmptySessionStats(null);
    this.nextBreakThreshold = this.rollNextBreakThreshold();
  }

  getConfig(): SafetyConfig {
    return { ...this.config, whitelist: [...this.config.whitelist] };
  }

  getStats(): SessionStats {
    return { ...this.stats };
  }

  updateConfig(partial: Partial<SafetyConfig>): SafetyConfig {
    const merged: Partial<SafetyConfig> =
      partial.preset === 'ultra_safe' || partial.preset === 'balanced'
        ? {
            quietMode: this.config.quietMode,
            batchCooldownEnabled: this.config.batchCooldownEnabled,
            batchCooldownMinMs: this.config.batchCooldownMinMs,
            batchCooldownMaxMs: this.config.batchCooldownMaxMs,
            maxBatches: this.config.maxBatches,
            whitelist: [...this.config.whitelist],
            ...partial,
          }
        : { ...this.config, ...partial };
    this.config = sanitizeSafetyConfig(merged);
    if (
      this.nextBreakThreshold < this.config.microBreakEveryMin ||
      this.nextBreakThreshold > this.config.microBreakEveryMax
    ) {
      this.nextBreakThreshold = this.rollNextBreakThreshold();
    }
    this.refreshEtaStats();
    return this.getConfig();
  }

  startSession(): void {
    const timestamp = this.now();
    this.stats = createEmptySessionStats(timestamp);
    this.etaTracker.reset(timestamp);
    this.itemsSinceLastBreak = 0;
    this.nextBreakThreshold = this.rollNextBreakThreshold();
  }

  resetSession(): void {
    this.stats = createEmptySessionStats(null);
    this.etaTracker.reset(null);
    this.itemsSinceLastBreak = 0;
    this.nextBreakThreshold = this.rollNextBreakThreshold();
  }

  markResumeClock(): void {
    this.etaTracker.markClockAnchor(this.now());
  }

  getNextBreakThreshold(): number {
    return this.nextBreakThreshold;
  }

  getItemsUntilNextBreak(): number | null {
    return this.config.microBreakEnabled
      ? Math.max(0, this.nextBreakThreshold - this.itemsSinceLastBreak)
      : null;
  }

  getEffectiveSessionCap(): number | null {
    if (this.config.sessionCap === null) {
      return null;
    }
    return this.config.batchCooldownEnabled
      ? this.config.sessionCap * this.config.maxBatches
      : this.config.sessionCap;
  }

  isSessionLimitReached(): boolean {
    const effectiveCap = this.getEffectiveSessionCap();
    return effectiveCap !== null && this.stats.removed >= effectiveCap;
  }

  isCircuitBreakerTripped(): boolean {
    return this.stats.consecutiveFailures >= this.config.maxConsecutiveFailures;
  }

  canRefreshPagination(): boolean {
    return this.stats.paginationRefreshes < this.config.maxPaginationRefreshes;
  }

  recordPaginationRefresh(): boolean {
    if (!this.canRefreshPagination()) {
      return false;
    }
    this.stats.paginationRefreshes += 1;
    return true;
  }

  nextHumanDelayMs(): number {
    const min = Math.max(SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS, this.config.minDelayMs);
    const max = Math.max(min, this.config.maxDelayMs);
    return this.sampleTriangularInt(min, max);
  }

  nextBreakDurationMs(): number {
    return this.sampleTriangularInt(
      this.config.microBreakDurationMinMs,
      this.config.microBreakDurationMaxMs,
    );
  }

  nextBatchCooldownDurationMs(): number {
    return this.sampleTriangularInt(this.config.batchCooldownMinMs, this.config.batchCooldownMaxMs);
  }

  createBreakInfo(
    durationMs: number,
    meta?: { kind?: BreakKind; completedBatch?: number; maxBatches?: number },
  ): BreakInfo {
    const safeDuration = Math.max(0, Math.round(durationMs));
    const startedAt = this.now();
    return {
      kind: meta?.kind ?? 'micro_break',
      ...(meta?.completedBatch !== undefined ? { completedBatch: meta.completedBatch } : {}),
      ...(meta?.maxBatches !== undefined ? { maxBatches: meta.maxBatches } : {}),
      startedAt,
      endsAt: startedAt + safeDuration,
      totalMs: safeDuration,
      remainingMs: safeDuration,
    };
  }

  computeRemainingBreakMs(breakInfo: BreakInfo): number {
    return Math.max(0, breakInfo.endsAt - this.now());
  }

  evaluatePostAction(status: ItemActionStatus): SafetyDecision {
    const timestamp = this.now();
    if (this.stats.startedAt === null) {
      this.stats.startedAt = timestamp;
    }
    this.stats.lastActionAt = timestamp;

    switch (status) {
      case 'removed':
        this.stats.removed += 1;
        this.stats.batchRemoved += 1;
        this.stats.consecutiveFailures = 0;
        this.itemsSinceLastBreak += 1;
        this.etaTracker.recordItemCompleted(timestamp);
        break;
      case 'skipped_whitelisted':
      case 'skipped_already_clean':
      case 'skipped_unknown_state':
      case 'skipped_missing':
        this.stats.skipped += 1;
        this.itemsSinceLastBreak += 1;
        this.etaTracker.recordItemCompleted(timestamp);
        break;
      case 'failed_snapback':
      case 'failed_error':
        this.stats.failed += 1;
        this.stats.consecutiveFailures += 1;
        break;
    }

    this.refreshEtaStats();

    if (this.isCircuitBreakerTripped()) {
      return {
        action: 'stop_rate_limited',
        consecutiveFailures: this.stats.consecutiveFailures,
        threshold: this.config.maxConsecutiveFailures,
      };
    }

    if (this.config.sessionCap !== null && this.stats.batchRemoved >= this.config.sessionCap) {
      if (this.config.batchCooldownEnabled && this.stats.currentBatch < this.config.maxBatches) {
        const completedBatch = this.stats.currentBatch;
        this.stats.currentBatch += 1;
        this.stats.batchRemoved = 0;
        this.stats.paginationRefreshes = 0;
        this.itemsSinceLastBreak = 0;
        this.nextBreakThreshold = this.rollNextBreakThreshold();
        this.refreshEtaStats();
        return {
          action: 'take_batch_cooldown',
          durationMs: this.nextBatchCooldownDurationMs(),
          completedBatch,
          maxBatches: this.config.maxBatches,
        };
      }

      return {
        action: 'stop_session_limit',
        removedCount: this.stats.removed,
        cap: this.getEffectiveSessionCap() ?? this.config.sessionCap,
      };
    }

    if (this.config.microBreakEnabled && this.itemsSinceLastBreak >= this.nextBreakThreshold) {
      const itemsSinceBreak = this.itemsSinceLastBreak;
      this.itemsSinceLastBreak = 0;
      this.nextBreakThreshold = this.rollNextBreakThreshold();
      return {
        action: 'take_break',
        durationMs: this.nextBreakDurationMs(),
        itemsSinceBreak,
      };
    }

    return {
      action: 'continue',
      delayMs: this.nextHumanDelayMs(),
    };
  }

  private refreshEtaStats(): void {
    const averageItemMs = this.etaTracker.getAverageItemMs();
    this.stats.averageItemMs = averageItemMs;
    this.stats.estimatedRemainingMs = estimateRemainingSessionMs({
      averageItemMs,
      removedCount: this.stats.removed,
      currentBatch: this.stats.currentBatch,
      batchRemoved: this.stats.batchRemoved,
      config: this.config,
    });
  }

  private rollNextBreakThreshold(): number {
    return this.sampleUniformInt(this.config.microBreakEveryMin, this.config.microBreakEveryMax);
  }

  private sampleUniformInt(min: number, max: number): number {
    if (max <= min) {
      return Math.round(min);
    }
    const r = clampUnit(this.random());
    return Math.min(max, Math.max(min, Math.floor(min + r * (max - min + 1))));
  }

  private sampleTriangularInt(min: number, max: number): number {
    if (max <= min) {
      return Math.round(min);
    }
    const u1 = clampUnit(this.random());
    const u2 = clampUnit(this.random());
    return Math.min(max, Math.max(min, Math.round(min + ((u1 + u2) / 2) * (max - min))));
  }
}
