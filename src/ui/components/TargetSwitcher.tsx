import { useRef, type KeyboardEvent } from 'react';
import type { CleanerTargetType } from '../../core';
import type { TranslationDictionary } from '../../i18n';
import { BookmarkIcon, HeartIcon, RepostIcon } from './Icons';

interface TargetSwitcherProps {
  t: TranslationDictionary;
  activeTarget: CleanerTargetType;
  locked: boolean;
  onSelectTarget: (target: CleanerTargetType) => void;
}

const TARGET_ORDER: readonly CleanerTargetType[] = ['liked_videos', 'favorites', 'reposts'];

function renderTargetIcon(target: CleanerTargetType, selected: boolean) {
  switch (target) {
    case 'liked_videos':
      return <HeartIcon size={15} filled={selected} />;
    case 'favorites':
      return <BookmarkIcon size={15} filled={selected} />;
    case 'reposts':
      return <RepostIcon size={15} />;
  }
}

export function TargetSwitcher({ t, activeTarget, locked, onSelectTarget }: TargetSwitcherProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (locked) {
      return;
    }

    let nextIndex: number;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TARGET_ORDER.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TARGET_ORDER.length) % TARGET_ORDER.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TARGET_ORDER.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextTarget = TARGET_ORDER[nextIndex];
    if (nextTarget) {
      onSelectTarget(nextTarget);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section aria-label={t.targets.groupLabel}>
      <div
        role="tablist"
        aria-label={t.targets.groupLabel}
        className="grid grid-cols-3 overflow-hidden rounded-lg border border-[var(--ct-border)] bg-[var(--ct-surface)]"
      >
        {TARGET_ORDER.map((target, index) => {
          const selected = activeTarget === target;
          return (
            <button
              key={target}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              disabled={locked && !selected}
              onClick={() => {
                if (!locked && !selected) {
                  onSelectTarget(target);
                }
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`relative flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 px-2 text-xs transition-colors duration-150 ${
                selected
                  ? 'border-[var(--ct-accent)] bg-[var(--ct-accent-tint)] font-semibold text-[var(--ct-accent)]'
                  : 'border-transparent text-[var(--ct-ink-muted)] hover:bg-[var(--ct-surface-hover)] hover:text-[var(--ct-ink)] active:bg-[var(--ct-surface-active)] disabled:opacity-50'
              } ${index > 0 ? 'border-l border-l-[var(--ct-border)]' : ''}`}
            >
              {renderTargetIcon(target, selected)}
              <span className="truncate">{t.targets.labels[target]}</span>
            </button>
          );
        })}
      </div>

      {locked ? (
        <p className="mt-1.5 text-xs text-[var(--ct-ink-muted)]">{t.targets.lockedHint}</p>
      ) : null}
    </section>
  );
}
