import type { TranslationDictionary } from '../../i18n';
import { VolumeOffIcon, WindowDetachIcon } from './Icons';

interface QuietModeSectionProps {
  t: TranslationDictionary;
  quietMode: boolean;
  isTikTokTab: boolean;
  miniWindowFeedback: { ok: boolean; message: string } | null;
  onToggleQuietMode: (enabled: boolean) => void;
  onDetachMiniWindow: () => void;
}

export function QuietModeSection({
  t,
  quietMode,
  isTikTokTab,
  miniWindowFeedback,
  onToggleQuietMode,
  onDetachMiniWindow,
}: QuietModeSectionProps) {
  return (
    <section
      aria-label={t.quietMode.heading}
      className="space-y-2.5 rounded-lg bg-[var(--ct-inset)] p-3"
    >
      <h2 className="text-xs font-semibold text-[var(--ct-ink)]">{t.quietMode.heading}</h2>

      <label className="flex min-h-[44px] items-start gap-2.5">
        <input
          type="checkbox"
          checked={quietMode}
          onChange={(event) => onToggleQuietMode(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--ct-accent)]"
        />
        <span className="min-w-0 space-y-0.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ct-ink)]">
            <VolumeOffIcon size={14} className="shrink-0 text-[var(--ct-ink-muted)]" />
            <span>{t.quietMode.toggleLabel}</span>
          </span>
          <span className="block text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
            {t.quietMode.toggleDesc}
          </span>
        </span>
      </label>

      <div className="space-y-1.5 pt-0.5">
        <button
          type="button"
          disabled={!isTikTokTab}
          onClick={onDetachMiniWindow}
          className="ct-btn-secondary flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md px-3 text-xs font-semibold"
        >
          <WindowDetachIcon size={15} />
          <span>{t.quietMode.miniWindowBtn}</span>
        </button>

        <p className="text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
          {t.quietMode.miniWindowHint}
        </p>

        {miniWindowFeedback ? (
          <p
            aria-live="polite"
            className={`text-xs font-medium ${
              miniWindowFeedback.ok
                ? 'text-[var(--ct-success-text)]'
                : 'text-[var(--ct-danger-text)]'
            }`}
          >
            {miniWindowFeedback.message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
