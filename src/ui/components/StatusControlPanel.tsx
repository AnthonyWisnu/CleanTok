import {
  isPausedState,
  isTerminalState,
  type CleanerSnapshot,
  type CleanerState,
} from '../../core';
import type { TranslationDictionary } from '../../i18n';
import { formatCountdown } from '../utils/formatters';

interface StatusControlPanelProps {
  t: TranslationDictionary;
  snapshot: CleanerSnapshot | null;
  loading: boolean;
  connectionError: string | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onRecheck: () => void;
}

type SemanticTone = 'neutral' | 'success' | 'info' | 'warn' | 'danger';

function getToneForState(state: CleanerState): SemanticTone {
  switch (state) {
    case 'RUNNING':
    case 'COMPLETED':
      return 'success';
    case 'CHECKING':
    case 'BREAKING':
      return 'info';
    case 'PAUSED_USER':
    case 'PAUSED_CAPTCHA':
    case 'STOPPED_SESSION_LIMIT':
      return 'warn';
    case 'STOPPED_RATE_LIMITED':
    case 'ERROR':
      return 'danger';
    default:
      return 'neutral';
  }
}

const TONE_BADGE_CLASSES: Record<SemanticTone, string> = {
  neutral: 'bg-[var(--ct-inset)] text-[var(--ct-ink)]',
  success: 'bg-[var(--ct-success-bg)] text-[var(--ct-success-text)]',
  info: 'bg-[var(--ct-info-bg)] text-[var(--ct-info-text)]',
  warn: 'bg-[var(--ct-warn-bg)] text-[var(--ct-warn-text)]',
  danger: 'bg-[var(--ct-danger-bg)] text-[var(--ct-danger-text)]',
};

const TONE_DOT_CLASSES: Record<SemanticTone, string> = {
  neutral: 'bg-[var(--ct-ink-muted)]',
  success: 'bg-[var(--ct-success-dot)]',
  info: 'bg-[var(--ct-info-dot)]',
  warn: 'bg-[var(--ct-warn-dot)]',
  danger: 'bg-[var(--ct-danger-dot)]',
};

export function StatusControlPanel({
  t,
  snapshot,
  loading,
  connectionError,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  onRecheck,
}: StatusControlPanelProps) {
  if (loading && !snapshot) {
    return (
      <section
        aria-live="polite"
        className="rounded-lg border border-[var(--ct-border)] bg-[var(--ct-surface)] p-3.5"
      >
        <p className="text-sm font-medium text-[var(--ct-ink)]">{t.status.loading}</p>
      </section>
    );
  }

  if (connectionError && !snapshot) {
    return (
      <section
        role="alert"
        className="space-y-3 rounded-lg border border-[var(--ct-danger-dot)] bg-[var(--ct-danger-bg)] p-3.5"
      >
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[var(--ct-danger-text)]">
            {t.status.connectionErrorTitle}
          </p>
          <p className="text-xs leading-relaxed text-[var(--ct-danger-text)]">
            {t.status.connectionErrorAction}
          </p>
        </div>
        <button
          type="button"
          onClick={onRecheck}
          className="ct-btn-secondary min-h-[44px] w-full rounded-md px-3 text-xs font-semibold"
        >
          {t.setup.recheckBtn}
        </button>
      </section>
    );
  }

  if (!snapshot) {
    return null;
  }

  const { state, breakInfo, errorCode, errorMessage, target, pageStatus } = snapshot;
  const isBatchCooldown = state === 'BREAKING' && breakInfo?.kind === 'batch_cooldown';
  const tone = getToneForState(state);
  const statusLabel = isBatchCooldown ? t.status.batchCooldownLabel : t.status.labels[state];
  const description = isBatchCooldown
    ? t.status.descriptions.BATCH_COOLDOWN
    : t.status.descriptions[state];
  const resolvedError = errorCode ? t.errors[errorCode] : errorMessage;
  const showRepostEmptyHint =
    state === 'IDLE' &&
    target === 'reposts' &&
    pageStatus.isTikTokTab &&
    pageStatus.isLoggedIn &&
    Boolean(pageStatus.isRepostTabHidden);

  const canStart = state === 'IDLE' || isTerminalState(state);
  const startDisabled = !pageStatus.isTikTokTab || !pageStatus.isLoggedIn;
  const isRunningOrBreaking = state === 'RUNNING' || state === 'BREAKING';
  const isPaused = isPausedState(state);

  return (
    <section
      aria-live="polite"
      className="space-y-3 rounded-lg border border-[var(--ct-border)] bg-[var(--ct-surface)] p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-2 rounded px-2 py-1 text-xs font-semibold ${TONE_BADGE_CLASSES[tone]}`}
        >
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${TONE_DOT_CLASSES[tone]}`} />
          <span>{statusLabel}</span>
        </span>

        {state === 'BREAKING' && breakInfo ? (
          <span className="text-sm font-semibold tabular-nums text-[var(--ct-info-text)]">
            {formatCountdown(breakInfo.remainingMs)}
          </span>
        ) : null}
      </div>

      <p className="text-xs leading-relaxed text-[var(--ct-ink-muted)]">{description}</p>

      {showRepostEmptyHint ? (
        <p className="rounded-md bg-[var(--ct-info-bg)] px-2.5 py-2 text-xs text-[var(--ct-info-text)]">
          {t.status.repostAlreadyCleanNote}
        </p>
      ) : null}

      {connectionError ? (
        <p
          role="alert"
          className="rounded-md bg-[var(--ct-danger-bg)] px-2.5 py-2 text-xs text-[var(--ct-danger-text)]"
        >
          {t.status.connectionErrorAction}
        </p>
      ) : null}

      {resolvedError ? (
        <p
          role="alert"
          className="rounded-md bg-[var(--ct-danger-bg)] px-2.5 py-2 text-xs text-[var(--ct-danger-text)]"
        >
          {resolvedError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {canStart ? (
          <button
            type="button"
            disabled={startDisabled}
            onClick={onStart}
            className="ct-btn-primary min-h-[44px] flex-1 rounded-md px-3.5 text-sm font-semibold"
          >
            {t.controls.start}
          </button>
        ) : null}

        {state === 'CHECKING' ? (
          <>
            <button
              type="button"
              disabled
              className="ct-btn-primary min-h-[44px] flex-1 rounded-md px-3.5 text-sm font-semibold opacity-60"
            >
              {t.status.labels.CHECKING}
            </button>
            <button
              type="button"
              onClick={onStop}
              className="ct-btn-danger min-h-[44px] rounded-md px-3.5 text-sm font-semibold"
            >
              {t.controls.stop}
            </button>
          </>
        ) : null}

        {isRunningOrBreaking ? (
          <>
            <button
              type="button"
              onClick={onPause}
              className="ct-btn-primary min-h-[44px] flex-1 rounded-md px-3.5 text-sm font-semibold"
            >
              {t.controls.pause}
            </button>
            <button
              type="button"
              onClick={onStop}
              className="ct-btn-danger min-h-[44px] rounded-md px-3.5 text-sm font-semibold"
            >
              {t.controls.stop}
            </button>
          </>
        ) : null}

        {isPaused ? (
          <>
            <button
              type="button"
              onClick={onResume}
              className="ct-btn-primary min-h-[44px] flex-1 rounded-md px-3.5 text-sm font-semibold"
            >
              {t.controls.resume}
            </button>
            <button
              type="button"
              onClick={onStop}
              className="ct-btn-danger min-h-[44px] rounded-md px-3.5 text-sm font-semibold"
            >
              {t.controls.stop}
            </button>
          </>
        ) : null}

        {isTerminalState(state) ? (
          <button
            type="button"
            onClick={onReset}
            className="ct-btn-secondary min-h-[44px] rounded-md px-3.5 text-sm font-medium"
          >
            {t.controls.reset}
          </button>
        ) : null}
      </div>
    </section>
  );
}
