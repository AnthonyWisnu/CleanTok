import type { RuntimeCommand, RuntimeEvent } from '../core';

export const MESSAGE_CHANNELS = {
  PANEL_COMMAND: 'cleantok:panel-command',
  CONTENT_COMMAND: 'cleantok:content-command',
  RUNTIME_EVENT: 'cleantok:runtime-event',
  TAB_CHANGED: 'cleantok:tab-changed',
  DETACH_WINDOW: 'cleantok:detach-window',
} as const;

export interface PanelCommandEnvelope {
  channel: typeof MESSAGE_CHANNELS.PANEL_COMMAND;
  command: RuntimeCommand;
}

export interface ContentCommandEnvelope {
  channel: typeof MESSAGE_CHANNELS.CONTENT_COMMAND;
  command: RuntimeCommand;
}

export interface RuntimeEventEnvelope {
  channel: typeof MESSAGE_CHANNELS.RUNTIME_EVENT;
  event: RuntimeEvent;
}

export interface TabChangedEnvelope {
  channel: typeof MESSAGE_CHANNELS.TAB_CHANGED;
}

export interface DetachWindowEnvelope {
  channel: typeof MESSAGE_CHANNELS.DETACH_WINDOW;
}

export type ExtensionEnvelope =
  | PanelCommandEnvelope
  | ContentCommandEnvelope
  | RuntimeEventEnvelope
  | TabChangedEnvelope
  | DetachWindowEnvelope;

export function isPanelCommandEnvelope(value: unknown): value is PanelCommandEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { channel?: unknown }).channel === MESSAGE_CHANNELS.PANEL_COMMAND &&
    typeof (value as { command?: unknown }).command === 'object'
  );
}

export function isContentCommandEnvelope(value: unknown): value is ContentCommandEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { channel?: unknown }).channel === MESSAGE_CHANNELS.CONTENT_COMMAND &&
    typeof (value as { command?: unknown }).command === 'object'
  );
}

export function isRuntimeEventEnvelope(value: unknown): value is RuntimeEventEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { channel?: unknown }).channel === MESSAGE_CHANNELS.RUNTIME_EVENT &&
    typeof (value as { event?: unknown }).event === 'object'
  );
}

export function isTabChangedEnvelope(value: unknown): value is TabChangedEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { channel?: unknown }).channel === MESSAGE_CHANNELS.TAB_CHANGED
  );
}

export function isDetachWindowEnvelope(value: unknown): value is DetachWindowEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { channel?: unknown }).channel === MESSAGE_CHANNELS.DETACH_WINDOW
  );
}
