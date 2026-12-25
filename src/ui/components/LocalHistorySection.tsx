import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActionLogEntry, CleanerTargetType, ItemActionStatus, LanguageCode } from '../../core';
import type { TranslationDictionary } from '../../i18n';
import { formatLogTime } from '../utils/formatters';
import { ChevronIcon, DownloadIcon } from './Icons';

type HistoryFilter = 'all' | CleanerTargetType;

interface LocalHistorySectionProps {
  t: TranslationDictionary;
  language: LanguageCode;
  logs: readonly ActionLogEntry[];
  hasAnyLocalData: boolean;
  locked: boolean;
  onExport: (format: 'csv' | 'json', entries: readonly ActionLogEntry[]) => void;
  onClearData: () => Promise<void>;
}

const FILTER_OPTIONS: readonly HistoryFilter[] = ['all', 'liked_videos', 'favorites', 'reposts'];

function getStatusTextClass(status: ItemActionStatus): string {
  if (status === 'removed') {
    return 'text-[var(--ct-success-text)]';
  }
  if (status === 'failed_snapback' || status === 'failed_error') {
    return 'text-[var(--ct-danger-text)]';
  }
  return 'text-[var(--ct-warn-text)]';
}

function formatEntryLabel(entry: ActionLogEntry): string {
  if (entry.author && entry.author.trim()) {
    return entry.author.startsWith('@') ? entry.author : `@${entry.author}`;
  }
  return entry.url.replace(/^https?:\/\/(www\.)?tiktok\.com/i, '') || entry.id;
}

export function LocalHistorySection({
  t,
  language,
  logs,
  hasAnyLocalData,
  locked,
  onExport,
  onClearData,
}: LocalHistorySectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [confirmingClear, setConfirmingClear] = useState(false);
  const clearTriggerRef = useRef<HTMLButtonElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const shouldRestoreFocusRef = useRef(false);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') {
      return logs;
    }
    return logs.filter((entry) => entry.target === filter);
  }, [filter, logs]);

  useEffect(() => {
    if (!confirmingClear) {
      if (shouldRestoreFocusRef.current) {
        shouldRestoreFocusRef.current = false;
        clearTriggerRef.current?.focus();
      }
      return;
    }
    cancelBtnRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        shouldRestoreFocusRef.current = true;
        setConfirmingClear(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmingClear]);

  const handleConfirmClear = async (): Promise<void> => {
    await onClearData();
    setConfirmingClear(false);
  };

  return (
    <section aria-label={t.logs.heading} className="border-t border-[var(--ct-border)] pt-3">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-1 text-left transition-colors duration-150 hover:bg-[var(--ct-surface-hover)] active:bg-[var(--ct-surface-active)]"
      >
        <span className="truncate text-xs font-semibold text-[var(--ct-ink)]">
          {t.logs.heading} ({logs.length})
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--ct-ink-muted)]">
          <span>{expanded ? t.logs.toggleHide : t.logs.toggleShow}</span>
          <ChevronIcon size={14} rotated={expanded} />
        </span>
      </button>

      {expanded ? (
        <div className="mt-2.5 space-y-2.5">
          <div role="group" aria-label={t.logs.heading} className="grid grid-cols-4 gap-1">
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option;
              const label = option === 'all' ? t.logs.filterAll : t.targets.labels[option];
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(option)}
                  className={`min-h-[44px] truncate rounded-md border px-1.5 text-[11px] font-medium transition-colors duration-150 ${
                    active
                      ? 'border-[var(--ct-primary-bg)] bg-[var(--ct-primary-bg)] font-semibold text-[var(--ct-primary-ink)]'
                      : 'border-[var(--ct-border-strong)] bg-[var(--ct-surface)] text-[var(--ct-ink)] hover:bg-[var(--ct-surface-hover)] active:bg-[var(--ct-surface-active)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={filteredLogs.length === 0}
              onClick={() => onExport('csv', filteredLogs)}
              className="ct-btn-secondary flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold"
            >
              <DownloadIcon size={14} />
              <span>{t.logs.exportCsv}</span>
            </button>
            <button
              type="button"
              disabled={filteredLogs.length === 0}
              onClick={() => onExport('json', filteredLogs)}
              className="ct-btn-secondary flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold"
            >
              <DownloadIcon size={14} />
              <span>{t.logs.exportJson}</span>
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-lg bg-[var(--ct-inset)] p-3">
              <p className="text-xs font-semibold text-[var(--ct-ink)]">{t.logs.emptyTitle}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
                {t.logs.emptyDesc}
              </p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="rounded-lg bg-[var(--ct-inset)] p-3">
              <p className="text-xs text-[var(--ct-ink-muted)]">{t.logs.emptyFilteredDesc}</p>
            </div>
          ) : (
            <ul className="max-h-60 divide-y divide-[var(--ct-border)] overflow-y-auto rounded-lg border border-[var(--ct-border)] bg-[var(--ct-surface)]">
              {filteredLogs.slice(0, 100).map((entry) => {
                const label = formatEntryLabel(entry);
                const isSafeUrl = entry.url.startsWith('https://');
                return (
                  <li key={entry.id} className="space-y-1 px-2.5 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {isSafeUrl ? (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate font-medium text-[var(--ct-ink)] underline decoration-[var(--ct-border-strong)] underline-offset-2 hover:text-[var(--ct-accent)]"
                          >
                            {label}
                          </a>
                        ) : (
                          <span className="truncate font-medium text-[var(--ct-ink)]">{label}</span>
                        )}
                        <span className="shrink-0 rounded bg-[var(--ct-inset)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ct-ink-muted)]">
                          {t.targets.labels[entry.target]}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-[var(--ct-ink-muted)]">
                        {formatLogTime(entry.timestamp, language)}
                      </span>
                    </div>

                    <p className={`text-[11px] font-medium ${getStatusTextClass(entry.status)}`}>
                      {t.logs.itemStatus[entry.status]}
                    </p>

                    {entry.status !== 'removed' && entry.note ? (
                      <p className="text-[11px] leading-snug text-[var(--ct-ink-muted)]">
                        {entry.note}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          {!confirmingClear ? (
            <button
              ref={clearTriggerRef}
              type="button"
              disabled={locked || !hasAnyLocalData}
              onClick={() => setConfirmingClear(true)}
              className="ct-btn-danger min-h-[44px] w-full rounded-md px-3 text-xs font-semibold"
            >
              {t.logs.clearData}
            </button>
          ) : (
            <div
              role="alertdialog"
              aria-label={t.logs.clearData}
              className="space-y-2 rounded-lg border border-[var(--ct-danger-dot)] bg-[var(--ct-danger-bg)] p-3"
            >
              <p className="text-xs font-medium text-[var(--ct-danger-text)]">
                {t.logs.clearConfirm}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleConfirmClear()}
                  className="ct-btn-danger min-h-[44px] rounded-md px-2.5 text-xs font-semibold"
                >
                  {t.logs.confirmDeleteBtn}
                </button>
                <button
                  ref={cancelBtnRef}
                  type="button"
                  onClick={() => {
                    shouldRestoreFocusRef.current = true;
                    setConfirmingClear(false);
                  }}
                  className="ct-btn-secondary min-h-[44px] rounded-md px-2.5 text-xs font-medium"
                >
                  {t.logs.cancelBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
