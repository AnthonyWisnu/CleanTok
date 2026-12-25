import {
  DEFAULT_PRESET_ID,
  getPresetConfig,
  sanitizeFavoritesScope,
  sanitizeSafetyConfig,
  type ActionLogEntry,
  type CleanerTargetType,
  type FavoritesScope,
  type ItemActionStatus,
  type LanguageCode,
  type SafetyConfig,
} from '../core';
import {
  MAX_STORED_LOGS,
  STORAGE_KEYS,
  createBrowserStorageAdapter,
  createEmptyLifetimeStats,
  createEmptyTargetCounter,
  formatLocalDateKey,
  type LifetimeStats,
  type StorageAdapter,
  type TargetLifetimeCounter,
  type ThemeMode,
} from './keys';

export interface StorageRepositoryOptions {
  adapter?: StorageAdapter;
  now?: () => Date;
  maxLogs?: number;
}

function isCleanerTarget(value: unknown): value is CleanerTargetType {
  return value === 'liked_videos' || value === 'favorites' || value === 'reposts';
}

function sanitizeCounter(raw: Partial<TargetLifetimeCounter> | undefined): TargetLifetimeCounter {
  return {
    removed: typeof raw?.removed === 'number' ? raw.removed : 0,
    skipped: typeof raw?.skipped === 'number' ? raw.skipped : 0,
    failed: typeof raw?.failed === 'number' ? raw.failed : 0,
  };
}

export class StorageRepository {
  private readonly adapter: StorageAdapter;
  private readonly now: () => Date;
  private readonly maxLogs: number;

  constructor(options: StorageRepositoryOptions = {}) {
    this.adapter = options.adapter ?? createBrowserStorageAdapter();
    this.now = options.now ?? (() => new Date());
    this.maxLogs = options.maxLogs ?? MAX_STORED_LOGS;
  }

  async getSettings(): Promise<SafetyConfig> {
    const raw = await this.adapter.get<Partial<SafetyConfig>>(STORAGE_KEYS.SETTINGS);
    return raw ? sanitizeSafetyConfig(raw) : getPresetConfig(DEFAULT_PRESET_ID);
  }

  async saveSettings(config: Partial<SafetyConfig>): Promise<SafetyConfig> {
    const current = await this.getSettings();
    const merged: Partial<SafetyConfig> =
      config.preset === 'ultra_safe' || config.preset === 'balanced'
        ? {
            quietMode: current.quietMode,
            batchCooldownEnabled: current.batchCooldownEnabled,
            batchCooldownMinMs: current.batchCooldownMinMs,
            batchCooldownMaxMs: current.batchCooldownMaxMs,
            maxBatches: current.maxBatches,
            whitelist: [...current.whitelist],
            ...config,
          }
        : { ...current, ...config };
    const sanitized = sanitizeSafetyConfig(merged);
    await this.adapter.set(STORAGE_KEYS.SETTINGS, sanitized);
    return sanitized;
  }

  async getActiveTarget(): Promise<CleanerTargetType> {
    const raw = await this.adapter.get<unknown>(STORAGE_KEYS.ACTIVE_TARGET);
    return isCleanerTarget(raw) ? raw : 'liked_videos';
  }

  async saveActiveTarget(target: CleanerTargetType): Promise<CleanerTargetType> {
    await this.adapter.set(STORAGE_KEYS.ACTIVE_TARGET, target);
    return target;
  }

  async getFavoritesScope(): Promise<FavoritesScope> {
    const raw = await this.adapter.get<unknown>(STORAGE_KEYS.FAVORITES_SCOPE);
    return sanitizeFavoritesScope(raw);
  }

  async saveFavoritesScope(scope: FavoritesScope): Promise<FavoritesScope> {
    const sanitized = sanitizeFavoritesScope(scope);
    await this.adapter.set(STORAGE_KEYS.FAVORITES_SCOPE, sanitized);
    return sanitized;
  }

  async getLanguage(): Promise<LanguageCode | null> {
    const raw = await this.adapter.get<unknown>(STORAGE_KEYS.LANGUAGE);
    return raw === 'id' || raw === 'en' ? raw : null;
  }

  async saveLanguage(lang: LanguageCode): Promise<void> {
    await this.adapter.set(STORAGE_KEYS.LANGUAGE, lang);
  }

  async getTheme(): Promise<ThemeMode | null> {
    const raw = await this.adapter.get<unknown>(STORAGE_KEYS.THEME);
    return raw === 'light' || raw === 'dark' ? raw : null;
  }

  async saveTheme(theme: ThemeMode): Promise<void> {
    await this.adapter.set(STORAGE_KEYS.THEME, theme);
  }

  async getLifetimeStats(): Promise<LifetimeStats> {
    const todayKey = formatLocalDateKey(this.now());
    const raw = await this.adapter.get<Partial<LifetimeStats>>(STORAGE_KEYS.LIFETIME_STATS);
    if (!raw) {
      return createEmptyLifetimeStats(this.now());
    }

    const isSameDay = raw.todayDateKey === todayKey;
    const rawByTarget = raw.byTarget;
    const rawTodayByTarget = raw.todayByTarget;

    return {
      totalRemoved: typeof raw.totalRemoved === 'number' ? raw.totalRemoved : 0,
      totalSkipped: typeof raw.totalSkipped === 'number' ? raw.totalSkipped : 0,
      totalFailed: typeof raw.totalFailed === 'number' ? raw.totalFailed : 0,
      todayDateKey: todayKey,
      todayRemoved: isSameDay && typeof raw.todayRemoved === 'number' ? raw.todayRemoved : 0,
      byTarget: {
        liked_videos: sanitizeCounter(rawByTarget?.liked_videos),
        favorites: sanitizeCounter(rawByTarget?.favorites),
        reposts: sanitizeCounter(rawByTarget?.reposts),
      },
      todayByTarget: {
        liked_videos:
          isSameDay && typeof rawTodayByTarget?.liked_videos === 'number'
            ? rawTodayByTarget.liked_videos
            : 0,
        favorites:
          isSameDay && typeof rawTodayByTarget?.favorites === 'number'
            ? rawTodayByTarget.favorites
            : 0,
        reposts:
          isSameDay && typeof rawTodayByTarget?.reposts === 'number' ? rawTodayByTarget.reposts : 0,
      },
      lastSessionAt: typeof raw.lastSessionAt === 'number' ? raw.lastSessionAt : null,
    };
  }

  async recordActionOutcome(
    status: ItemActionStatus,
    target: CleanerTargetType = 'liked_videos',
  ): Promise<LifetimeStats> {
    const stats = await this.getLifetimeStats();
    stats.lastSessionAt = this.now().getTime();
    const bucket = stats.byTarget[target] ?? createEmptyTargetCounter();

    if (status === 'removed') {
      stats.totalRemoved += 1;
      stats.todayRemoved += 1;
      bucket.removed += 1;
      stats.todayByTarget[target] = (stats.todayByTarget[target] ?? 0) + 1;
    } else if (
      status === 'skipped_whitelisted' ||
      status === 'skipped_already_clean' ||
      status === 'skipped_unknown_state' ||
      status === 'skipped_missing'
    ) {
      stats.totalSkipped += 1;
      bucket.skipped += 1;
    } else {
      stats.totalFailed += 1;
      bucket.failed += 1;
    }

    stats.byTarget[target] = bucket;
    await this.adapter.set(STORAGE_KEYS.LIFETIME_STATS, stats);
    return stats;
  }

  async getLogs(limit?: number): Promise<ActionLogEntry[]> {
    const raw = await this.adapter.get<ActionLogEntry[]>(STORAGE_KEYS.LOGS);
    const list = Array.isArray(raw) ? raw : [];
    return typeof limit === 'number' && limit >= 0 ? list.slice(0, limit) : list;
  }

  async appendLog(entry: ActionLogEntry): Promise<ActionLogEntry[]> {
    const existing = await this.getLogs();
    const next = [entry, ...existing].slice(0, this.maxLogs);
    await this.adapter.set(STORAGE_KEYS.LOGS, next);
    return next;
  }

  async clearLogs(): Promise<void> {
    await this.adapter.remove(STORAGE_KEYS.LOGS);
  }

  async clearHistoryAndStats(): Promise<void> {
    await this.adapter.remove([STORAGE_KEYS.LOGS, STORAGE_KEYS.LIFETIME_STATS]);
  }

  async clearAllData(): Promise<void> {
    await this.adapter.remove(Object.values(STORAGE_KEYS));
  }
}
