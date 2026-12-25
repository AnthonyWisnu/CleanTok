import {
  isActiveState,
  isPausedState,
  type CleanerState,
  type CleanerTargetType,
  type FavoritesScope,
  type PageContextStatus,
} from '../../core';
import type { TranslationDictionary } from '../../i18n';
import { CheckMarkIcon } from './Icons';

interface SetupGuideProps {
  t: TranslationDictionary;
  state: CleanerState;
  target: CleanerTargetType;
  favoritesScope: FavoritesScope;
  pageStatus: PageContextStatus;
  onOpenTikTok: () => void;
  onNavigateToTarget: () => void;
  onRecheck: () => void;
}

export function SetupGuide({
  t,
  state,
  target,
  favoritesScope,
  pageStatus,
  onOpenTikTok,
  onNavigateToTarget,
  onRecheck,
}: SetupGuideProps) {
  const isReady = pageStatus.isTikTokTab && pageStatus.isLoggedIn && pageStatus.isOnTargetTab;
  if (isReady || isActiveState(state) || isPausedState(state)) {
    return null;
  }

  const isCollectionTarget = target === 'favorites' && favoritesScope.mode === 'collection';
  const stepThreeLabel = isCollectionTarget
    ? t.setup.stepCollectionTarget
    : t.setup.stepTargetByMode[target];
  const goToButtonLabel = isCollectionTarget
    ? t.setup.goToCollectionBtn
    : t.setup.goToTargetBtn[target];

  const steps = [
    { id: 1, label: t.setup.stepOpenTikTok, done: pageStatus.isTikTokTab },
    { id: 2, label: t.setup.stepLogin, done: pageStatus.isLoggedIn },
    { id: 3, label: stepThreeLabel, done: pageStatus.isOnTargetTab },
  ];

  return (
    <section
      aria-label={t.setup.heading}
      className="space-y-2.5 rounded-lg bg-[var(--ct-inset)] p-3"
    >
      <h2 className="text-xs font-semibold text-[var(--ct-ink)]">{t.setup.heading}</h2>

      <ol className="divide-y divide-[var(--ct-border)]">
        {steps.map((step) => (
          <li key={step.id} className="flex items-center justify-between gap-2 py-2 first:pt-0">
            <span className="flex min-w-0 items-center gap-2 text-xs text-[var(--ct-ink)]">
              <span
                aria-hidden="true"
                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-semibold ${
                  step.done
                    ? 'bg-[var(--ct-success-bg)] text-[var(--ct-success-text)]'
                    : 'bg-[var(--ct-surface)] text-[var(--ct-ink-muted)]'
                }`}
              >
                {step.done ? <CheckMarkIcon size={12} /> : step.id}
              </span>
              <span className="truncate">{step.label}</span>
            </span>

            <span
              className={`shrink-0 text-[11px] font-semibold ${
                step.done ? 'text-[var(--ct-success-text)]' : 'text-[var(--ct-ink-muted)]'
              }`}
            >
              {step.done ? t.setup.doneLabel : t.setup.pendingLabel}
            </span>
          </li>
        ))}
      </ol>

      <div className="flex gap-2">
        {!pageStatus.isTikTokTab ? (
          <button
            type="button"
            onClick={onOpenTikTok}
            className="ct-btn-secondary min-h-[44px] flex-1 rounded-md px-3 text-xs font-semibold"
          >
            {t.setup.openTikTokBtn}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNavigateToTarget}
            className="ct-btn-secondary min-h-[44px] flex-1 rounded-md px-3 text-xs font-semibold"
          >
            {goToButtonLabel}
          </button>
        )}

        <button
          type="button"
          onClick={onRecheck}
          className="ct-btn-secondary min-h-[44px] rounded-md px-3 text-xs font-medium"
        >
          {t.setup.recheckBtn}
        </button>
      </div>

      <p className="text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
        {t.setup.keepTabOpenHint}
      </p>
    </section>
  );
}
