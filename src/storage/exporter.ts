import type { ActionLogEntry } from '../core/types';

const CSV_HEADERS = ['timestamp_iso', 'status', 'target', 'author', 'url', 'note'] as const;

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) in untrusted TikTok metadata
 * such as creator handles or notes before quoting for RFC 4180 CSV.
 */
function escapeCsvCell(raw: string | undefined): string {
  const value = raw ?? '';
  const formulaNeutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(formulaNeutralized)) {
    return `"${formulaNeutralized.replace(/"/g, '""')}"`;
  }
  return formulaNeutralized;
}

export function formatLogsAsCsv(logs: readonly ActionLogEntry[]): string {
  const rows = [CSV_HEADERS.join(',')];
  for (const entry of logs) {
    rows.push(
      [
        escapeCsvCell(new Date(entry.timestamp).toISOString()),
        escapeCsvCell(entry.status),
        escapeCsvCell(entry.target),
        escapeCsvCell(entry.author ?? ''),
        escapeCsvCell(entry.url),
        escapeCsvCell(entry.note ?? ''),
      ].join(','),
    );
  }
  return `\uFEFF${rows.join('\r\n')}\r\n`;
}

export function formatLogsAsJson(
  logs: readonly ActionLogEntry[],
  exportedAt: Date = new Date(),
): string {
  return JSON.stringify(
    {
      app: 'CleanTok',
      version: 1,
      exportedAt: exportedAt.toISOString(),
      count: logs.length,
      entries: logs,
    },
    null,
    2,
  );
}

export function buildExportFilename(format: 'csv' | 'json', now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `cleantok-history-${yyyy}-${mm}-${dd}.${format}`;
}

export function triggerBrowserDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
