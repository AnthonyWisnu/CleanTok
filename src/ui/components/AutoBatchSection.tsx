import type { SafetyConfig } from '../../core';
import type { TranslationDictionary } from '../../i18n';

interface AutoBatchSectionProps {
  t: TranslationDictionary;
  config: SafetyConfig;
  locked: boolean;
  onToggle: (enabled: boolean) => void;
}

export function AutoBatchSection({ t, config, locked, onToggle }: AutoBatchSectionProps) {
  const isUnlimited = config.sessionCap === null;
  const disabled = locked || isUnlimited;

  return (
    <div className="rounded-lg border border-[var(--ct-border)] bg-[var(--ct-surface)] px-3 py-2.5">
      <label className={`flex min-h-[44px] items-start gap-2.5 ${disabled ? 'opacity-65' : ''}`}>
        <input
          type="checkbox"
          checked={config.batchCooldownEnabled && !isUnlimited}
          disabled={disabled}
          onChange={(event) => onToggle(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--ct-accent)]"
        />
        <span className="min-w-0 space-y-0.5">
          <span className="block text-xs font-semibold text-[var(--ct-ink)]">
            {t.presets.batchCooldownToggle}
          </span>
          <span className="block text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
            {isUnlimited ? t.presets.batchCooldownDisabledByUnlimited : t.presets.batchCooldownDesc}
          </span>
        </span>
      </label>
    </div>
  );
}
