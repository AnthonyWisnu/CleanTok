import type { FavoritesScope, SafetyConfig, SafetyPresetId } from './types';
import { sanitizeWhitelist } from './whitelist';

export const SAFETY_BOUNDS = {
  /** Hard safety floor: never allow actions faster than 1.5s even in Custom mode. */
  MIN_DELAY_FLOOR_MS: 1500,
  MAX_DELAY_CEILING_MS: 15000,
  MIN_BREAK_EVERY: 5,
  MAX_BREAK_EVERY: 200,
  MIN_BREAK_DURATION_MS: 10000,
  MAX_BREAK_DURATION_MS: 300000,
  MIN_SESSION_CAP: 50,
  MAX_SESSION_CAP: 1000,
  MIN_CONSECUTIVE_FAILURES: 2,
  MAX_CONSECUTIVE_FAILURES: 5,
  MIN_PAGINATION_REFRESHES: 0,
  MAX_PAGINATION_REFRESHES: 10,
  MIN_BATCH_COOLDOWN_MS: 300000,
  MAX_BATCH_COOLDOWN_MS: 3600000,
  MIN_MAX_BATCHES: 2,
  MAX_MAX_BATCHES: 6,
} as const;

export type BuiltInPresetId = Exclude<SafetyPresetId, 'custom'>;

export const DEFAULT_PRESET_ID: BuiltInPresetId = 'ultra_safe';

export const DEFAULT_FAVORITES_SCOPE: Readonly<FavoritesScope> = { mode: 'all_posts' };

export const SAFETY_PRESETS: Readonly<Record<BuiltInPresetId, Readonly<SafetyConfig>>> = {
  ultra_safe: {
    preset: 'ultra_safe',
    minDelayMs: 3500,
    maxDelayMs: 6500,
    microBreakEnabled: true,
    microBreakEveryMin: 25,
    microBreakEveryMax: 35,
    microBreakDurationMinMs: 35000,
    microBreakDurationMaxMs: 60000,
    sessionCap: 150,
    maxConsecutiveFailures: 3,
    maxPaginationRefreshes: 3,
    quietMode: true,
    batchCooldownEnabled: false,
    batchCooldownMinMs: 600000,
    batchCooldownMaxMs: 900000,
    maxBatches: 4,
    whitelist: [],
  },
  balanced: {
    preset: 'balanced',
    minDelayMs: 2000,
    maxDelayMs: 4000,
    microBreakEnabled: true,
    microBreakEveryMin: 45,
    microBreakEveryMax: 55,
    microBreakDurationMinMs: 20000,
    microBreakDurationMaxMs: 35000,
    sessionCap: 300,
    maxConsecutiveFailures: 3,
    maxPaginationRefreshes: 3,
    quietMode: true,
    batchCooldownEnabled: false,
    batchCooldownMinMs: 600000,
    batchCooldownMaxMs: 900000,
    maxBatches: 4,
    whitelist: [],
  },
};

function clampInteger(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function isBuiltInPreset(preset: unknown): preset is BuiltInPresetId {
  return preset === 'ultra_safe' || preset === 'balanced';
}

export function getPresetConfig(preset: BuiltInPresetId): SafetyConfig {
  const base = SAFETY_PRESETS[preset];
  return { ...base, whitelist: [...base.whitelist] };
}

export function sanitizeFavoritesScope(input: unknown): FavoritesScope {
  if (!input || typeof input !== 'object') {
    return { mode: 'all_posts' };
  }
  const candidate = input as Partial<Extract<FavoritesScope, { mode: 'collection' }>>;
  if (candidate.mode !== 'collection') {
    return { mode: 'all_posts' };
  }
  return {
    mode: 'collection',
    ...(typeof candidate.collectionId === 'string' && candidate.collectionId.trim()
      ? { collectionId: candidate.collectionId.trim() }
      : {}),
    ...(typeof candidate.collectionName === 'string' && candidate.collectionName.trim()
      ? { collectionName: candidate.collectionName.trim() }
      : {}),
    ...(typeof candidate.collectionUrl === 'string' && candidate.collectionUrl.trim()
      ? { collectionUrl: candidate.collectionUrl.trim() }
      : {}),
  };
}

/**
 * Normalizes and clamps any partial user or stored config so hard safety invariants
 * (such as the 1500ms delay floor and circuit breaker bounds) can never be bypassed.
 */
export function sanitizeSafetyConfig(
  input?: Partial<SafetyConfig>,
  fallbackPreset: BuiltInPresetId = DEFAULT_PRESET_ID,
): SafetyConfig {
  const requestedPreset: SafetyPresetId =
    input?.preset === 'custom' || isBuiltInPreset(input?.preset) ? input.preset : fallbackPreset;

  const base = isBuiltInPreset(requestedPreset)
    ? SAFETY_PRESETS[requestedPreset]
    : SAFETY_PRESETS[fallbackPreset];

  const minDelayMs = clampInteger(
    input?.minDelayMs,
    base.minDelayMs,
    SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS,
    SAFETY_BOUNDS.MAX_DELAY_CEILING_MS,
  );
  const maxDelayMs = clampInteger(
    input?.maxDelayMs,
    Math.max(base.maxDelayMs, minDelayMs),
    minDelayMs,
    SAFETY_BOUNDS.MAX_DELAY_CEILING_MS,
  );

  const microBreakEnabled =
    typeof input?.microBreakEnabled === 'boolean'
      ? input.microBreakEnabled
      : base.microBreakEnabled;

  const microBreakEveryMin = clampInteger(
    input?.microBreakEveryMin,
    base.microBreakEveryMin,
    SAFETY_BOUNDS.MIN_BREAK_EVERY,
    SAFETY_BOUNDS.MAX_BREAK_EVERY,
  );
  const microBreakEveryMax = clampInteger(
    input?.microBreakEveryMax,
    Math.max(base.microBreakEveryMax, microBreakEveryMin),
    microBreakEveryMin,
    SAFETY_BOUNDS.MAX_BREAK_EVERY,
  );

  const microBreakDurationMinMs = clampInteger(
    input?.microBreakDurationMinMs,
    base.microBreakDurationMinMs,
    SAFETY_BOUNDS.MIN_BREAK_DURATION_MS,
    SAFETY_BOUNDS.MAX_BREAK_DURATION_MS,
  );
  const microBreakDurationMaxMs = clampInteger(
    input?.microBreakDurationMaxMs,
    Math.max(base.microBreakDurationMaxMs, microBreakDurationMinMs),
    microBreakDurationMinMs,
    SAFETY_BOUNDS.MAX_BREAK_DURATION_MS,
  );

  let sessionCap: number | null;
  if (input && 'sessionCap' in input) {
    sessionCap =
      input.sessionCap === null
        ? null
        : clampInteger(
            input.sessionCap,
            base.sessionCap ?? SAFETY_BOUNDS.MIN_SESSION_CAP,
            SAFETY_BOUNDS.MIN_SESSION_CAP,
            SAFETY_BOUNDS.MAX_SESSION_CAP,
          );
  } else {
    sessionCap = base.sessionCap;
  }

  const maxConsecutiveFailures = clampInteger(
    input?.maxConsecutiveFailures,
    base.maxConsecutiveFailures,
    SAFETY_BOUNDS.MIN_CONSECUTIVE_FAILURES,
    SAFETY_BOUNDS.MAX_CONSECUTIVE_FAILURES,
  );

  const maxPaginationRefreshes = clampInteger(
    input?.maxPaginationRefreshes,
    base.maxPaginationRefreshes,
    SAFETY_BOUNDS.MIN_PAGINATION_REFRESHES,
    SAFETY_BOUNDS.MAX_PAGINATION_REFRESHES,
  );

  const quietMode = typeof input?.quietMode === 'boolean' ? input.quietMode : base.quietMode;
  const batchCooldownEnabled =
    typeof input?.batchCooldownEnabled === 'boolean'
      ? input.batchCooldownEnabled
      : base.batchCooldownEnabled;
  const batchCooldownMinMs = clampInteger(
    input?.batchCooldownMinMs,
    base.batchCooldownMinMs,
    SAFETY_BOUNDS.MIN_BATCH_COOLDOWN_MS,
    SAFETY_BOUNDS.MAX_BATCH_COOLDOWN_MS,
  );
  const batchCooldownMaxMs = clampInteger(
    input?.batchCooldownMaxMs,
    Math.max(base.batchCooldownMaxMs, batchCooldownMinMs),
    batchCooldownMinMs,
    SAFETY_BOUNDS.MAX_BATCH_COOLDOWN_MS,
  );
  const maxBatches = clampInteger(
    input?.maxBatches,
    base.maxBatches,
    SAFETY_BOUNDS.MIN_MAX_BATCHES,
    SAFETY_BOUNDS.MAX_MAX_BATCHES,
  );
  const whitelist =
    input && 'whitelist' in input ? sanitizeWhitelist(input.whitelist) : [...base.whitelist];

  return {
    preset: requestedPreset,
    minDelayMs,
    maxDelayMs,
    microBreakEnabled,
    microBreakEveryMin,
    microBreakEveryMax,
    microBreakDurationMinMs,
    microBreakDurationMaxMs,
    sessionCap,
    maxConsecutiveFailures,
    maxPaginationRefreshes,
    quietMode,
    batchCooldownEnabled,
    batchCooldownMinMs,
    batchCooldownMaxMs,
    maxBatches,
    whitelist,
  };
}
