import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRESET_ID,
  SAFETY_BOUNDS,
  SAFETY_PRESETS,
  getPresetConfig,
  sanitizeFavoritesScope,
  sanitizeSafetyConfig,
  validateSafetyConfig,
} from '../../src/core';

describe('presets and config sanitization', () => {
  it('provides valid built-in presets with ultra_safe as default', () => {
    expect(DEFAULT_PRESET_ID).toBe('ultra_safe');

    const ultraSafe = getPresetConfig('ultra_safe');
    const balanced = getPresetConfig('balanced');

    expect(ultraSafe.minDelayMs).toBe(3500);
    expect(ultraSafe.maxDelayMs).toBe(6500);
    expect(ultraSafe.sessionCap).toBe(150);
    expect(ultraSafe.maxConsecutiveFailures).toBe(3);
    expect(ultraSafe.batchCooldownEnabled).toBe(false);
    expect(ultraSafe.batchCooldownMinMs).toBe(600000);
    expect(ultraSafe.batchCooldownMaxMs).toBe(900000);
    expect(ultraSafe.maxBatches).toBe(4);
    expect(ultraSafe.whitelist).toEqual([]);
    expect(validateSafetyConfig(ultraSafe)).toEqual({
      valid: true,
      warnings: [],
      errors: [],
    });

    expect(balanced.minDelayMs).toBe(2000);
    expect(balanced.maxDelayMs).toBe(4000);
    expect(balanced.sessionCap).toBe(300);
    expect(validateSafetyConfig(balanced)).toEqual({
      valid: true,
      warnings: [],
      errors: [],
    });

    // Ensure getPresetConfig returns a fresh clone rather than mutating the constant.
    ultraSafe.sessionCap = 999;
    ultraSafe.whitelist.push('mutated');
    expect(SAFETY_PRESETS.ultra_safe.sessionCap).toBe(150);
    expect(SAFETY_PRESETS.ultra_safe.whitelist).toEqual([]);
  });

  it('enforces the hard 1500ms delay floor and clamps invalid custom inputs', () => {
    const sanitized = sanitizeSafetyConfig({
      preset: 'custom',
      minDelayMs: 250,
      maxDelayMs: 900,
      microBreakEveryMin: 1,
      microBreakEveryMax: 500,
      microBreakDurationMinMs: 1000,
      microBreakDurationMaxMs: 999999,
      sessionCap: 5,
      maxConsecutiveFailures: 99,
      maxPaginationRefreshes: -3,
      batchCooldownEnabled: true,
      batchCooldownMinMs: 1000,
      batchCooldownMaxMs: 99999999,
      maxBatches: 99,
      whitelist: ['@UserOne', 'userone', 'https://www.tiktok.com/@UserTwo', 'invalid name'],
    });

    expect(sanitized.minDelayMs).toBe(SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS);
    expect(sanitized.maxDelayMs).toBe(SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS);
    expect(sanitized.microBreakEveryMin).toBe(SAFETY_BOUNDS.MIN_BREAK_EVERY);
    expect(sanitized.microBreakEveryMax).toBe(SAFETY_BOUNDS.MAX_BREAK_EVERY);
    expect(sanitized.microBreakDurationMinMs).toBe(SAFETY_BOUNDS.MIN_BREAK_DURATION_MS);
    expect(sanitized.microBreakDurationMaxMs).toBe(SAFETY_BOUNDS.MAX_BREAK_DURATION_MS);
    expect(sanitized.sessionCap).toBe(SAFETY_BOUNDS.MIN_SESSION_CAP);
    expect(sanitized.maxConsecutiveFailures).toBe(SAFETY_BOUNDS.MAX_CONSECUTIVE_FAILURES);
    expect(sanitized.maxPaginationRefreshes).toBe(SAFETY_BOUNDS.MIN_PAGINATION_REFRESHES);
    expect(sanitized.batchCooldownEnabled).toBe(true);
    expect(sanitized.batchCooldownMinMs).toBe(SAFETY_BOUNDS.MIN_BATCH_COOLDOWN_MS);
    expect(sanitized.batchCooldownMaxMs).toBe(SAFETY_BOUNDS.MAX_BATCH_COOLDOWN_MS);
    expect(sanitized.maxBatches).toBe(SAFETY_BOUNDS.MAX_MAX_BATCHES);
    expect(sanitized.whitelist).toEqual(['userone', 'usertwo']);
  });

  it('sanitizes FavoritesScope cleanly for all_posts and collection modes', () => {
    expect(sanitizeFavoritesScope(undefined)).toEqual({ mode: 'all_posts' });
    expect(sanitizeFavoritesScope({ mode: 'invalid' })).toEqual({ mode: 'all_posts' });
    expect(
      sanitizeFavoritesScope({
        mode: 'collection',
        collectionId: ' 7321999 ',
        collectionName: ' Koleksi 1 ',
        collectionUrl: ' https://www.tiktok.com/@user/collection/Koleksi-7321999 ',
      }),
    ).toEqual({
      mode: 'collection',
      collectionId: '7321999',
      collectionName: 'Koleksi 1',
      collectionUrl: 'https://www.tiktok.com/@user/collection/Koleksi-7321999',
    });
  });

  it('handles NaN and Infinity safely by falling back to preset defaults', () => {
    const sanitized = sanitizeSafetyConfig({
      preset: 'custom',
      minDelayMs: Number.NaN,
      maxDelayMs: Number.POSITIVE_INFINITY,
      sessionCap: Number.NaN,
      maxConsecutiveFailures: Number.NEGATIVE_INFINITY,
    });

    expect(sanitized.minDelayMs).toBe(SAFETY_PRESETS.ultra_safe.minDelayMs);
    expect(sanitized.maxDelayMs).toBe(SAFETY_PRESETS.ultra_safe.maxDelayMs);
    expect(sanitized.sessionCap).toBe(SAFETY_PRESETS.ultra_safe.sessionCap);
    expect(sanitized.maxConsecutiveFailures).toBe(SAFETY_PRESETS.ultra_safe.maxConsecutiveFailures);
  });

  it('preserves explicit null sessionCap and surfaces non-blocking safety warnings', () => {
    const risky = sanitizeSafetyConfig({
      preset: 'custom',
      minDelayMs: 1500,
      maxDelayMs: 2500,
      microBreakEnabled: false,
      sessionCap: null,
    });

    expect(risky.sessionCap).toBeNull();

    const validation = validateSafetyConfig(risky);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(validation.warnings).toContain('UNLIMITED_SESSION_CAP');
    expect(validation.warnings).toContain('AGGRESSIVE_DELAY');
    expect(validation.warnings).toContain('MICRO_BREAK_DISABLED');
  });

  it('reports validation errors if an unsanitized config bypasses hard bounds', () => {
    const unsafe = {
      ...getPresetConfig('balanced'),
      minDelayMs: 500,
      maxDelayMs: 400,
      maxConsecutiveFailures: 1,
      batchCooldownMinMs: 60000,
      maxBatches: 10,
    };

    const validation = validateSafetyConfig(unsafe);
    expect(validation.valid).toBe(false);
    expect(validation.errors).toContain('DELAY_BELOW_FLOOR');
    expect(validation.errors).toContain('DELAY_RANGE_INVALID');
    expect(validation.errors).toContain('CONSECUTIVE_FAILURES_OUT_OF_RANGE');
    expect(validation.errors).toContain('BATCH_COOLDOWN_OUT_OF_RANGE');
    expect(validation.errors).toContain('MAX_BATCHES_OUT_OF_RANGE');
  });
});
