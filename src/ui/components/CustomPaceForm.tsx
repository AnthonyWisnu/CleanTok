import { useMemo, useState, type FormEvent } from 'react';
import {
  SAFETY_BOUNDS,
  sanitizeSafetyConfig,
  validateSafetyConfig,
  type SafetyConfig,
} from '../../core';
import type { TranslationDictionary } from '../../i18n';

interface CustomPaceFormProps {
  t: TranslationDictionary;
  config: SafetyConfig;
  locked: boolean;
  onApply: (patch: Partial<SafetyConfig>) => void;
}

export function CustomPaceForm({ t, config, locked, onApply }: CustomPaceFormProps) {
  const [minDelaySec, setMinDelaySec] = useState(() => String(config.minDelayMs / 1000));
  const [maxDelaySec, setMaxDelaySec] = useState(() => String(config.maxDelayMs / 1000));
  const [sessionCap, setSessionCap] = useState(() => String(config.sessionCap ?? 150));
  const [unlimitedCap, setUnlimitedCap] = useState(() => config.sessionCap === null);
  const [microBreakEnabled, setMicroBreakEnabled] = useState(() => config.microBreakEnabled);
  const [breakEvery, setBreakEvery] = useState(() => String(config.microBreakEveryMin));
  const [breakDurationSec, setBreakDurationSec] = useState(() =>
    String(Math.round(config.microBreakDurationMinMs / 1000)),
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const previewConfig = useMemo(() => {
    const minMs = Math.round(Number(minDelaySec) * 1000);
    const maxMs = Math.round(Number(maxDelaySec) * 1000);
    const every = Math.round(Number(breakEvery));
    const durMs = Math.round(Number(breakDurationSec) * 1000);
    const capVal = unlimitedCap ? null : Math.round(Number(sessionCap));

    return sanitizeSafetyConfig({
      ...config,
      preset: 'custom',
      minDelayMs: minMs,
      maxDelayMs: Math.max(minMs, maxMs),
      sessionCap: capVal,
      microBreakEnabled,
      microBreakEveryMin: every,
      microBreakEveryMax: Math.min(SAFETY_BOUNDS.MAX_BREAK_EVERY, every + 10),
      microBreakDurationMinMs: durMs,
      microBreakDurationMaxMs: Math.min(SAFETY_BOUNDS.MAX_BREAK_DURATION_MS, durMs + 15000),
      batchCooldownEnabled: unlimitedCap ? false : config.batchCooldownEnabled,
    });
  }, [
    breakDurationSec,
    breakEvery,
    config,
    maxDelaySec,
    microBreakEnabled,
    minDelaySec,
    sessionCap,
    unlimitedCap,
  ]);

  const validation = useMemo(() => validateSafetyConfig(previewConfig), [previewConfig]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (locked) {
      return;
    }
    onApply(previewConfig);
    setSavedNotice(true);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg bg-[var(--ct-inset)] p-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label
            htmlFor="ct-min-delay"
            className="block text-[11px] font-medium text-[var(--ct-ink)]"
          >
            {t.customForm.minDelayLabel}
          </label>
          <input
            id="ct-min-delay"
            type="number"
            min={SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS / 1000}
            max={SAFETY_BOUNDS.MAX_DELAY_CEILING_MS / 1000}
            step="0.5"
            disabled={locked}
            value={minDelaySec}
            onChange={(e) => {
              setMinDelaySec(e.target.value);
              setSavedNotice(false);
            }}
            className="ct-input min-h-[44px] w-full rounded-md px-2.5 text-xs tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="ct-max-delay"
            className="block text-[11px] font-medium text-[var(--ct-ink)]"
          >
            {t.customForm.maxDelayLabel}
          </label>
          <input
            id="ct-max-delay"
            type="number"
            min={SAFETY_BOUNDS.MIN_DELAY_FLOOR_MS / 1000}
            max={SAFETY_BOUNDS.MAX_DELAY_CEILING_MS / 1000}
            step="0.5"
            disabled={locked}
            value={maxDelaySec}
            onChange={(e) => {
              setMaxDelaySec(e.target.value);
              setSavedNotice(false);
            }}
            className="ct-input min-h-[44px] w-full rounded-md px-2.5 text-xs tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="space-y-1">
          <label
            htmlFor="ct-session-cap"
            className="block text-[11px] font-medium text-[var(--ct-ink)]"
          >
            {t.customForm.sessionCapLabel}
          </label>
          <input
            id="ct-session-cap"
            type="number"
            min={SAFETY_BOUNDS.MIN_SESSION_CAP}
            max={SAFETY_BOUNDS.MAX_SESSION_CAP}
            step="10"
            disabled={locked || unlimitedCap}
            value={sessionCap}
            onChange={(e) => {
              setSessionCap(e.target.value);
              setSavedNotice(false);
            }}
            className="ct-input min-h-[44px] w-full rounded-md px-2.5 text-xs tabular-nums disabled:opacity-50"
          />
        </div>

        <label className="flex min-h-[44px] items-center gap-2 text-xs text-[var(--ct-ink)]">
          <input
            type="checkbox"
            disabled={locked}
            checked={unlimitedCap}
            onChange={(e) => {
              setUnlimitedCap(e.target.checked);
              setSavedNotice(false);
            }}
            className="h-4 w-4 shrink-0 accent-[var(--ct-accent)]"
          />
          <span>{t.customForm.unlimitedCapLabel}</span>
        </label>
      </div>

      <div className="space-y-2 border-t border-[var(--ct-border)] pt-2">
        <label className="flex min-h-[44px] items-center gap-2 text-xs text-[var(--ct-ink)]">
          <input
            type="checkbox"
            disabled={locked}
            checked={microBreakEnabled}
            onChange={(e) => {
              setMicroBreakEnabled(e.target.checked);
              setSavedNotice(false);
            }}
            className="h-4 w-4 shrink-0 accent-[var(--ct-accent)]"
          />
          <span>{t.customForm.microBreakToggle}</span>
        </label>

        {microBreakEnabled ? (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label
                htmlFor="ct-break-every"
                className="block text-[11px] font-medium text-[var(--ct-ink)]"
              >
                {t.customForm.breakEveryLabel}
              </label>
              <input
                id="ct-break-every"
                type="number"
                min={SAFETY_BOUNDS.MIN_BREAK_EVERY}
                max={SAFETY_BOUNDS.MAX_BREAK_EVERY}
                disabled={locked}
                value={breakEvery}
                onChange={(e) => {
                  setBreakEvery(e.target.value);
                  setSavedNotice(false);
                }}
                className="ct-input min-h-[44px] w-full rounded-md px-2.5 text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ct-break-duration"
                className="block text-[11px] font-medium text-[var(--ct-ink)]"
              >
                {t.customForm.breakDurationLabel}
              </label>
              <input
                id="ct-break-duration"
                type="number"
                min={SAFETY_BOUNDS.MIN_BREAK_DURATION_MS / 1000}
                max={SAFETY_BOUNDS.MAX_BREAK_DURATION_MS / 1000}
                disabled={locked}
                value={breakDurationSec}
                onChange={(e) => {
                  setBreakDurationSec(e.target.value);
                  setSavedNotice(false);
                }}
                className="ct-input min-h-[44px] w-full rounded-md px-2.5 text-xs tabular-nums"
              />
            </div>
          </div>
        ) : null}
      </div>

      {validation.warnings.length > 0 ? (
        <ul className="space-y-1.5" aria-live="polite">
          {validation.warnings.map((code) => {
            const text =
              code === 'UNLIMITED_SESSION_CAP'
                ? t.customForm.warningUnlimited
                : code === 'AGGRESSIVE_DELAY'
                  ? t.customForm.warningAggressive
                  : t.customForm.warningNoBreak;
            return (
              <li
                key={code}
                className="rounded-md bg-[var(--ct-warn-bg)] px-2.5 py-1.5 text-[11px] leading-relaxed text-[var(--ct-warn-text)]"
              >
                {text}
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className="space-y-1.5">
        <button
          type="submit"
          disabled={locked}
          className="ct-btn-secondary min-h-[44px] w-full rounded-md px-3 text-xs font-semibold"
        >
          {t.customForm.applyBtn}
        </button>

        {savedNotice ? (
          <p aria-live="polite" className="text-xs font-medium text-[var(--ct-success-text)]">
            {t.customForm.savedFeedback}
          </p>
        ) : null}
      </div>
    </form>
  );
}
