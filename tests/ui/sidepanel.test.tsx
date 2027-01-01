import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../entrypoints/sidepanel/App';
import {
  createEmptySessionStats,
  getPresetConfig,
  sanitizeSafetyConfig,
  type ActionLogEntry,
  type CleanerSnapshot,
  type RuntimeCommand,
  type RuntimeResponse,
} from '../../src/core';
import { StorageRepository, createMemoryStorageAdapter } from '../../src/storage';
import type { RuntimeClient } from '../../src/ui';

function createBaseSnapshot(overrides: Partial<CleanerSnapshot> = {}): CleanerSnapshot {
  const base: CleanerSnapshot = {
    state: 'IDLE',
    target: 'liked_videos',
    favoritesScope: { mode: 'all_posts' },
    config: getPresetConfig('ultra_safe'),
    stats: createEmptySessionStats(null),
    breakInfo: null,
    pageStatus: {
      isTikTokTab: true,
      isLoggedIn: true,
      isOnTargetTab: true,
      isVideoModalOpen: false,
      url: 'https://www.tiktok.com/@tester',
      availableCollections: [
        {
          id: '7084614794250046235',
          name: 'JON',
          url: 'https://www.tiktok.com/@tester/collection/JON-7084614794250046235',
          itemCount: 1,
        },
      ],
      activeCollection: null,
      isRepostTabHidden: false,
    },
    errorCode: null,
    errorMessage: null,
    recentLogs: [],
    updatedAt: 1_766_600_000_000,
  };

  return {
    ...base,
    ...overrides,
    config: { ...base.config, ...(overrides.config ?? {}) },
    stats: { ...base.stats, ...(overrides.stats ?? {}) },
    pageStatus: { ...base.pageStatus, ...(overrides.pageStatus ?? {}) },
  };
}

interface MockHarness {
  client: RuntimeClient;
  repository: StorageRepository;
  commands: RuntimeCommand[];
  downloads: Array<{ content: string; filename: string; mimeType: string }>;
  pushSnapshot: (next: CleanerSnapshot) => void;
  setSnapshot: (next: CleanerSnapshot) => void;
  setFailNextCommand: (errorMessage: string | null) => void;
  openTikTokSpy: ReturnType<typeof vi.fn>;
  detachSpy: ReturnType<typeof vi.fn>;
}

function createHarness(
  initialSnapshot: CleanerSnapshot = createBaseSnapshot(),
  initialStorage: Record<string, unknown> = {},
): MockHarness {
  let current = initialSnapshot;
  let failMessage: string | null = null;
  let snapshotListener: ((s: CleanerSnapshot) => void) | null = null;

  const commands: RuntimeCommand[] = [];
  const downloads: Array<{ content: string; filename: string; mimeType: string }> = [];
  const openTikTokSpy = vi.fn(async () => undefined);
  const detachSpy = vi.fn(async (): Promise<RuntimeResponse<boolean>> => ({
    ok: true,
    data: true,
  }));

  const repository = new StorageRepository({
    adapter: createMemoryStorageAdapter({
      'cleantok:language': 'id',
      'cleantok:theme': 'light',
      ...initialStorage,
    }),
  });

  const client: RuntimeClient = {
    async sendCommand(command: RuntimeCommand): Promise<RuntimeResponse<CleanerSnapshot>> {
      commands.push(command);
      if (failMessage) {
        return { ok: false, error: failMessage };
      }

      if (command.type === 'SET_TARGET') {
        current = { ...current, target: command.target };
      } else if (command.type === 'SET_FAVORITES_SCOPE') {
        current = { ...current, favoritesScope: command.scope };
      } else if (command.type === 'UPDATE_CONFIG') {
        const merged =
          command.config.preset === 'ultra_safe' || command.config.preset === 'balanced'
            ? sanitizeSafetyConfig({
                quietMode: current.config.quietMode,
                batchCooldownEnabled: current.config.batchCooldownEnabled,
                whitelist: current.config.whitelist,
                ...command.config,
              })
            : sanitizeSafetyConfig({ ...current.config, ...command.config });
        current = { ...current, config: merged };
      } else if (command.type === 'START') {
        current = { ...current, state: 'RUNNING' };
      } else if (command.type === 'PAUSE') {
        current = { ...current, state: 'PAUSED_USER' };
      } else if (command.type === 'RESUME') {
        current = { ...current, state: 'RUNNING' };
      } else if (command.type === 'STOP' || command.type === 'RESET') {
        current = { ...current, state: 'IDLE', breakInfo: null, errorCode: null };
      }

      return { ok: true, data: current };
    },
    openTikTokTab: openTikTokSpy,
    detachToMiniWindow: detachSpy,
    subscribe(onSnapshot) {
      snapshotListener = onSnapshot;
      return () => {
        snapshotListener = null;
      };
    },
  };

  return {
    client,
    repository,
    commands,
    downloads,
    openTikTokSpy,
    detachSpy,
    setSnapshot(next: CleanerSnapshot) {
      current = next;
    },
    pushSnapshot(next: CleanerSnapshot) {
      current = next;
      act(() => {
        snapshotListener?.(next);
      });
    },
    setFailNextCommand(errorMessage: string | null) {
      failMessage = errorMessage;
    },
  };
}

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.lang = 'id';
});

describe('CleanTok Side Panel UI (Fase 5)', () => {
  it('supports bilingual ID/EN switching and Light/Dark theme persistence', async () => {
    const harness = createHarness();
    render(
      <App
        controllerOptions={{
          client: harness.client,
          repository: harness.repository,
          onDownload: (content, filename, mimeType) =>
            harness.downloads.push({ content, filename, mimeType }),
        }}
      />,
    );

    await screen.findByRole('button', { name: 'Mulai bersihkan' });
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('id');
      expect(document.documentElement.dataset.theme).toBe('light');
    });

    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    await screen.findByRole('button', { name: 'Start cleaning' });
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('en');
    });
    expect(await harness.repository.getLanguage()).toBe('en');

    const toDarkBtn = screen.getByRole('button', { name: 'Switch to dark mode' });
    fireEvent.click(toDarkBtn);
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
    expect(await harness.repository.getTheme()).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeInTheDocument();
  });

  it('switches 3-in-1 targets via click and keyboard arrows and displays Favorites collections', async () => {
    const harness = createHarness();
    const { container } = render(
      <App
        controllerOptions={{
          client: harness.client,
          repository: harness.repository,
        }}
      />,
    );

    await screen.findByRole('tab', { name: 'Disukai' });
    expect(container.querySelector('[data-target="liked_videos"]')).toBeInTheDocument();

    const likedTab = screen.getByRole('tab', { name: 'Disukai' });
    fireEvent.keyDown(likedTab, { key: 'ArrowRight' });

    await waitFor(() => {
      expect(container.querySelector('[data-target="favorites"]')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Semua Postingan' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Per Koleksi' }));
    await screen.findByText('JON');

    fireEvent.click(screen.getByRole('button', { name: 'Buka koleksi' }));
    expect(harness.commands.some((c) => c.type === 'NAVIGATE_TO_TARGET')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Muat ulang daftar' }));
    expect(harness.commands.some((c) => c.type === 'SCAN_COLLECTIONS')).toBe(true);

    fireEvent.click(screen.getByRole('tab', { name: 'Repost' }));
    await waitFor(() => {
      expect(container.querySelector('[data-target="reposts"]')).toBeInTheDocument();
    });
  });

  it('auto-selects the first detected collection and exposes Open collection when scope has no collectionId yet', async () => {
    const harness = createHarness(
      createBaseSnapshot({
        target: 'favorites',
        favoritesScope: { mode: 'collection' },
        pageStatus: {
          isTikTokTab: true,
          isLoggedIn: true,
          isOnTargetTab: false,
          isVideoModalOpen: false,
          url: 'https://www.tiktok.com/@tester',
          availableCollections: [
            {
              id: '7084614794250046235',
              name: 'JON',
              url: 'https://www.tiktok.com/@tester/collection/JON-7084614794250046235',
              itemCount: 1,
            },
          ],
          activeCollection: null,
          isRepostTabHidden: false,
        },
      }),
    );

    render(
      <App
        controllerOptions={{
          client: harness.client,
          repository: harness.repository,
        }}
      />,
    );

    const jonBtn = await screen.findByRole('button', { name: /JON/i });
    expect(jonBtn).toHaveAttribute('aria-pressed', 'true');

    const openBtn = screen.getByRole('button', { name: 'Buka koleksi' });
    fireEvent.click(openBtn);

    await waitFor(() => {
      const navCmd = harness.commands.find((c) => c.type === 'NAVIGATE_TO_TARGET');
      expect(navCmd).toEqual({
        type: 'NAVIGATE_TO_TARGET',
        target: 'favorites',
        favoritesScope: {
          mode: 'collection',
          collectionId: '7084614794250046235',
          collectionName: 'JON',
          collectionUrl: 'https://www.tiktok.com/@tester/collection/JON-7084614794250046235',
        },
      });
    });
  });

  it('shows connection error recovery and hides setup guide when page is ready', async () => {
    const harness = createHarness(
      createBaseSnapshot({
        pageStatus: {
          isTikTokTab: false,
          isLoggedIn: false,
          isOnTargetTab: false,
          isVideoModalOpen: false,
          url: 'https://example.com',
        },
      }),
    );
    harness.setFailNextCommand('Disconnected');

    render(
      <App
        controllerOptions={{
          client: harness.client,
          repository: harness.repository,
        }}
      />,
    );

    await screen.findByText('Belum terhubung ke tab TikTok');
    harness.setFailNextCommand(null);
    fireEvent.click(screen.getByRole('button', { name: 'Periksa ulang' }));

    await screen.findByText('Sebelum memulai');
    expect(screen.getByRole('button', { name: 'Mulai bersihkan' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Buka tiktok.com' }));
    expect(harness.openTikTokSpy).toHaveBeenCalledTimes(1);

    harness.pushSnapshot(createBaseSnapshot());
    await waitFor(() => {
      expect(screen.queryByText('Sebelum memulai')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Mulai bersihkan' })).toBeEnabled();
  });

  it('displays real-time ETA only during active/paused sessions and batch cooldown countdown', async () => {
    const harness = createHarness(
      createBaseSnapshot({
        config: { ...getPresetConfig('balanced'), batchCooldownEnabled: true },
      }),
    );

    render(
      <App
        controllerOptions={{
          client: harness.client,
          repository: harness.repository,
        }}
      />,
    );

    await screen.findByText('dari 1200 (Batch 1/4)');
    expect(screen.queryByText('Estimasi sisa sesi')).not.toBeInTheDocument();

    harness.pushSnapshot(
      createBaseSnapshot({
        state: 'RUNNING',
        config: { ...getPresetConfig('balanced'), batchCooldownEnabled: true },
        stats: {
          ...createEmptySessionStats(1000),
          removed: 1,
          currentBatch: 1,
          batchRemoved: 1,
          estimatedRemainingMs: null,
        },
      }),
    );
    expect(await screen.findByText('Menghitung laju nyata...')).toBeInTheDocument();

    harness.pushSnapshot(
      createBaseSnapshot({
        state: 'RUNNING',
        config: { ...getPresetConfig('balanced'), batchCooldownEnabled: true },
        stats: {
          ...createEmptySessionStats(1000),
          removed: 10,
          currentBatch: 1,
          batchRemoved: 10,
          averageItemMs: 3000,
          estimatedRemainingMs: 720_000,
        },
      }),
    );
    expect(await screen.findByText('~12 mnt')).toBeInTheDocument();

    harness.pushSnapshot(
      createBaseSnapshot({
        state: 'BREAKING',
        config: { ...getPresetConfig('balanced'), batchCooldownEnabled: true },
        breakInfo: {
          kind: 'batch_cooldown',
          completedBatch: 1,
          maxBatches: 4,
          startedAt: 1000,
          endsAt: 721_000,
          totalMs: 720_000,
          remainingMs: 720_000,
        },
      }),
    );
    expect(await screen.findByText('Istirahat antar-batch')).toBeInTheDocument();
    expect(screen.getByText('12:00')).toBeInTheDocument();
  });

  it('manages creator whitelist with validation, duplicate detection, and removal', async () => {
    const harness = createHarness();
    render(
      <App
        controllerOptions={{
          client: harness.client,
          repository: harness.repository,
        }}
      />,
    );

    const toggle = await screen.findByRole('button', { name: /Whitelist kreator/i });
    fireEvent.click(toggle);

    const input = screen.getByLabelText('Tambah username kreator yang dilindungi');
    const addBtn = screen.getByRole('button', { name: 'Tambah' });

    fireEvent.change(input, { target: { value: 'invalid handle!!' } });
    fireEvent.click(addBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent('Format username tidak valid');

    fireEvent.change(input, { target: { value: 'https://www.tiktok.com/@Teman.Dekat' } });
    fireEvent.click(addBtn);
    expect(await screen.findByText('@teman.dekat')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: '@teman.dekat' } });
    fireEvent.click(addBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent('sudah ada di whitelist');

    fireEvent.click(screen.getByRole('button', { name: 'Hapus dari whitelist: @teman.dekat' }));
    await waitFor(() => {
      expect(screen.queryByText('@teman.dekat')).not.toBeInTheDocument();
    });
  });

  it('supports custom safety pace warnings, quiet mode mini window, history filters, export, and Escape-cancel clear', async () => {
    const sampleLogs: ActionLogEntry[] = [
      {
        id: 'log-1',
        timestamp: 1_766_600_000_000,
        url: 'https://www.tiktok.com/@alice/video/100',
        author: '@alice',
        target: 'liked_videos',
        status: 'removed',
      },
      {
        id: 'log-2',
        timestamp: 1_766_600_005_000,
        url: 'https://www.tiktok.com/@bob/video/200',
        author: '@bob',
        target: 'favorites',
        status: 'skipped_whitelisted',
        note: 'Creator @bob is in whitelist.',
      },
    ];

    const harness = createHarness(createBaseSnapshot({ recentLogs: sampleLogs }), {
      'cleantok:logs': sampleLogs,
    });

    render(
      <App
        controllerOptions={{
          client: harness.client,
          repository: harness.repository,
          onDownload: (content, filename, mimeType) =>
            harness.downloads.push({ content, filename, mimeType }),
        }}
      />,
    );

    const customRadio = await screen.findByRole('radio', { name: /Kustom/i });
    fireEvent.click(customRadio);

    const minDelayInput = await screen.findByLabelText('Jeda minimum (detik)');
    fireEvent.change(minDelayInput, { target: { value: '1.5' } });
    expect(
      screen.getByText(/Jeda di bawah 2 detik meningkatkan risiko Captcha/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Terapkan pengaturan' }));
    expect(await screen.findByText('Pengaturan tersimpan.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pisahkan ke jendela mini' }));
    expect(await screen.findByText('Tab TikTok dipindahkan ke jendela mini.')).toBeInTheDocument();
    expect(harness.detachSpy).toHaveBeenCalledTimes(1);

    const historyToggle = screen.getByRole('button', { name: /Riwayat lokal \(2\)/i });
    fireEvent.click(historyToggle);

    expect(screen.getByText('@alice')).toBeInTheDocument();
    expect(screen.getByText('Creator @bob is in whitelist.')).toBeInTheDocument();

    const historySection = screen.getByRole('region', { name: 'Riwayat lokal' });
    fireEvent.click(within(historySection).getByRole('button', { name: 'Favorit' }));
    expect(screen.queryByText('@alice')).not.toBeInTheDocument();
    expect(screen.getByText('@bob')).toBeInTheDocument();

    fireEvent.click(within(historySection).getByRole('button', { name: 'Ekspor CSV' }));
    expect(harness.downloads).toHaveLength(1);
    expect(harness.downloads[0]?.filename).toMatch(/^cleantok-history-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(harness.downloads[0]?.content).toContain('skipped_whitelisted');

    fireEvent.click(within(historySection).getByRole('button', { name: 'Ekspor JSON' }));
    expect(harness.downloads).toHaveLength(2);
    expect(harness.downloads[1]?.content).toContain('"app": "CleanTok"');

    fireEvent.click(within(historySection).getByRole('button', { name: 'Repost' }));
    expect(screen.getByText('Belum ada catatan untuk filter fitur ini.')).toBeInTheDocument();

    const clearBtn = screen.getByRole('button', { name: 'Hapus data lokal' });
    fireEvent.click(clearBtn);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    const restoredClearBtn = screen.getByRole('button', { name: 'Hapus data lokal' });
    expect(document.activeElement).toBe(restoredClearBtn);

    fireEvent.click(restoredClearBtn);
    fireEvent.click(screen.getByRole('button', { name: 'Ya, hapus' }));
    await waitFor(async () => {
      expect(await harness.repository.getLogs()).toHaveLength(0);
    });
  });
});
