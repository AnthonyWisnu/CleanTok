import { browser } from 'wxt/browser';
import type { CleanerSnapshot, RuntimeCommand, RuntimeResponse } from '../../core';
import {
  MESSAGE_CHANNELS,
  isRuntimeEventEnvelope,
  isTabChangedEnvelope,
  type DetachWindowEnvelope,
  type PanelCommandEnvelope,
} from '../../runtime';

export interface RuntimeClient {
  sendCommand(command: RuntimeCommand): Promise<RuntimeResponse<CleanerSnapshot>>;
  openTikTokTab(url?: string): Promise<void>;
  detachToMiniWindow(): Promise<RuntimeResponse<boolean>>;
  subscribe(onSnapshot: (snapshot: CleanerSnapshot) => void, onTabChanged: () => void): () => void;
}

export function createBrowserRuntimeClient(): RuntimeClient {
  return {
    async sendCommand(command: RuntimeCommand): Promise<RuntimeResponse<CleanerSnapshot>> {
      const envelope: PanelCommandEnvelope = {
        channel: MESSAGE_CHANNELS.PANEL_COMMAND,
        command,
      };
      try {
        const response = (await browser.runtime.sendMessage(envelope)) as
          RuntimeResponse<CleanerSnapshot> | undefined;
        return (
          response ?? {
            ok: false,
            error: 'No response from background service worker.',
          }
        );
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : 'Failed to reach background worker.',
        };
      }
    },

    async openTikTokTab(url = 'https://www.tiktok.com/'): Promise<void> {
      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      const activeTab = tabs[0];
      if (activeTab?.id && activeTab.url?.startsWith('chrome://newtab')) {
        await browser.tabs.update(activeTab.id, { url });
        return;
      }
      await browser.tabs.create({ url });
    },

    async detachToMiniWindow(): Promise<RuntimeResponse<boolean>> {
      const envelope: DetachWindowEnvelope = {
        channel: MESSAGE_CHANNELS.DETACH_WINDOW,
      };
      try {
        const response = (await browser.runtime.sendMessage(envelope)) as
          RuntimeResponse<boolean> | undefined;
        return (
          response ?? {
            ok: false,
            error: 'Could not detach TikTok tab to mini window.',
          }
        );
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : 'Could not open mini window.',
        };
      }
    },

    subscribe(
      onSnapshot: (snapshot: CleanerSnapshot) => void,
      onTabChanged: () => void,
    ): () => void {
      const listener = (message: unknown): void => {
        if (isRuntimeEventEnvelope(message) && message.event.type === 'STATE_SNAPSHOT') {
          onSnapshot(message.event.snapshot);
        } else if (isTabChangedEnvelope(message)) {
          onTabChanged();
        }
      };

      browser.runtime.onMessage.addListener(listener);
      return () => {
        browser.runtime.onMessage.removeListener(listener);
      };
    },
  };
}
