import { browser } from 'wxt/browser';
import { isActiveState, type CleanerSnapshot } from '../src/core';
import { QuietMediaController, WindowNetworkObserver } from '../src/dom';
import {
  CleanerRunner,
  MESSAGE_CHANNELS,
  isContentCommandEnvelope,
  type RuntimeEventEnvelope,
} from '../src/runtime';
import { StorageRepository } from '../src/storage';
import { createStrategyRegistry } from '../src/strategies';

function serializeContextSignature(snapshot: CleanerSnapshot): string {
  const status = snapshot.pageStatus;
  return [
    snapshot.target,
    snapshot.favoritesScope.mode,
    status.isTikTokTab ? '1' : '0',
    status.isLoggedIn ? '1' : '0',
    status.isOnTargetTab ? '1' : '0',
    status.isVideoModalOpen ? '1' : '0',
    status.isRepostTabHidden ? '1' : '0',
    status.activeCollection?.id ?? '',
    String(status.availableCollections?.length ?? 0),
    status.url,
  ].join('|');
}

export default defineContentScript({
  matches: ['https://www.tiktok.com/*'],
  runAt: 'document_idle',
  main(ctx) {
    const repository = new StorageRepository();
    const mediaGuard = new QuietMediaController(document);
    const networkObserver = new WindowNetworkObserver(window);
    let runner: CleanerRunner | null = null;
    let lastSignature = '';
    const scheduledSyncTimers = new Set<number>();

    const broadcastSnapshot = (snapshot: CleanerSnapshot) => {
      lastSignature = serializeContextSignature(snapshot);
      const envelope: RuntimeEventEnvelope = {
        channel: MESSAGE_CHANNELS.RUNTIME_EVENT,
        event: { type: 'STATE_SNAPSHOT', snapshot },
      };
      void browser.runtime.sendMessage(envelope).catch(() => undefined);
    };

    const strategies = createStrategyRegistry({
      getSignal: () => runner?.getAbortSignal(),
      getWhitelist: () => runner?.getWhitelist() ?? [],
      getFavoritesScope: () => runner?.getFavoritesScope() ?? { mode: 'all_posts' },
      getCachedCollections: () => networkObserver.getDiscoveredCollections(),
      networkObserver,
    });

    runner = new CleanerRunner({
      strategies,
      repository,
      mediaGuard,
      onSnapshot: broadcastSnapshot,
    });

    void runner.init();

    const syncIdleContextIfChanged = () => {
      if (!runner || document.visibilityState !== 'visible') {
        return;
      }
      const snapshot = runner.getSnapshot();
      if (isActiveState(snapshot.state)) {
        return;
      }
      const nextSignature = serializeContextSignature(snapshot);
      if (nextSignature !== lastSignature) {
        broadcastSnapshot(snapshot);
      }
    };

    const scheduleContextSync = (delaysMs: readonly number[]) => {
      for (const delay of delaysMs) {
        const timerId = window.setTimeout(() => {
          scheduledSyncTimers.delete(timerId);
          syncIdleContextIfChanged();
        }, delay);
        scheduledSyncTimers.add(timerId);
      }
    };

    const unsubCollections = networkObserver.onCollectionsDiscovered(() => {
      scheduleContextSync([100]);
    });

    const onUserInteraction = () => scheduleContextSync([250, 900]);
    const onNavigationEvent = () => scheduleContextSync([150, 700]);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleContextSync([150]);
      }
    };

    document.addEventListener('click', onUserInteraction, true);
    window.addEventListener('popstate', onNavigationEvent);
    window.addEventListener('hashchange', onNavigationEvent);
    document.addEventListener('visibilitychange', onVisibilityChange);
    const pollIntervalId = window.setInterval(syncIdleContextIfChanged, 1500);

    const onMessage = (message: unknown) => {
      if (!isContentCommandEnvelope(message) || !runner) {
        return undefined;
      }
      return runner.handleCommand(message.command);
    };

    browser.runtime.onMessage.addListener(onMessage);

    ctx.onInvalidated(() => {
      browser.runtime.onMessage.removeListener(onMessage);
      unsubCollections();
      document.removeEventListener('click', onUserInteraction, true);
      window.removeEventListener('popstate', onNavigationEvent);
      window.removeEventListener('hashchange', onNavigationEvent);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(pollIntervalId);
      for (const timerId of scheduledSyncTimers) {
        window.clearTimeout(timerId);
      }
      scheduledSyncTimers.clear();
      runner?.dispose();
      networkObserver.dispose();
    });
  },
});
