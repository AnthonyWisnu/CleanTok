import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  isActiveState,
  normalizeCreatorHandle,
  type ActionLogEntry,
  type CleanerSnapshot,
  type CleanerTargetType,
  type FavoritesScope,
  type RuntimeCommand,
  type SafetyConfig,
} from '../../core';
import {
  StorageRepository,
  buildExportFilename,
  createEmptyLifetimeStats,
  formatLogsAsCsv,
  formatLogsAsJson,
  triggerBrowserDownload,
  type LifetimeStats,
} from '../../storage';
import { createBrowserRuntimeClient } from '../services/runtimeClient';
import type {
  SidePanelController,
  UseSidePanelControllerOptions,
  WhitelistAddResult,
} from './types';
import { usePanelPreferences } from './usePanelPreferences';

export type {
  DownloadHandler,
  SidePanelController,
  UseSidePanelControllerOptions,
  WhitelistAddResult,
} from './types';

export function useSidePanelController(
  options: UseSidePanelControllerOptions = {},
): SidePanelController {
  const client = useMemo(() => options.client ?? createBrowserRuntimeClient(), [options.client]);
  const repository = useMemo(
    () => options.repository ?? new StorageRepository(),
    [options.repository],
  );
  const onDownload = options.onDownload ?? triggerBrowserDownload;
  const { language, theme, t, setLanguage, toggleTheme } = usePanelPreferences(repository);

  const [snapshot, setSnapshot] = useState<CleanerSnapshot | null>(null);
  const [lifetimeStats, setLifetimeStats] = useState<LifetimeStats>(() =>
    createEmptyLifetimeStats(),
  );
  const [storedLogs, setStoredLogs] = useState<ActionLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [miniWindowFeedback, setMiniWindowFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const snapshotRef = useRef<CleanerSnapshot | null>(null);
  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  const refreshPersistence = useCallback(async () => {
    const [stats, historyLogs] = await Promise.all([
      repository.getLifetimeStats(),
      repository.getLogs(),
    ]);
    setLifetimeStats(stats);
    setStoredLogs(historyLogs);
  }, [repository]);

  const dispatchCommand = useCallback(
    async (command: RuntimeCommand): Promise<CleanerSnapshot | null> => {
      const response = await client.sendCommand(command);
      if (response.ok) {
        setSnapshot(response.data);
        setConnectionError(null);
        return response.data;
      }
      setConnectionError(response.error);
      return null;
    },
    [client],
  );

  useEffect(() => {
    let cancelled = false;

    void Promise.all([
      repository.getLifetimeStats(),
      repository.getLogs(),
      client.sendCommand({ type: 'GET_STATE' }),
    ])
      .then(([stats, historyLogs, response]) => {
        if (cancelled) {
          return;
        }
        setLifetimeStats(stats);
        setStoredLogs(historyLogs);
        if (response.ok) {
          setSnapshot(response.data);
          setConnectionError(null);
        } else {
          setConnectionError(response.error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    const unsubscribe = client.subscribe(
      (nextSnapshot) => {
        if (cancelled) {
          return;
        }
        setSnapshot(nextSnapshot);
        setConnectionError(null);
        void refreshPersistence();
      },
      () => {
        if (cancelled) {
          return;
        }
        const current = snapshotRef.current;
        if (!current || !isActiveState(current.state)) {
          void dispatchCommand({ type: 'CHECK_PAGE_CONTEXT' });
        }
      },
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [client, dispatchCommand, refreshPersistence, repository]);

  const logs = useMemo(
    () => (storedLogs.length > 0 ? storedLogs : (snapshot?.recentLogs ?? [])),
    [snapshot?.recentLogs, storedLogs],
  );

  const start = useCallback(async () => {
    const cur = snapshotRef.current;
    await dispatchCommand({
      type: 'START',
      target: cur?.target,
      favoritesScope: cur?.favoritesScope,
      config: cur?.config,
    });
  }, [dispatchCommand]);

  const pause = useCallback(async () => {
    await dispatchCommand({ type: 'PAUSE' });
  }, [dispatchCommand]);

  const resume = useCallback(async () => {
    await dispatchCommand({ type: 'RESUME' });
  }, [dispatchCommand]);

  const stop = useCallback(async () => {
    await dispatchCommand({ type: 'STOP' });
  }, [dispatchCommand]);

  const reset = useCallback(async () => {
    await dispatchCommand({ type: 'RESET' });
  }, [dispatchCommand]);

  const setTarget = useCallback(
    async (target: CleanerTargetType) => {
      await dispatchCommand({ type: 'SET_TARGET', target });
    },
    [dispatchCommand],
  );

  const setFavoritesScope = useCallback(
    async (scope: FavoritesScope) => {
      await dispatchCommand({ type: 'SET_FAVORITES_SCOPE', scope });
    },
    [dispatchCommand],
  );

  const scanCollections = useCallback(async () => {
    await dispatchCommand({ type: 'SCAN_COLLECTIONS' });
  }, [dispatchCommand]);

  const updateConfig = useCallback(
    async (patch: Partial<SafetyConfig>) => {
      await dispatchCommand({ type: 'UPDATE_CONFIG', config: patch });
    },
    [dispatchCommand],
  );

  const addWhitelistHandle = useCallback(
    async (raw: string): Promise<WhitelistAddResult> => {
      const normalized = normalizeCreatorHandle(raw);
      if (!normalized) {
        return 'invalid';
      }
      const existing = snapshotRef.current?.config.whitelist ?? [];
      if (existing.includes(normalized)) {
        return 'duplicate';
      }
      await dispatchCommand({
        type: 'UPDATE_CONFIG',
        config: { whitelist: [...existing, normalized] },
      });
      return 'ok';
    },
    [dispatchCommand],
  );

  const removeWhitelistHandle = useCallback(
    async (handle: string) => {
      const existing = snapshotRef.current?.config.whitelist ?? [];
      await dispatchCommand({
        type: 'UPDATE_CONFIG',
        config: { whitelist: existing.filter((item) => item !== handle) },
      });
    },
    [dispatchCommand],
  );

  const navigateToTarget = useCallback(
    async (overrideScope?: FavoritesScope) => {
      const cur = snapshotRef.current;
      if (!cur) {
        return;
      }
      const fallback = cur.pageStatus.activeCollection ?? cur.pageStatus.availableCollections?.[0];
      const resolvedScope: FavoritesScope =
        overrideScope ??
        (cur.target === 'favorites' &&
        cur.favoritesScope.mode === 'collection' &&
        !cur.favoritesScope.collectionUrl &&
        fallback
          ? {
              mode: 'collection',
              collectionId: fallback.id,
              collectionName: fallback.name,
              collectionUrl: fallback.url,
            }
          : cur.favoritesScope);
      await dispatchCommand({
        type: 'NAVIGATE_TO_TARGET',
        target: cur.target,
        favoritesScope: resolvedScope,
      });
    },
    [dispatchCommand],
  );

  const recheckPage = useCallback(async () => {
    setLoading(true);
    await dispatchCommand({ type: 'CHECK_PAGE_CONTEXT' });
    await refreshPersistence();
    setLoading(false);
  }, [dispatchCommand, refreshPersistence]);

  const openTikTok = useCallback(async () => {
    await client.openTikTokTab('https://www.tiktok.com/');
  }, [client]);

  const detachMiniWindow = useCallback(async () => {
    const res = await client.detachToMiniWindow();
    setMiniWindowFeedback(
      res.ok
        ? { ok: true, message: t.quietMode.miniWindowSuccess }
        : { ok: false, message: res.error },
    );
  }, [client, t.quietMode.miniWindowSuccess]);

  const exportLogs = useCallback(
    (format: 'csv' | 'json', entries: readonly ActionLogEntry[]) => {
      const filename = buildExportFilename(format);
      if (format === 'csv') {
        onDownload(formatLogsAsCsv(entries), filename, 'text/csv;charset=utf-8;');
      } else {
        onDownload(formatLogsAsJson(entries), filename, 'application/json;charset=utf-8;');
      }
    },
    [onDownload],
  );

  const clearLocalData = useCallback(async () => {
    await repository.clearHistoryAndStats();
    await refreshPersistence();
    await dispatchCommand({ type: 'RESET' });
  }, [dispatchCommand, refreshPersistence, repository]);

  return {
    snapshot,
    lifetimeStats,
    logs,
    language,
    theme,
    t,
    loading,
    connectionError,
    miniWindowFeedback,
    start,
    pause,
    resume,
    stop,
    reset,
    setTarget,
    setFavoritesScope,
    scanCollections,
    updateConfig,
    addWhitelistHandle,
    removeWhitelistHandle,
    navigateToTarget,
    recheckPage,
    openTikTok,
    detachMiniWindow,
    setLanguage,
    toggleTheme,
    exportLogs,
    clearLocalData,
  };
}
