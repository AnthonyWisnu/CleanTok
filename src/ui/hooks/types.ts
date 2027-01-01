import type {
  ActionLogEntry,
  CleanerSnapshot,
  CleanerTargetType,
  FavoritesScope,
  LanguageCode,
  SafetyConfig,
} from '../../core';
import type { TranslationDictionary } from '../../i18n';
import type { LifetimeStats, StorageRepository, ThemeMode } from '../../storage';
import type { RuntimeClient } from '../services/runtimeClient';

export type DownloadHandler = (content: string, filename: string, mimeType: string) => void;
export type WhitelistAddResult = 'ok' | 'invalid' | 'duplicate';

export interface UseSidePanelControllerOptions {
  client?: RuntimeClient;
  repository?: StorageRepository;
  onDownload?: DownloadHandler;
}

export interface SidePanelController {
  snapshot: CleanerSnapshot | null;
  lifetimeStats: LifetimeStats;
  logs: ActionLogEntry[];
  language: LanguageCode;
  theme: ThemeMode;
  t: TranslationDictionary;
  loading: boolean;
  connectionError: string | null;
  miniWindowFeedback: { ok: boolean; message: string } | null;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  reset: () => Promise<void>;
  setTarget: (target: CleanerTargetType) => Promise<void>;
  setFavoritesScope: (scope: FavoritesScope) => Promise<void>;
  scanCollections: () => Promise<void>;
  updateConfig: (patch: Partial<SafetyConfig>) => Promise<void>;
  addWhitelistHandle: (raw: string) => Promise<WhitelistAddResult>;
  removeWhitelistHandle: (handle: string) => Promise<void>;
  navigateToTarget: (overrideScope?: FavoritesScope) => Promise<void>;
  recheckPage: () => Promise<void>;
  openTikTok: () => Promise<void>;
  detachMiniWindow: () => Promise<void>;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  toggleTheme: () => Promise<void>;
  exportLogs: (format: 'csv' | 'json', entries: readonly ActionLogEntry[]) => void;
  clearLocalData: () => Promise<void>;
}
