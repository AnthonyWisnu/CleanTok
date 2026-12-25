import { browser } from 'wxt/browser';
import {
  createEmptySessionStats,
  isActiveState,
  type CleanerSnapshot,
  type CleanerState,
  type RuntimeCommand,
  type RuntimeResponse,
} from '../src/core';
import { isTikTokUrl } from '../src/dom';
import {
  MESSAGE_CHANNELS,
  isDetachWindowEnvelope,
  isPanelCommandEnvelope,
  isRuntimeEventEnvelope,
  type ContentCommandEnvelope,
  type TabChangedEnvelope,
} from '../src/runtime';
import { StorageRepository } from '../src/storage';

const repository = new StorageRepository();
/** Tracks only tabs muted automatically by CleanTok so user-muted tabs stay muted. */
const autoMutedTabs = new Set<number>();

async function syncTabAutoMute(snapshot: CleanerSnapshot, tabId?: number): Promise<void> {
  if (typeof tabId !== 'number') {
    return;
  }

  const shouldMute = isActiveState(snapshot.state) && snapshot.config.quietMode;
  try {
    if (shouldMute) {
      if (autoMutedTabs.has(tabId)) {
        return;
      }
      const tab = await browser.tabs.get(tabId);
      if (!tab.mutedInfo?.muted) {
        await browser.tabs.update(tabId, { muted: true });
        autoMutedTabs.add(tabId);
      }
    } else if (autoMutedTabs.has(tabId)) {
      await browser.tabs.update(tabId, { muted: false });
      autoMutedTabs.delete(tabId);
    }
  } catch {
    autoMutedTabs.delete(tabId);
  }
}

function updateToolbarBadge(state: CleanerState, removedCount: number, tabId?: number): void {
  if (!browser.action?.setBadgeText) {
    return;
  }

  let text: string;
  let color = '#111317';

  switch (state) {
    case 'RUNNING':
      text = removedCount > 0 ? String(Math.min(removedCount, 999)) : 'ON';
      color = '#15803d';
      break;
    case 'BREAKING':
      text = '...';
      color = '#0284c7';
      break;
    case 'PAUSED_CAPTCHA':
      text = '!';
      color = '#d97706';
      break;
    case 'STOPPED_RATE_LIMITED':
      text = '!';
      color = '#dc2626';
      break;
    default:
      text = '';
      break;
  }

  const target = typeof tabId === 'number' ? { tabId } : {};
  void browser.action.setBadgeText({ text, ...target }).catch(() => undefined);
  if (text && browser.action.setBadgeBackgroundColor) {
    void browser.action.setBadgeBackgroundColor({ color, ...target }).catch(() => undefined);
  }
}

async function buildFallbackNonTikTokSnapshot(url = ''): Promise<CleanerSnapshot> {
  const [config, target, favoritesScope, recentLogs] = await Promise.all([
    repository.getSettings(),
    repository.getActiveTarget(),
    repository.getFavoritesScope(),
    repository.getLogs(50),
  ]);

  return {
    state: 'IDLE',
    target,
    favoritesScope,
    config,
    stats: createEmptySessionStats(null),
    breakInfo: null,
    pageStatus: {
      isTikTokTab: false,
      isLoggedIn: false,
      isOnTargetTab: false,
      isVideoModalOpen: false,
      url,
      availableCollections: [],
      activeCollection: null,
      isRepostTabHidden: false,
    },
    errorCode: null,
    errorMessage: null,
    recentLogs,
    updatedAt: Date.now(),
  };
}

async function forwardCommandToActiveTab(command: RuntimeCommand): Promise<RuntimeResponse> {
  if (command.type === 'UPDATE_CONFIG') {
    await repository.saveSettings(command.config);
  } else if (command.type === 'SET_TARGET') {
    await repository.saveActiveTarget(command.target);
  } else if (command.type === 'SET_FAVORITES_SCOPE') {
    await repository.saveFavoritesScope(command.scope);
  }

  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const activeTab = tabs[0];
  const tabUrl = activeTab?.url ?? '';

  if (!activeTab?.id || !isTikTokUrl(tabUrl)) {
    const fallback = await buildFallbackNonTikTokSnapshot(tabUrl);
    updateToolbarBadge('IDLE', 0, activeTab?.id);
    return { ok: true, data: fallback };
  }

  const envelope: ContentCommandEnvelope = {
    channel: MESSAGE_CHANNELS.CONTENT_COMMAND,
    command,
  };

  try {
    const response = (await browser.tabs.sendMessage(activeTab.id, envelope)) as
      RuntimeResponse | undefined;

    if (response?.ok) {
      updateToolbarBadge(response.data.state, response.data.stats.removed, activeTab.id);
      void syncTabAutoMute(response.data, activeTab.id);
      return response;
    }

    return (
      response ?? {
        ok: false,
        error: 'Content script did not respond. Please reload the TikTok tab.',
      }
    );
  } catch {
    return {
      ok: false,
      error: 'Could not connect to TikTok tab. Please refresh tiktok.com and try again.',
    };
  }
}

async function detachActiveTikTokTabToMiniWindow(): Promise<RuntimeResponse<boolean>> {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const activeTab = tabs[0];
  const tabUrl = activeTab?.url ?? '';

  if (!activeTab?.id || !isTikTokUrl(tabUrl)) {
    return { ok: false, error: 'Active tab is not tiktok.com.' };
  }

  try {
    const windowTabs =
      typeof activeTab.windowId === 'number'
        ? await browser.tabs.query({ windowId: activeTab.windowId })
        : [];

    if (windowTabs.length > 1) {
      await browser.windows.create({
        tabId: activeTab.id,
        type: 'normal',
        width: 560,
        height: 740,
        focused: true,
      });
    } else if (typeof activeTab.windowId === 'number') {
      await browser.windows.update(activeTab.windowId, {
        width: 560,
        height: 740,
        state: 'normal',
      });
    }

    return { ok: true, data: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not open mini window.',
    };
  }
}

function notifyPanelTabChanged(): void {
  const envelope: TabChangedEnvelope = { channel: MESSAGE_CHANNELS.TAB_CHANGED };
  void browser.runtime.sendMessage(envelope).catch(() => undefined);
}

export default defineBackground(() => {
  if (browser.sidePanel?.setPanelBehavior) {
    void browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  }

  browser.runtime.onMessage.addListener((message: unknown, sender) => {
    if (isPanelCommandEnvelope(message)) {
      return forwardCommandToActiveTab(message.command);
    }
    if (isDetachWindowEnvelope(message)) {
      return detachActiveTikTokTabToMiniWindow();
    }
    if (isRuntimeEventEnvelope(message) && message.event.type === 'STATE_SNAPSHOT') {
      const snapshot = message.event.snapshot;
      updateToolbarBadge(snapshot.state, snapshot.stats.removed, sender.tab?.id);
      void syncTabAutoMute(snapshot, sender.tab?.id);
    }
    return undefined;
  });

  browser.tabs.onActivated.addListener(() => notifyPanelTabChanged());
  browser.tabs.onUpdated.addListener((_tabId, changeInfo) => {
    if (changeInfo.status === 'complete' || typeof changeInfo.url === 'string') {
      notifyPanelTabChanged();
    }
  });
  browser.tabs.onRemoved.addListener((tabId) => {
    autoMutedTabs.delete(tabId);
  });
});
