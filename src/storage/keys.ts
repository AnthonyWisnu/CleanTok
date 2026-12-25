import { browser } from 'wxt/browser';
import type { CleanerTargetType } from '../core';

export const STORAGE_KEYS = {
  SETTINGS: 'cleantok:settings',
  ACTIVE_TARGET: 'cleantok:active_target',
  FAVORITES_SCOPE: 'cleantok:favorites_scope',
  LANGUAGE: 'cleantok:language',
  THEME: 'cleantok:theme',
  LIFETIME_STATS: 'cleantok:lifetime_stats',
  LOGS: 'cleantok:logs',
} as const;

export type ThemeMode = 'light' | 'dark';

export const MAX_STORED_LOGS = 5000;

export interface TargetLifetimeCounter {
  removed: number;
  skipped: number;
  failed: number;
}

export interface LifetimeStats {
  totalRemoved: number;
  totalSkipped: number;
  totalFailed: number;
  todayDateKey: string;
  todayRemoved: number;
  byTarget: Record<CleanerTargetType, TargetLifetimeCounter>;
  todayByTarget: Record<CleanerTargetType, number>;
  lastSessionAt: number | null;
}

export interface StorageAdapter {
  get<T = unknown>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

export function formatLocalDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyTargetCounter(): TargetLifetimeCounter {
  return { removed: 0, skipped: 0, failed: 0 };
}

export function createEmptyLifetimeStats(now: Date = new Date()): LifetimeStats {
  return {
    totalRemoved: 0,
    totalSkipped: 0,
    totalFailed: 0,
    todayDateKey: formatLocalDateKey(now),
    todayRemoved: 0,
    byTarget: {
      liked_videos: createEmptyTargetCounter(),
      favorites: createEmptyTargetCounter(),
      reposts: createEmptyTargetCounter(),
    },
    todayByTarget: {
      liked_videos: 0,
      favorites: 0,
      reposts: 0,
    },
    lastSessionAt: null,
  };
}

export function createBrowserStorageAdapter(): StorageAdapter {
  return {
    async get<T = unknown>(key: string): Promise<T | undefined> {
      const result = await browser.storage.local.get(key);
      return result[key] as T | undefined;
    },
    async set(key: string, value: unknown): Promise<void> {
      await browser.storage.local.set({ [key]: value });
    },
    async remove(keys: string | string[]): Promise<void> {
      await browser.storage.local.remove(keys);
    },
  };
}

export function createMemoryStorageAdapter(initial: Record<string, unknown> = {}): StorageAdapter {
  const store = new Map<string, unknown>(Object.entries(initial));
  return {
    async get<T = unknown>(key: string): Promise<T | undefined> {
      const val = store.get(key);
      return val === undefined ? undefined : (structuredClone(val) as T);
    },
    async set(key: string, value: unknown): Promise<void> {
      store.set(key, structuredClone(value));
    },
    async remove(keys: string | string[]): Promise<void> {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const key of list) {
        store.delete(key);
      }
    },
  };
}
