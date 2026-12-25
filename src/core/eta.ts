import type { SafetyConfig } from './types';

export const MIN_ETA_SAMPLES = 2;
const MIN_SAMPLE_MS = 1000;
const MAX_SAMPLE_MS = 120000;
const EMA_ALPHA = 0.3;

export interface RemainingEtaInput {
  averageItemMs: number | null;
  removedCount: number;
  currentBatch: number;
  batchRemoved: number;
  config: SafetyConfig;
}

/**
 * Tracks actual live per-item execution pace using an exponential moving average (EMA).
 * Returns `null` until at least `MIN_ETA_SAMPLES` real item durations are observed so the
 * UI never displays fabricated time estimates.
 */
export class EtaTracker {
  private sampleCount = 0;
  private emaMs: number | null = null;
  private lastAnchorAt: number | null = null;

  reset(anchorAt: number | null = null): void {
    this.sampleCount = 0;
    this.emaMs = null;
    this.lastAnchorAt = anchorAt;
  }

  /**
   * Resets only the elapsed clock anchor (e.g. after manual pause, captcha, or break)
   * so idle wait time does not distort the per-item pace average.
   */
  markClockAnchor(timestamp: number): void {
    this.lastAnchorAt = timestamp;
  }

  recordItemCompleted(timestamp: number): number | null {
    if (this.lastAnchorAt === null) {
      this.lastAnchorAt = timestamp;
      return this.getAverageItemMs();
    }

    const deltaMs = timestamp - this.lastAnchorAt;
    this.lastAnchorAt = timestamp;

    if (!Number.isFinite(deltaMs) || deltaMs < MIN_SAMPLE_MS || deltaMs > MAX_SAMPLE_MS) {
      return this.getAverageItemMs();
    }

    this.sampleCount += 1;
    this.emaMs =
      this.emaMs === null
        ? deltaMs
        : Math.round(EMA_ALPHA * deltaMs + (1 - EMA_ALPHA) * this.emaMs);

    return this.getAverageItemMs();
  }

  getSampleCount(): number {
    return this.sampleCount;
  }

  getAverageItemMs(): number | null {
    if (this.sampleCount < MIN_ETA_SAMPLES || this.emaMs === null) {
      return null;
    }
    return Math.round(this.emaMs);
  }
}

/**
 * Estimates remaining wall-clock session duration from live per-item pace, remaining
 * session capacity, expected micro-breaks, and remaining inter-batch cooldowns.
 */
export function estimateRemainingSessionMs(input: RemainingEtaInput): number | null {
  const { averageItemMs, removedCount, currentBatch, config } = input;
  if (averageItemMs === null || config.sessionCap === null) {
    return null;
  }

  const totalCap = config.batchCooldownEnabled
    ? config.sessionCap * config.maxBatches
    : config.sessionCap;
  const remainingItems = Math.max(0, totalCap - removedCount);
  if (remainingItems === 0) {
    return 0;
  }

  let totalMs = remainingItems * averageItemMs;

  if (config.microBreakEnabled) {
    const avgBreakEvery = Math.max(1, (config.microBreakEveryMin + config.microBreakEveryMax) / 2);
    const avgBreakMs = (config.microBreakDurationMinMs + config.microBreakDurationMaxMs) / 2;
    const expectedBreaks = Math.floor(remainingItems / avgBreakEvery);
    totalMs += expectedBreaks * avgBreakMs;
  }

  if (config.batchCooldownEnabled && config.maxBatches > currentBatch) {
    const remainingBatchesAfterCurrent = Math.max(0, config.maxBatches - currentBatch);
    const avgCooldownMs = (config.batchCooldownMinMs + config.batchCooldownMaxMs) / 2;
    totalMs += remainingBatchesAfterCurrent * avgCooldownMs;
  }

  return Math.round(totalMs);
}
