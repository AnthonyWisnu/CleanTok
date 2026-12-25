import {
  isActiveState,
  isPausedState,
  type CleanerState,
  type CleanerTargetType,
  type LanguageCode,
  type SafetyConfig,
  type SessionStats,
} from '../../core';
import { formatTemplate, type TranslationDictionary } from '../../i18n';
import type { LifetimeStats } from '../../storage';
import { formatEta } from '../utils/formatters';
import { ClockIcon } from './Icons';

interface ProgressSectionProps {
  t: TranslationDictionary;
  language: LanguageCode;
  state: CleanerState;
  target: CleanerTargetType;
  stats: SessionStats;
  config: SafetyConfig;
  lifetimeStats: LifetimeStats;
}

export function ProgressSection({
  t,
  language,
  state,
  target,
  stats,
  config,
  lifetimeStats,
}: ProgressSectionProps) {
  const isMultiBatch = config.batchCooldownEnabled && config.sessionCap !== null;
  const totalCap =
    config.sessionCap === null
      ? null
      : isMultiBatch
        ? config.sessionCap * config.maxBatches
        : config.sessionCap;

  const capLabel =
    totalCap === null
      ? t.metrics.noCapSuffix
      : isMultiBatch
        ? formatTemplate(t.metrics.batchCapSuffix, {
            cap: totalCap,
            batch: Math.max(1, stats.currentBatch),
            maxBatches: config.maxBatches,
          })
        : formatTemplate(t.metrics.sessionCapSuffix, { cap: totalCap });

  const progressPct =
    totalCap !== null && totalCap > 0
      ? Math.min(100, Math.round((stats.removed / totalCap) * 100))
      : stats.removed > 0
        ? 100
        : 0;

  const showEtaRow = (isActiveState(state) || isPausedState(state)) && config.sessionCap !== null;

  const todayTargetCount = lifetimeStats.todayByTarget[target] ?? 0;
  const lifetimeTargetCount = lifetimeStats.byTarget[target]?.removed ?? 0;

  return (
    <section
      aria-label={t.metrics.heading}
      className="space-y-3 border-t border-[var(--ct-border)] pt-3.5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold text-[var(--ct-ink)]">{t.metrics.heading}</h2>
        <span className="text-xs tabular-nums text-[var(--ct-ink-muted)]">{capLabel}</span>
      </div>

      <div>
        <p className="text-xs text-[var(--ct-ink-muted)]">{t.metrics.sessionRemoved}</p>
        <p className="mt-0.5 text-3xl leading-none font-semibold tracking-tight tabular-nums text-[var(--ct-ink)]">
          {stats.removed}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label={t.metrics.sessionRemoved}
        aria-valuemin={0}
        aria-valuemax={totalCap ?? Math.max(stats.removed, 1)}
        aria-valuenow={stats.removed}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ct-inset)]"
      >
        <div
          className="h-full rounded-full bg-[var(--ct-accent)] transition-[width] duration-150 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {showEtaRow ? (
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--ct-ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon size={14} />
            <span>{t.metrics.etaLabel}</span>
          </span>
          <span className="font-medium tabular-nums text-[var(--ct-ink)]">
            {stats.estimatedRemainingMs !== null
              ? formatEta(stats.estimatedRemainingMs, language)
              : t.metrics.etaCalculating}
          </span>
        </div>
      ) : null}

      <dl className="grid grid-cols-3 divide-x divide-[var(--ct-border)] pt-1">
        <div className="pr-2">
          <dt className="text-[11px] text-[var(--ct-ink-muted)]">{t.metrics.todayRemoved}</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--ct-ink)]">
            {todayTargetCount}
          </dd>
        </div>

        <div className="px-2.5">
          <dt className="text-[11px] text-[var(--ct-ink-muted)]">{t.metrics.lifetimeRemoved}</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--ct-ink)]">
            {lifetimeTargetCount}
          </dd>
        </div>

        <div className="pl-2.5">
          <dt className="text-[11px] text-[var(--ct-ink-muted)]">
            {t.metrics.skipped} / {t.metrics.failed}
          </dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--ct-ink)]">
            {stats.skipped} / {stats.failed}
          </dd>
        </div>
      </dl>
    </section>
  );
}
