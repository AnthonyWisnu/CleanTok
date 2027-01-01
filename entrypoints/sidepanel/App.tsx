import { isActiveState, isPausedState, type SafetyPresetId } from '../../src/core';
import {
  CollectionPicker,
  LocalHistorySection,
  PanelHeader,
  ProgressSection,
  QuietModeSection,
  SafetyPaceSelector,
  SetupGuide,
  StatusControlPanel,
  TargetSwitcher,
  WhitelistSection,
  useSidePanelController,
  type UseSidePanelControllerOptions,
} from '../../src/ui';

export interface AppProps {
  controllerOptions?: UseSidePanelControllerOptions;
}

export function App({ controllerOptions }: AppProps = {}) {
  const controller = useSidePanelController(controllerOptions);
  const { snapshot, lifetimeStats, logs, language, theme, t, loading, connectionError } =
    controller;

  const activeTarget = snapshot?.target ?? 'liked_videos';
  const sessionLocked = snapshot
    ? isActiveState(snapshot.state) || isPausedState(snapshot.state)
    : false;
  const hasAnyLocalData =
    logs.length > 0 ||
    lifetimeStats.totalRemoved > 0 ||
    lifetimeStats.totalSkipped > 0 ||
    lifetimeStats.totalFailed > 0;

  const handleSelectPreset = (preset: SafetyPresetId): void => {
    void controller.updateConfig({ preset });
  };

  return (
    <div
      data-target={activeTarget}
      className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col bg-[var(--ct-canvas)] px-3.5 py-3 text-[var(--ct-ink)]"
    >
      <PanelHeader
        t={t}
        language={language}
        theme={theme}
        onLanguageChange={(lang) => void controller.setLanguage(lang)}
        onToggleTheme={() => void controller.toggleTheme()}
      />

      <main className="mt-3 flex-1 space-y-3.5">
        <TargetSwitcher
          t={t}
          activeTarget={activeTarget}
          locked={sessionLocked}
          onSelectTarget={(target) => void controller.setTarget(target)}
        />

        {snapshot && activeTarget === 'favorites' ? (
          <CollectionPicker
            t={t}
            scope={snapshot.favoritesScope}
            availableCollections={snapshot.pageStatus.availableCollections ?? []}
            activeCollection={snapshot.pageStatus.activeCollection ?? null}
            locked={sessionLocked}
            onSelectScope={(scope) => void controller.setFavoritesScope(scope)}
            onOpenCollection={(col) =>
              void controller.navigateToTarget(
                col
                  ? {
                      mode: 'collection',
                      collectionId: col.id,
                      collectionName: col.name,
                      collectionUrl: col.url,
                    }
                  : undefined,
              )
            }
            onScanCollections={() => void controller.scanCollections()}
          />
        ) : null}

        <StatusControlPanel
          t={t}
          snapshot={snapshot}
          loading={loading}
          connectionError={connectionError}
          onStart={() => void controller.start()}
          onPause={() => void controller.pause()}
          onResume={() => void controller.resume()}
          onStop={() => void controller.stop()}
          onReset={() => void controller.reset()}
          onRecheck={() => void controller.recheckPage()}
        />

        {snapshot ? (
          <>
            <SetupGuide
              t={t}
              state={snapshot.state}
              target={snapshot.target}
              favoritesScope={snapshot.favoritesScope}
              pageStatus={snapshot.pageStatus}
              onOpenTikTok={() => void controller.openTikTok()}
              onNavigateToTarget={() => void controller.navigateToTarget()}
              onRecheck={() => void controller.recheckPage()}
            />

            <ProgressSection
              t={t}
              language={language}
              state={snapshot.state}
              target={snapshot.target}
              stats={snapshot.stats}
              config={snapshot.config}
              lifetimeStats={lifetimeStats}
            />

            <SafetyPaceSelector
              t={t}
              config={snapshot.config}
              locked={sessionLocked}
              onSelectPreset={handleSelectPreset}
              onUpdateConfig={(patch) => void controller.updateConfig(patch)}
            />

            <WhitelistSection
              t={t}
              whitelist={snapshot.config.whitelist}
              locked={sessionLocked}
              onAddHandle={(raw) => controller.addWhitelistHandle(raw)}
              onRemoveHandle={(handle) => controller.removeWhitelistHandle(handle)}
            />

            <QuietModeSection
              t={t}
              quietMode={snapshot.config.quietMode}
              isTikTokTab={snapshot.pageStatus.isTikTokTab}
              miniWindowFeedback={controller.miniWindowFeedback}
              onToggleQuietMode={(enabled) => void controller.updateConfig({ quietMode: enabled })}
              onDetachMiniWindow={() => void controller.detachMiniWindow()}
            />

            <LocalHistorySection
              t={t}
              language={language}
              logs={logs}
              hasAnyLocalData={hasAnyLocalData}
              locked={sessionLocked}
              onExport={(format, entries) => controller.exportLogs(format, entries)}
              onClearData={() => controller.clearLocalData()}
            />
          </>
        ) : null}
      </main>

      <footer className="mt-5 border-t border-[var(--ct-border)] pt-3">
        <p className="text-[11px] leading-relaxed text-[var(--ct-ink-muted)]">
          {t.footer.privacyNote}
        </p>
      </footer>
    </div>
  );
}
