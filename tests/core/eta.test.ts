import { describe, expect, it } from 'vitest';
import {
  EtaTracker,
  MIN_ETA_SAMPLES,
  estimateRemainingSessionMs,
  getPresetConfig,
} from '../../src/core';

describe('real-time session ETA tracker', () => {
  it('returns null until at least MIN_ETA_SAMPLES real item durations are observed', () => {
    const tracker = new EtaTracker();
    tracker.reset(10000);

    expect(tracker.getAverageItemMs()).toBeNull();
    expect(tracker.recordItemCompleted(15000)).toBeNull();
    expect(tracker.getSampleCount()).toBe(1);

    const avg = tracker.recordItemCompleted(20000);
    expect(tracker.getSampleCount()).toBe(MIN_ETA_SAMPLES);
    expect(avg).toBe(5000);
  });

  it('smooths pace with EMA and ignores extreme pause gaps or re-anchored resume clocks', () => {
    const tracker = new EtaTracker();
    tracker.reset(0);
    tracker.recordItemCompleted(4000);
    tracker.recordItemCompleted(8000);
    expect(tracker.getAverageItemMs()).toBe(4000);

    // 10-minute pause (> 120s outlier clamp) must not corrupt the average.
    expect(tracker.recordItemCompleted(608000)).toBe(4000);

    // Explicitly re-anchoring after a break keeps subsequent timing clean.
    tracker.markClockAnchor(620000);
    // 0.3 * 6000 + 0.7 * 4000 = 4600
    expect(tracker.recordItemCompleted(626000)).toBe(4600);
  });

  it('estimates remaining session time including micro-breaks and multi-batch cooldowns', () => {
    const config = {
      ...getPresetConfig('balanced'),
      sessionCap: 100,
      microBreakEnabled: true,
      microBreakEveryMin: 50,
      microBreakEveryMax: 50,
      microBreakDurationMinMs: 20000,
      microBreakDurationMaxMs: 20000,
      batchCooldownEnabled: true,
      batchCooldownMinMs: 600000,
      batchCooldownMaxMs: 600000,
      maxBatches: 3,
    };

    // Total cap = 300, removed = 50 -> remaining = 250 items
    // Items time: 250 * 4000 = 1,000,000ms
    // Micro-breaks: floor(250 / 50) * 20,000 = 100,000ms
    // Remaining cooldowns after batch 1: (3 - 1) * 600,000 = 1,200,000ms
    const eta = estimateRemainingSessionMs({
      averageItemMs: 4000,
      removedCount: 50,
      currentBatch: 1,
      batchRemoved: 50,
      config,
    });
    expect(eta).toBe(2300000);

    // Returns null when unlimited sessionCap has no known ceiling or before average exists.
    expect(
      estimateRemainingSessionMs({
        averageItemMs: 4000,
        removedCount: 10,
        currentBatch: 1,
        batchRemoved: 10,
        config: { ...config, sessionCap: null },
      }),
    ).toBeNull();
    expect(
      estimateRemainingSessionMs({
        averageItemMs: null,
        removedCount: 10,
        currentBatch: 1,
        batchRemoved: 10,
        config,
      }),
    ).toBeNull();
  });
});
