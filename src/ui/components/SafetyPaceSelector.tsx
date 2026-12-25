import type { SafetyConfig, SafetyPresetId } from '../../core';
import type { TranslationDictionary } from '../../i18n';
import { AutoBatchSection } from './AutoBatchSection';
import { CustomPaceForm } from './CustomPaceForm';

interface SafetyPaceSelectorProps {
  t: TranslationDictionary;
  config: SafetyConfig;
  locked: boolean;
  onSelectPreset: (preset: SafetyPresetId) => void;
  onUpdateConfig: (patch: Partial<SafetyConfig>) => void;
}

export function SafetyPaceSelector({
  t,
  config,
  locked,
  onSelectPreset,
  onUpdateConfig,
}: SafetyPaceSelectorProps) {
  const options: Array<{
    id: SafetyPresetId;
    name: string;
    desc: string;
    recommended?: boolean;
  }> = [
    {
      id: 'ultra_safe',
      name: t.presets.ultraSafeName,
      desc: t.presets.ultraSafeDesc,
      recommended: true,
    },
    {
      id: 'balanced',
      name: t.presets.balancedName,
      desc: t.presets.balancedDesc,
    },
    {
      id: 'custom',
      name: t.presets.customName,
      desc: t.presets.customDesc,
    },
  ];

  return (
    <section className="space-y-2.5 border-t border-[var(--ct-border)] pt-3.5">
      <fieldset disabled={locked} className="space-y-2 border-0 p-0">
        <legend className="text-xs font-semibold text-[var(--ct-ink)]">{t.presets.heading}</legend>

        <div className="divide-y divide-[var(--ct-border)] overflow-hidden rounded-lg border border-[var(--ct-border)] bg-[var(--ct-surface)]">
          {options.map((option) => {
            const selected = config.preset === option.id;
            return (
              <label
                key={option.id}
                className={`flex min-h-[44px] items-start gap-2.5 px-3 py-2.5 transition-colors duration-150 ${
                  selected
                    ? 'bg-[var(--ct-accent-tint)]'
                    : 'hover:bg-[var(--ct-surface-hover)] active:bg-[var(--ct-surface-active)]'
                } ${locked ? 'opacity-65' : ''}`}
              >
                <input
                  type="radio"
                  name="cleantok-safety-preset"
                  value={option.id}
                  checked={selected}
                  disabled={locked}
                  onChange={() => onSelectPreset(option.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--ct-accent)]"
                />
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-[var(--ct-ink)]">
                      {option.name}
                    </span>
                    {option.recommended ? (
                      <span className="rounded bg-[var(--ct-success-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ct-success-text)]">
                        {t.presets.recommendedTag}
                      </span>
                    ) : null}
                  </span>
                  <span className="block text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
                    {option.desc}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {config.preset === 'custom' ? (
        <CustomPaceForm
          t={t}
          config={config}
          locked={locked}
          onApply={(patch) => onUpdateConfig({ ...patch, preset: 'custom' })}
        />
      ) : null}

      <AutoBatchSection
        t={t}
        config={config}
        locked={locked}
        onToggle={(enabled) => onUpdateConfig({ batchCooldownEnabled: enabled })}
      />
    </section>
  );
}
