import {
  CleanerStateMachine,
  DEFAULT_FAVORITES_SCOPE,
  SafetyEngine,
  isActiveState,
  type BreakInfo,
  type CleanerErrorCode,
  type CleanerSnapshot,
  type CleanerTargetType,
  type ClockProvider,
  type FavoritesScope,
  type RandomProvider,
  type RuntimeCommand,
  type RuntimeResponse,
} from '../core';
import { abortableSleep, type QuietMediaGuard, type SleepFn } from '../dom';
import type { StorageRepository } from '../storage';
import type { CleanerStrategy } from '../strategies';
import { routeRuntimeCommand } from './command-router';
import { runSessionFlow, type LoopDriverHost } from './loop-driver';
import { SessionPersistence } from './session-persistence';

export interface CleanerRunnerDeps {
  strategies: Record<CleanerTargetType, CleanerStrategy>;
  repository: StorageRepository;
  mediaGuard?: QuietMediaGuard;
  onSnapshot?: (snapshot: CleanerSnapshot) => void;
  sleep?: SleepFn;
  now?: ClockProvider;
  random?: RandomProvider;
  breakTickMs?: number;
}

/**
 * Multi-strategy coordinator for CleanTok inside the active TikTok tab.
 * Owns FSM state, active 3-in-1 target, Favorites scope, whitelist config, and lifecycle control.
 */
export class CleanerRunner {
  private readonly strategies: Record<CleanerTargetType, CleanerStrategy>;
  private readonly repository: StorageRepository;
  private readonly mediaGuard?: QuietMediaGuard;
  private readonly fsm = new CleanerStateMachine('IDLE');
  private readonly safetyEngine: SafetyEngine;
  private readonly persistence: SessionPersistence;
  private readonly onSnapshot?: (snapshot: CleanerSnapshot) => void;
  private readonly sleep: SleepFn;
  private readonly now: ClockProvider;
  private readonly breakTickMs: number;

  private activeTarget: CleanerTargetType = 'liked_videos';
  private favoritesScope: FavoritesScope = { ...DEFAULT_FAVORITES_SCOPE };
  private activeBreak: BreakInfo | null = null;
  private errorCode: CleanerErrorCode | null = null;
  private errorMessage: string | null = null;

  private abortController: AbortController | null = null;
  private activeRunToken = 0;
  private initialized = false;
  private readonly removedPostKeys = new Set<string>();

  constructor(deps: CleanerRunnerDeps) {
    this.strategies = deps.strategies;
    this.repository = deps.repository;
    this.mediaGuard = deps.mediaGuard;
    this.onSnapshot = deps.onSnapshot;
    this.sleep = deps.sleep ?? abortableSleep;
    this.now = deps.now ?? Date.now;
    this.breakTickMs = deps.breakTickMs ?? 1000;
    this.safetyEngine = new SafetyEngine(undefined, { now: this.now, random: deps.random });
    this.persistence = new SessionPersistence(this.repository, this.now);
  }

  async init(): Promise<CleanerSnapshot> {
    if (!this.initialized) {
      const [settings, savedTarget, savedScope] = await Promise.all([
        this.repository.getSettings(),
        this.repository.getActiveTarget(),
        this.repository.getFavoritesScope(),
        this.persistence.loadInitialLogs(),
      ]);
      this.safetyEngine.updateConfig(settings);
      this.activeTarget = savedTarget;
      this.favoritesScope = savedScope;
      this.initialized = true;
    }
    const snapshot = this.getSnapshot();
    this.emitSnapshot(snapshot);
    return snapshot;
  }

  getAbortSignal(): AbortSignal | undefined {
    return this.abortController?.signal;
  }

  getWhitelist(): readonly string[] {
    return this.safetyEngine.getConfig().whitelist;
  }

  getFavoritesScope(): FavoritesScope {
    return { ...this.favoritesScope };
  }

  getActiveStrategy(): CleanerStrategy {
    return this.strategies[this.activeTarget];
  }

  getSnapshot(): CleanerSnapshot {
    const breakInfo = this.activeBreak
      ? {
          ...this.activeBreak,
          remainingMs: this.safetyEngine.computeRemainingBreakMs(this.activeBreak),
        }
      : null;

    return {
      state: this.fsm.getState(),
      target: this.activeTarget,
      favoritesScope: { ...this.favoritesScope },
      config: this.safetyEngine.getConfig(),
      stats: this.safetyEngine.getStats(),
      breakInfo,
      pageStatus: this.getActiveStrategy().inspectPageContext(),
      errorCode: this.errorCode,
      errorMessage: this.errorMessage,
      recentLogs: this.persistence.getRecentLogs(),
      updatedAt: this.now(),
    };
  }

  async handleCommand(command: RuntimeCommand): Promise<RuntimeResponse> {
    if (!this.initialized) {
      await this.init();
    }

    try {
      return await routeRuntimeCommand(
        {
          getState: () => this.fsm.getState(),
          getSnapshot: () => this.getSnapshot(),
          setTarget: async (target) => {
            this.activeTarget = await this.repository.saveActiveTarget(target);
            this.errorCode = null;
            this.errorMessage = null;
          },
          setFavoritesScope: async (scope) => {
            this.favoritesScope = await this.repository.saveFavoritesScope(scope);
            this.errorCode = null;
            this.errorMessage = null;
          },
          updateConfig: async (config) => {
            const updated = await this.repository.saveSettings(config);
            this.safetyEngine.updateConfig(updated);
          },
          navigateToTarget: async () => {
            await this.getActiveStrategy().navigateToTarget?.();
          },
          startSession: () => this.startNewSession(),
          pauseSession: () => this.pauseActiveSession(),
          resumeSession: () => this.resumeExistingSession(),
          stopSession: () => this.stopActiveSession(),
          resetSession: () => this.resetSessionState(),
          emitSnapshot: () => this.emitSnapshot(),
        },
        command,
      );
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Unexpected runner error.',
      };
    }
  }

  dispose(): void {
    this.cancelActiveLoop();
    this.mediaGuard?.deactivate();
    this.activeBreak = null;
  }

  private startNewSession(): void {
    this.cancelActiveLoop();
    this.activeBreak = null;
    this.errorCode = null;
    this.errorMessage = null;
    this.removedPostKeys.clear();
    this.safetyEngine.startSession();

    const transition = this.fsm.dispatch({ type: 'START_CHECK' });
    if (!transition.changed && transition.next !== 'CHECKING') {
      return;
    }

    const token = this.beginLoopToken();
    this.emitSnapshot();
    void runSessionFlow(this.createDriverHost(), token, true);
  }

  private pauseActiveSession(): void {
    if (!this.fsm.canDispatch({ type: 'PAUSE_BY_USER' })) {
      return;
    }
    this.cancelActiveLoop();
    this.activeBreak = null;
    this.fsm.dispatch({ type: 'PAUSE_BY_USER' });
    this.emitSnapshot();
  }

  private resumeExistingSession(): void {
    if (!this.fsm.canDispatch({ type: 'RESUME' })) {
      return;
    }
    this.cancelActiveLoop();
    this.activeBreak = null;
    this.errorCode = null;
    this.errorMessage = null;

    const previousState = this.fsm.getState();
    const transition = this.fsm.dispatch({ type: 'RESUME' });
    if (!transition.changed) {
      return;
    }

    this.safetyEngine.markResumeClock();
    const token = this.beginLoopToken();
    this.emitSnapshot();
    void runSessionFlow(this.createDriverHost(), token, previousState === 'PAUSED_CAPTCHA');
  }

  private stopActiveSession(): void {
    this.cancelActiveLoop();
    this.activeBreak = null;
    this.errorCode = null;
    this.errorMessage = null;
    if (this.fsm.canDispatch({ type: 'STOP' })) {
      this.fsm.dispatch({ type: 'STOP' });
    } else if (this.fsm.canDispatch({ type: 'RESET' })) {
      this.fsm.dispatch({ type: 'RESET' });
    }
    this.emitSnapshot();
  }

  private resetSessionState(): void {
    if (isActiveState(this.fsm.getState())) {
      this.cancelActiveLoop();
      this.fsm.dispatch({ type: 'STOP' });
    } else if (this.fsm.canDispatch({ type: 'RESET' })) {
      this.fsm.dispatch({ type: 'RESET' });
    }
    this.activeBreak = null;
    this.errorCode = null;
    this.errorMessage = null;
    this.removedPostKeys.clear();
    this.safetyEngine.resetSession();
    this.emitSnapshot();
  }

  private createDriverHost(): LoopDriverHost {
    return {
      fsm: this.fsm,
      safetyEngine: this.safetyEngine,
      persistence: this.persistence,
      removedPostKeys: this.removedPostKeys,
      sleep: this.sleep,
      breakTickMs: this.breakTickMs,
      getActiveStrategy: () => this.getActiveStrategy(),
      getSignal: () => this.abortController?.signal,
      isTokenCurrent: (token) =>
        token === this.activeRunToken && !this.abortController?.signal.aborted,
      setActiveBreak: (info) => {
        this.activeBreak = info;
      },
      setError: (code, msg) => {
        this.errorCode = code;
        this.errorMessage = msg;
      },
      emitSnapshot: () => this.emitSnapshot(),
    };
  }

  private beginLoopToken(): number {
    this.activeRunToken += 1;
    this.abortController = new AbortController();
    return this.activeRunToken;
  }

  private cancelActiveLoop(): void {
    this.activeRunToken += 1;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  private syncMediaGuard(): void {
    if (!this.mediaGuard) {
      return;
    }
    const shouldBeQuiet =
      isActiveState(this.fsm.getState()) && this.safetyEngine.getConfig().quietMode;
    if (shouldBeQuiet) {
      this.mediaGuard.activate();
    } else {
      this.mediaGuard.deactivate();
    }
  }

  private emitSnapshot(snapshot: CleanerSnapshot = this.getSnapshot()): void {
    this.syncMediaGuard();
    this.onSnapshot?.(snapshot);
  }
}
