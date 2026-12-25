import {
  isActiveState,
  sanitizeFavoritesScope,
  type CleanerSnapshot,
  type CleanerState,
  type CleanerTargetType,
  type FavoritesScope,
  type RuntimeCommand,
  type RuntimeResponse,
  type SafetyConfig,
} from '../core';

export interface CommandRouterHost {
  getState(): CleanerState;
  getSnapshot(): CleanerSnapshot;
  setTarget(target: CleanerTargetType): Promise<void>;
  setFavoritesScope(scope: FavoritesScope): Promise<void>;
  updateConfig(config: Partial<SafetyConfig>): Promise<void>;
  navigateToTarget(): Promise<void>;
  startSession(): void;
  pauseSession(): void;
  resumeSession(): void;
  stopSession(): void;
  resetSession(): void;
  emitSnapshot(): void;
}

/**
 * Routes typed RuntimeCommands from the Side Panel into `CleanerRunner` actions while
 * enforcing state safety (blocking target/scope switches while a session is active).
 */
export async function routeRuntimeCommand(
  host: CommandRouterHost,
  command: RuntimeCommand,
): Promise<RuntimeResponse> {
  switch (command.type) {
    case 'GET_STATE':
    case 'CHECK_PAGE_CONTEXT':
    case 'SCAN_COLLECTIONS':
      return { ok: true, data: host.getSnapshot() };

    case 'SET_TARGET': {
      if (isActiveState(host.getState())) {
        return { ok: false, error: 'Stop or pause the active session before switching mode.' };
      }
      await host.setTarget(command.target);
      host.emitSnapshot();
      return { ok: true, data: host.getSnapshot() };
    }

    case 'SET_FAVORITES_SCOPE': {
      if (isActiveState(host.getState())) {
        return {
          ok: false,
          error: 'Stop or pause the active session before changing Favorites scope.',
        };
      }
      await host.setFavoritesScope(command.scope);
      host.emitSnapshot();
      return { ok: true, data: host.getSnapshot() };
    }

    case 'UPDATE_CONFIG': {
      await host.updateConfig(command.config);
      host.emitSnapshot();
      return { ok: true, data: host.getSnapshot() };
    }

    case 'NAVIGATE_TO_TARGET': {
      if (!isActiveState(host.getState())) {
        await host.setTarget(command.target);
        if (command.favoritesScope) {
          await host.setFavoritesScope(command.favoritesScope);
        }
      }
      await host.navigateToTarget();
      host.emitSnapshot();
      return { ok: true, data: host.getSnapshot() };
    }

    case 'START': {
      if (isActiveState(host.getState())) {
        return { ok: true, data: host.getSnapshot() };
      }
      if (command.target) {
        await host.setTarget(command.target);
      }
      if (command.favoritesScope) {
        await host.setFavoritesScope(sanitizeFavoritesScope(command.favoritesScope));
      }
      if (command.config) {
        await host.updateConfig(command.config);
      }
      host.startSession();
      return { ok: true, data: host.getSnapshot() };
    }

    case 'PAUSE':
      host.pauseSession();
      return { ok: true, data: host.getSnapshot() };

    case 'RESUME':
      host.resumeSession();
      return { ok: true, data: host.getSnapshot() };

    case 'STOP':
      host.stopSession();
      return { ok: true, data: host.getSnapshot() };

    case 'RESET':
      host.resetSession();
      return { ok: true, data: host.getSnapshot() };
  }
}
