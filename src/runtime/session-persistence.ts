import type { ActionLogEntry, CleanerTargetType, ClockProvider } from '../core';
import type { StorageRepository } from '../storage';

export const RECENT_LOGS_PREVIEW_LIMIT = 50;

export class SessionPersistence {
  private readonly repository: StorageRepository;
  private readonly now: ClockProvider;
  private recentLogs: ActionLogEntry[] = [];
  private sequence = 0;

  constructor(repository: StorageRepository, now: ClockProvider) {
    this.repository = repository;
    this.now = now;
  }

  async loadInitialLogs(): Promise<void> {
    this.recentLogs = await this.repository.getLogs(RECENT_LOGS_PREVIEW_LIMIT);
  }

  getRecentLogs(): ActionLogEntry[] {
    return [...this.recentLogs];
  }

  async recordOutcome(
    target: CleanerTargetType,
    url: string,
    status: ActionLogEntry['status'],
    author?: string,
    note?: string,
  ): Promise<void> {
    this.sequence += 1;
    const timestamp = this.now();
    const entry: ActionLogEntry = {
      id: `${timestamp.toString(36)}-${this.sequence.toString(36)}`,
      timestamp,
      url,
      target,
      status,
      ...(author ? { author } : {}),
      ...(note ? { note } : {}),
    };

    const [, updatedLogs] = await Promise.all([
      this.repository.recordActionOutcome(status, target),
      this.repository.appendLog(entry),
    ]);
    this.recentLogs = updatedLogs.slice(0, RECENT_LOGS_PREVIEW_LIMIT);
  }
}
