import { SAFETY_BOUNDS } from './presets';
import type { SafetyConfig } from './types';

export type SafetyConfigWarningCode =
  'UNLIMITED_SESSION_CAP' | 'AGGRESSIVE_DELAY' | 'MICRO_BREAK_DISABLED';

export type SafetyConfigErrorCode =
  | 'DELAY_BELOW_FLOOR'
  | 'DELAY_RANGE_INVALID'
  | 'BREAK_INTERVAL_INVALID'
  | 'BREAK_DURATION_INVALID'
  | 'SESSION_CAP_OUT_OF_RANGE'
  | 'CONSECUTIVE_FAILURES_OUT_OF_RANGE'
  | 'PAGINATION_REFRESHES_OUT_OF_RANGE'
  | 'BATCH_COOLDOWN_OUT_OF_RANGE'
  | 'MAX_BATCHES_OUT_OF_RANGE';

export interface SafetyConfigValidation {
  valid: boolean;
  warnings: SafetyConfigWarningCode[];
  errors: SafetyConfigErrorCode[];
}

/**
 * Validates a SafetyConfig and surfaces non-blocking risk warnings for the UI.
 */
export function validateSafetyConfig(config: SafetyConfig): SafetyConfigValidation {
  const errors: SafetyConfigErrorCode[] = [];
  const warnings: SafetyConfigWarningCode[] = [];

  if (!Number.isFinite(config.minDelayMs) || config.minDelayMs < SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS) {
    errors.push('DELAY_BELOW_FLOOR');
  }
  if (
    !Number.isFinite(config.maxDelayMs) ||
    config.maxDelayMs < config.minDelayMs ||
    config.maxDelayMs > SAFETY_BOUNDS.MAX_DELAY_CEILING_MS
  ) {
    errors.push('DELAY_RANGE_INVALID');
  }

  if (
    config.microBreakEveryMin < SAFETY_BOUNDS.MIN_BREAK_EVERY ||
    config.microBreakEveryMax < config.microBreakEveryMin ||
    config.microBreakEveryMax > SAFETY_BOUNDS.MAX_BREAK_EVERY
  ) {
    errors.push('BREAK_INTERVAL_INVALID');
  }

  if (
    config.microBreakDurationMinMs < SAFETY_BOUNDS.MIN_BREAK_DURATION_MS ||
    config.microBreakDurationMaxMs < config.microBreakDurationMinMs ||
    config.microBreakDurationMaxMs > SAFETY_BOUNDS.MAX_BREAK_DURATION_MS
  ) {
    errors.push('BREAK_DURATION_INVALID');
  }

  if (
    config.sessionCap !== null &&
    (config.sessionCap < SAFETY_BOUNDS.MIN_SESSION_CAP ||
      config.sessionCap > SAFETY_BOUNDS.MAX_SESSION_CAP)
  ) {
    errors.push('SESSION_CAP_OUT_OF_RANGE');
  }

  if (
    config.maxConsecutiveFailures < SAFETY_BOUNDS.MIN_CONSECUTIVE_FAILURES ||
    config.maxConsecutiveFailures > SAFETY_BOUNDS.MAX_CONSECUTIVE_FAILURES
  ) {
    errors.push('CONSECUTIVE_FAILURES_OUT_OF_RANGE');
  }

  if (
    config.maxPaginationRefreshes < SAFETY_BOUNDS.MIN_PAGINATION_REFRESHES ||
    config.maxPaginationRefreshes > SAFETY_BOUNDS.MAX_PAGINATION_REFRESHES
  ) {
    errors.push('PAGINATION_REFRESHES_OUT_OF_RANGE');
  }

  if (
    config.batchCooldownMinMs < SAFETY_BOUNDS.MIN_BATCH_COOLDOWN_MS ||
    config.batchCooldownMaxMs < config.batchCooldownMinMs ||
    config.batchCooldownMaxMs > SAFETY_BOUNDS.MAX_BATCH_COOLDOWN_MS
  ) {
    errors.push('BATCH_COOLDOWN_OUT_OF_RANGE');
  }

  if (
    config.maxBatches < SAFETY_BOUNDS.MIN_MAX_BATCHES ||
    config.maxBatches > SAFETY_BOUNDS.MAX_MAX_BATCHES
  ) {
    errors.push('MAX_BATCHES_OUT_OF_RANGE');
  }

  if (config.sessionCap === null) {
    warnings.push('UNLIMITED_SESSION_CAP');
  }
  if (config.minDelayMs >= SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS && config.minDelayMs < 2000) {
    warnings.push('AGGRESSIVE_DELAY');
  }
  if (!config.microBreakEnabled) {
    warnings.push('MICRO_BREAK_DISABLED');
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  };
}
