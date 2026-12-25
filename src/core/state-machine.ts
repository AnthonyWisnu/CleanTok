import type { CleanerErrorCode, CleanerState } from './types';

export type CleanerEvent =
  | { type: 'START_CHECK' }
  | { type: 'CHECK_PASSED' }
  | { type: 'CHECK_FAILED'; errorCode: CleanerErrorCode; errorMessage?: string }
  | { type: 'ENTER_BREAK' }
  | { type: 'BREAK_FINISHED' }
  | { type: 'PAUSE_BY_USER' }
  | { type: 'CAPTCHA_DETECTED' }
  | { type: 'RESUME' }
  | { type: 'SESSION_LIMIT_REACHED' }
  | { type: 'RATE_LIMIT_REACHED' }
  | { type: 'COMPLETE' }
  | { type: 'FAIL'; errorCode: CleanerErrorCode; errorMessage?: string }
  | { type: 'STOP' }
  | { type: 'RESET' };

export const ALLOWED_TRANSITIONS: Readonly<Record<CleanerState, readonly CleanerState[]>> = {
  IDLE: ['CHECKING', 'IDLE'],
  CHECKING: ['RUNNING', 'PAUSED_CAPTCHA', 'STOPPED_RATE_LIMITED', 'COMPLETED', 'ERROR', 'IDLE'],
  RUNNING: [
    'BREAKING',
    'PAUSED_USER',
    'PAUSED_CAPTCHA',
    'STOPPED_SESSION_LIMIT',
    'STOPPED_RATE_LIMITED',
    'COMPLETED',
    'ERROR',
    'IDLE',
  ],
  BREAKING: ['RUNNING', 'PAUSED_USER', 'PAUSED_CAPTCHA', 'ERROR', 'IDLE'],
  PAUSED_USER: ['RUNNING', 'CHECKING', 'ERROR', 'IDLE'],
  PAUSED_CAPTCHA: ['CHECKING', 'ERROR', 'IDLE'],
  STOPPED_SESSION_LIMIT: ['CHECKING', 'IDLE'],
  STOPPED_RATE_LIMITED: ['CHECKING', 'IDLE'],
  COMPLETED: ['CHECKING', 'IDLE'],
  ERROR: ['CHECKING', 'IDLE'],
};

export interface TransitionResult {
  changed: boolean;
  previous: CleanerState;
  next: CleanerState;
  reason?: string;
}

export type StateChangeListener = (result: TransitionResult, event: CleanerEvent) => void;

export function isActiveState(state: CleanerState): boolean {
  return state === 'CHECKING' || state === 'RUNNING' || state === 'BREAKING';
}

export function isPausedState(state: CleanerState): boolean {
  return state === 'PAUSED_USER' || state === 'PAUSED_CAPTCHA';
}

export function isTerminalState(state: CleanerState): boolean {
  return (
    state === 'STOPPED_SESSION_LIMIT' ||
    state === 'STOPPED_RATE_LIMITED' ||
    state === 'COMPLETED' ||
    state === 'ERROR'
  );
}

export function canTransition(from: CleanerState, to: CleanerState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

function resolveTargetState(current: CleanerState, event: CleanerEvent): CleanerState | null {
  switch (event.type) {
    case 'START_CHECK':
      return 'CHECKING';
    case 'CHECK_PASSED':
      return current === 'CHECKING' ? 'RUNNING' : null;
    case 'CHECK_FAILED':
      return current === 'CHECKING' ? 'ERROR' : null;
    case 'ENTER_BREAK':
      return current === 'RUNNING' ? 'BREAKING' : null;
    case 'BREAK_FINISHED':
      return current === 'BREAKING' ? 'RUNNING' : null;
    case 'PAUSE_BY_USER':
      return current === 'RUNNING' || current === 'BREAKING' ? 'PAUSED_USER' : null;
    case 'CAPTCHA_DETECTED':
      return current === 'CHECKING' || current === 'RUNNING' || current === 'BREAKING'
        ? 'PAUSED_CAPTCHA'
        : null;
    case 'RESUME':
      // Re-enter CHECKING after a captcha pause so pre-flight confirms the challenge cleared.
      if (current === 'PAUSED_CAPTCHA') {
        return 'CHECKING';
      }
      if (current === 'PAUSED_USER') {
        return 'RUNNING';
      }
      return null;
    case 'SESSION_LIMIT_REACHED':
      return current === 'RUNNING' ? 'STOPPED_SESSION_LIMIT' : null;
    case 'RATE_LIMIT_REACHED':
      return current === 'RUNNING' || current === 'CHECKING' ? 'STOPPED_RATE_LIMITED' : null;
    case 'COMPLETE':
      return current === 'RUNNING' || current === 'CHECKING' ? 'COMPLETED' : null;
    case 'FAIL':
      return current === 'IDLE' || isTerminalState(current) ? null : 'ERROR';
    case 'STOP':
      return isActiveState(current) || isPausedState(current) ? 'IDLE' : null;
    case 'RESET':
      return current === 'IDLE' || isTerminalState(current) ? 'IDLE' : null;
  }
}

export function transitionCleanerState(
  current: CleanerState,
  event: CleanerEvent,
): TransitionResult {
  const target = resolveTargetState(current, event);

  if (target === null || !canTransition(current, target)) {
    return {
      changed: false,
      previous: current,
      next: current,
      reason: `Event "${event.type}" is not allowed from state "${current}".`,
    };
  }

  return {
    changed: target !== current,
    previous: current,
    next: target,
  };
}

export class CleanerStateMachine {
  private state: CleanerState;
  private listeners = new Set<StateChangeListener>();

  constructor(initialState: CleanerState = 'IDLE') {
    this.state = initialState;
  }

  getState(): CleanerState {
    return this.state;
  }

  canDispatch(event: CleanerEvent): boolean {
    const target = resolveTargetState(this.state, event);
    return target !== null && canTransition(this.state, target);
  }

  dispatch(event: CleanerEvent): TransitionResult {
    const result = transitionCleanerState(this.state, event);
    if (result.next !== this.state) {
      this.state = result.next;
      for (const listener of this.listeners) {
        listener(result, event);
      }
    }
    return result;
  }

  subscribe(listener: StateChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
