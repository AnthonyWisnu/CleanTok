import type { LanguageCode } from '../../core';
import type { TranslationDictionary } from '../../i18n';
import type { ThemeMode } from '../../storage';
import { BrandMark } from './BrandMark';
import { MoonIcon, SunIcon } from './Icons';

interface PanelHeaderProps {
  t: TranslationDictionary;
  language: LanguageCode;
  theme: ThemeMode;
  onLanguageChange: (language: LanguageCode) => void;
  onToggleTheme: () => void;
}

export function PanelHeader({
  t,
  language,
  theme,
  onLanguageChange,
  onToggleTheme,
}: PanelHeaderProps) {
  const themeLabel = theme === 'dark' ? t.header.themeToLight : t.header.themeToDark;

  return (
    <header className="flex items-center justify-between gap-2 border-b border-[var(--ct-border)] pb-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <BrandMark size={30} className="shrink-0" />
        <div className="min-w-0">
          <h1 className="truncate text-[15px] leading-tight font-semibold tracking-tight text-[var(--ct-ink)]">
            {t.app.name}
          </h1>
          <p className="truncate text-xs leading-tight text-[var(--ct-ink-muted)]">
            {t.app.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <div
          role="group"
          aria-label={t.header.languageLabel}
          className="inline-flex overflow-hidden rounded-md border border-[var(--ct-border-strong)] bg-[var(--ct-surface)]"
        >
          {(['id', 'en'] as const).map((code) => {
            const active = language === code;
            return (
              <button
                key={code}
                type="button"
                aria-pressed={active}
                onClick={() => onLanguageChange(code)}
                className={`min-h-[44px] min-w-[36px] px-2 text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'bg-[var(--ct-primary-bg)] text-[var(--ct-primary-ink)]'
                    : 'text-[var(--ct-ink-muted)] hover:bg-[var(--ct-surface-hover)] hover:text-[var(--ct-ink)] active:bg-[var(--ct-surface-active)]'
                }`}
              >
                {code.toUpperCase()}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={themeLabel}
          title={themeLabel}
          className="ct-btn-secondary inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md p-0"
        >
          {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
        </button>
      </div>
    </header>
  );
}
