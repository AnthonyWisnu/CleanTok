import type { LanguageCode } from '../../core';
import type { ThemeMode } from '../../storage';

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatEta(remainingMs: number, language: LanguageCode): string {
  const safeMs = Math.max(0, remainingMs);
  if (safeMs < 60_000) {
    return language === 'id' ? '< 1 mnt' : '< 1 min';
  }

  const totalMinutes = Math.round(safeMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return language === 'id' ? `~${minutes} mnt` : `~${minutes} min`;
  }
  if (minutes === 0) {
    return language === 'id' ? `~${hours} jam` : `~${hours}h`;
  }
  return language === 'id' ? `~${hours} jam ${minutes} mnt` : `~${hours}h ${minutes}m`;
}

export function formatLogTime(timestamp: number, language: LanguageCode): string {
  try {
    return new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toISOString().slice(11, 19);
  }
}

export function detectSystemTheme(): ThemeMode {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}
