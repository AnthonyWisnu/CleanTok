import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEYS,
  StorageRepository,
  buildExportFilename,
  createMemoryStorageAdapter,
  formatLogsAsCsv,
  formatLogsAsJson,
} from '../../src/storage';

describe('CleanTok storage repository and RFC 4180 exporter', () => {
  it('uses cleantok:* keys, persists target/scope/whitelist, and tracks per-target stats', async () => {
    expect(STORAGE_KEYS.SETTINGS).toBe('cleantok:settings');
    expect(STORAGE_KEYS.LOGS).toBe('cleantok:logs');

    let currentDate = new Date('2026-12-26T09:00:00');
    const repo = new StorageRepository({
      adapter: createMemoryStorageAdapter(),
      now: () => currentDate,
      maxLogs: 3,
    });

    await repo.saveSettings({ whitelist: ['@CreatorA', 'creatorb'] });
    const afterPresetSwitch = await repo.saveSettings({ preset: 'balanced' });
    expect(afterPresetSwitch.whitelist).toEqual(['creatora', 'creatorb']);
    expect(afterPresetSwitch.sessionCap).toBe(300);

    await repo.saveActiveTarget('favorites');
    expect(await repo.getActiveTarget()).toBe('favorites');

    await repo.saveFavoritesScope({
      mode: 'collection',
      collectionId: '7084614794250046235',
      collectionName: 'JON',
    });
    expect(await repo.getFavoritesScope()).toEqual({
      mode: 'collection',
      collectionId: '7084614794250046235',
      collectionName: 'JON',
    });

    await repo.recordActionOutcome('removed', 'favorites');
    await repo.recordActionOutcome('skipped_whitelisted', 'favorites');
    await repo.recordActionOutcome('removed', 'reposts');

    const stats = await repo.getLifetimeStats();
    expect(stats.totalRemoved).toBe(2);
    expect(stats.totalSkipped).toBe(1);
    expect(stats.byTarget.favorites).toEqual({ removed: 1, skipped: 1, failed: 0 });
    expect(stats.byTarget.reposts).toEqual({ removed: 1, skipped: 0, failed: 0 });
    expect(stats.todayByTarget.favorites).toBe(1);

    // Next day resets today counters while preserving lifetime totals.
    currentDate = new Date('2026-12-27T09:00:00');
    const nextDayStats = await repo.getLifetimeStats();
    expect(nextDayStats.todayRemoved).toBe(0);
    expect(nextDayStats.todayByTarget.favorites).toBe(0);
    expect(nextDayStats.byTarget.favorites.removed).toBe(1);
  });

  it('exports CleanTok CSV with UTF-8 BOM, target column, and CWE-1236 formula neutralization', () => {
    const entries = [
      {
        id: '1',
        timestamp: Date.UTC(2026, 11, 26, 1, 0, 0),
        url: 'https://www.tiktok.com/@creator/video/123456',
        author: '=CMD()',
        target: 'favorites' as const,
        status: 'skipped_whitelisted' as const,
        note: 'Protected creator, "quoted"',
      },
    ];

    const csv = formatLogsAsCsv(entries);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=CMD()");
    expect(csv).toContain('skipped_whitelisted,favorites');
    expect(csv).toContain('"Protected creator, ""quoted"""');

    const json = JSON.parse(formatLogsAsJson(entries, new Date('2026-12-26T00:00:00Z')));
    expect(json.app).toBe('CleanTok');
    expect(json.count).toBe(1);
    expect(buildExportFilename('csv', new Date('2026-12-26T00:00:00'))).toBe(
      'cleantok-history-2026-12-26.csv',
    );
  });
});
