import { useState, type FormEvent } from 'react';
import type { TranslationDictionary } from '../../i18n';
import type { WhitelistAddResult } from '../hooks/useSidePanelController';
import { ChevronIcon, CloseIcon, ShieldCheckIcon } from './Icons';

interface WhitelistSectionProps {
  t: TranslationDictionary;
  whitelist: readonly string[];
  locked: boolean;
  onAddHandle: (raw: string) => Promise<WhitelistAddResult>;
  onRemoveHandle: (handle: string) => Promise<void>;
}

export function WhitelistSection({
  t,
  whitelist,
  locked,
  onAddHandle,
  onRemoveHandle,
}: WhitelistSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (locked) {
      return;
    }
    const result = await onAddHandle(inputValue);
    if (result === 'ok') {
      setInputValue('');
      setErrorMessage(null);
    } else if (result === 'duplicate') {
      setErrorMessage(t.whitelist.duplicateHandle);
    } else {
      setErrorMessage(t.whitelist.invalidHandle);
    }
  };

  return (
    <section aria-label={t.whitelist.heading} className="border-t border-[var(--ct-border)] pt-3">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-1 text-left transition-colors duration-150 hover:bg-[var(--ct-surface-hover)] active:bg-[var(--ct-surface-active)]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <ShieldCheckIcon size={16} className="shrink-0 text-[var(--ct-ink-muted)]" />
          <span className="truncate text-xs font-semibold text-[var(--ct-ink)]">
            {t.whitelist.heading} ({whitelist.length})
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--ct-ink-muted)]">
          <span>{expanded ? t.whitelist.toggleHide : t.whitelist.toggleShow}</span>
          <ChevronIcon size={14} rotated={expanded} />
        </span>
      </button>

      {expanded ? (
        <div className="mt-2.5 space-y-2.5 rounded-lg bg-[var(--ct-inset)] p-3">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-1.5">
            <label
              htmlFor="ct-whitelist-input"
              className="block text-[11px] font-medium text-[var(--ct-ink)]"
            >
              {t.whitelist.inputLabel}
            </label>
            <div className="flex gap-1.5">
              <input
                id="ct-whitelist-input"
                type="text"
                disabled={locked}
                value={inputValue}
                onChange={(event) => {
                  setInputValue(event.target.value);
                  if (errorMessage) {
                    setErrorMessage(null);
                  }
                }}
                placeholder={t.whitelist.placeholder}
                className="ct-input min-h-[44px] min-w-0 flex-1 rounded-md px-2.5 text-xs"
              />
              <button
                type="submit"
                disabled={locked}
                className="ct-btn-secondary min-h-[44px] shrink-0 rounded-md px-3 text-xs font-semibold"
              >
                {t.whitelist.addBtn}
              </button>
            </div>
          </form>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-md bg-[var(--ct-danger-bg)] px-2.5 py-1.5 text-[11px] text-[var(--ct-danger-text)]"
            >
              {errorMessage}
            </p>
          ) : null}

          {whitelist.length === 0 ? (
            <p className="text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
              {t.whitelist.emptyDesc}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--ct-border)] overflow-hidden rounded-md border border-[var(--ct-border)] bg-[var(--ct-surface)]">
              {whitelist.map((handle) => (
                <li
                  key={handle}
                  className="flex items-center justify-between gap-2 pl-2.5 pr-1 text-xs text-[var(--ct-ink)]"
                >
                  <span className="truncate font-medium">@{handle}</span>
                  <button
                    type="button"
                    disabled={locked}
                    aria-label={`${t.whitelist.removeAriaPrefix} @${handle}`}
                    onClick={() => void onRemoveHandle(handle)}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md text-[var(--ct-ink-muted)] transition-colors duration-150 hover:bg-[var(--ct-surface-hover)] hover:text-[var(--ct-danger-text)] active:bg-[var(--ct-surface-active)] disabled:opacity-50"
                  >
                    <CloseIcon size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
