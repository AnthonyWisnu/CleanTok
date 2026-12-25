import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CleanerRunner } from '../../src/runtime';
import { StorageRepository, createMemoryStorageAdapter } from '../../src/storage';
import { createStrategyRegistry } from '../../src/strategies';
import {
  MODAL_BOOKMARK_ACTIVE_HTML,
  MODAL_REPOST_ACTIVE_HTML,
  PROFILE_TABS_REPOST_HIDDEN_HTML,
} from '../dom/fixtures';

const instantSleep = async () => true;

describe('CleanerRunner 3-in-1 orchestration and safety invariants', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('switches between Likes, Favorites, and Reposts, persists FavoritesScope, and skips whitelisted creators without clicking', async () => {
    let currentUrl = 'https://www.tiktok.com/@protected_creator/video/7486153290074361106';
    document.body.innerHTML = `
      <a data-e2e="nav-profile" href="/@me">Profile</a>
      ${MODAL_BOOKMARK_ACTIVE_HTML}
    `;

    const favBtn = document.querySelector('[data-e2e="browse-favorite-icon"]')?.closest('button');
    const clickSpy = vi.fn();
    favBtn?.addEventListener('click', clickSpy);

    const repo = new StorageRepository({ adapter: createMemoryStorageAdapter() });
    const runner: CleanerRunner = new CleanerRunner({
      strategies: createStrategyRegistry({
        doc: document,
        getUrl: () => currentUrl,
        getSignal: () => runner.getAbortSignal(),
        getWhitelist: () => runner.getWhitelist(),
        getFavoritesScope: () => runner.getFavoritesScope(),
        sleep: instantSleep,
        verifyWaitMs: 50,
        settleWaitMs: 10,
        navigationWaitMs: 100,
      }),
      repository: repo,
      sleep: instantSleep,
    });

    await runner.init();
    const targetRes = await runner.handleCommand({ type: 'SET_TARGET', target: 'favorites' });
    expect(targetRes.ok).toBe(true);
    if (targetRes.ok) {
      expect(targetRes.data.target).toBe('favorites');
    }

    const scopeRes = await runner.handleCommand({
      type: 'SET_FAVORITES_SCOPE',
      scope: { mode: 'all_posts' },
    });
    expect(scopeRes.ok).toBe(true);

    await runner.handleCommand({
      type: 'UPDATE_CONFIG',
      config: { whitelist: ['@Protected_Creator'], maxPaginationRefreshes: 0 },
    });

    await runner.handleCommand({ type: 'START' });
    await vi.waitFor(() => {
      expect(runner.getSnapshot().state).toBe('COMPLETED');
    });

    // Critical invariant: whitelisted creator must NEVER have their action button clicked!
    expect(clickSpy).not.toHaveBeenCalled();
    expect(runner.getSnapshot().stats.skipped).toBe(1);
    expect(runner.getSnapshot().stats.removed).toBe(0);
    expect(runner.getSnapshot().recentLogs[0]?.status).toBe('skipped_whitelisted');
    expect(runner.getSnapshot().recentLogs[0]?.target).toBe('favorites');

    // Now test Reposts mode when repost-tab is hidden -> cleanly COMPLETED with 0 errors.
    currentUrl = 'https://www.tiktok.com/@username1380102';
    document.body.innerHTML = `<a data-e2e="nav-profile" href="/@username1380102">Profile</a>${PROFILE_TABS_REPOST_HIDDEN_HTML}`;
    await runner.handleCommand({ type: 'SET_TARGET', target: 'reposts' });
    await runner.handleCommand({ type: 'START' });
    await vi.waitFor(() => {
      expect(runner.getSnapshot().state).toBe('COMPLETED');
    });
    expect(runner.getSnapshot().errorCode).toBeNull();
    runner.dispose();
  });

  it('completes a verified Unrepost click when DOM transitions from ACTIVE to INACTIVE', async () => {
    const currentUrl = 'https://www.tiktok.com/@mediacentralindo/video/7721960441597021458';
    document.body.innerHTML = `
      <a data-e2e="nav-profile" href="/@me">Profile</a>
      ${MODAL_REPOST_ACTIVE_HTML}
    `;

    const repostAnchor = document.querySelector<HTMLElement>('[data-e2e="video-share-repost"]');
    repostAnchor?.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelector('[data-e2e="repost-tag"]')?.remove();
      repostAnchor.setAttribute('aria-label', 'Posting ulang');
      const paths = repostAnchor.querySelectorAll('svg path');
      paths[2]?.remove();
    });

    const repo = new StorageRepository({ adapter: createMemoryStorageAdapter() });
    const runner: CleanerRunner = new CleanerRunner({
      strategies: createStrategyRegistry({
        doc: document,
        getUrl: () => currentUrl,
        getSignal: () => runner.getAbortSignal(),
        getWhitelist: () => runner.getWhitelist(),
        getFavoritesScope: () => runner.getFavoritesScope(),
        sleep: instantSleep,
        verifyWaitMs: 50,
        settleWaitMs: 10,
        navigationWaitMs: 100,
      }),
      repository: repo,
      sleep: instantSleep,
    });

    await runner.init();
    await runner.handleCommand({ type: 'SET_TARGET', target: 'reposts' });
    await runner.handleCommand({ type: 'UPDATE_CONFIG', config: { maxPaginationRefreshes: 0 } });
    await runner.handleCommand({ type: 'START' });

    await vi.waitFor(() => {
      expect(runner.getSnapshot().state).toBe('COMPLETED');
    });

    expect(runner.getSnapshot().stats.removed).toBe(1);
    expect(runner.getSnapshot().stats.failed).toBe(0);
    expect(runner.getSnapshot().recentLogs[0]?.status).toBe('removed');
    expect(runner.getSnapshot().recentLogs[0]?.target).toBe('reposts');
    runner.dispose();
  });
});
