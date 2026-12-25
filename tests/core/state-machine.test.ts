import { describe, expect, it, vi } from 'vitest';
import {
  CleanerStateMachine,
  canTransition,
  isActiveState,
  isPausedState,
  isTerminalState,
  transitionCleanerState,
} from '../../src/core';

describe('CleanerStateMachine', () => {
  it('follows the standard happy path IDLE -> CHECKING -> RUNNING -> BREAKING -> RUNNING -> COMPLETED', () => {
    const fsm = new CleanerStateMachine();
    expect(fsm.getState()).toBe('IDLE');

    expect(fsm.dispatch({ type: 'START_CHECK' })).toMatchObject({
      changed: true,
      previous: 'IDLE',
      next: 'CHECKING',
    });
    expect(isActiveState(fsm.getState())).toBe(true);

    expect(fsm.dispatch({ type: 'CHECK_PASSED' }).next).toBe('RUNNING');
    expect(fsm.dispatch({ type: 'ENTER_BREAK' }).next).toBe('BREAKING');
    expect(isActiveState(fsm.getState())).toBe(true);

    expect(fsm.dispatch({ type: 'BREAK_FINISHED' }).next).toBe('RUNNING');
    expect(fsm.dispatch({ type: 'COMPLETE' }).next).toBe('COMPLETED');
    expect(isTerminalState(fsm.getState())).toBe(true);
  });

  it('prevents skipping pre-flight CHECKING directly from IDLE to RUNNING', () => {
    expect(canTransition('IDLE', 'RUNNING')).toBe(false);
    const result = transitionCleanerState('IDLE', { type: 'CHECK_PASSED' });
    expect(result.changed).toBe(false);
    expect(result.next).toBe('IDLE');
    expect(result.reason).toBeDefined();
  });

  it('re-enters CHECKING when resuming from PAUSED_CAPTCHA so captcha resolution is verified', () => {
    const fsm = new CleanerStateMachine('RUNNING');

    expect(fsm.dispatch({ type: 'CAPTCHA_DETECTED' }).next).toBe('PAUSED_CAPTCHA');
    expect(isPausedState(fsm.getState())).toBe(true);

    const resumed = fsm.dispatch({ type: 'RESUME' });
    expect(resumed.changed).toBe(true);
    expect(resumed.next).toBe('CHECKING');

    expect(fsm.dispatch({ type: 'CHECK_PASSED' }).next).toBe('RUNNING');
  });

  it('handles user pause and resume during RUNNING and BREAKING', () => {
    const fsm = new CleanerStateMachine('BREAKING');

    expect(fsm.dispatch({ type: 'PAUSE_BY_USER' }).next).toBe('PAUSED_USER');
    expect(isPausedState(fsm.getState())).toBe(true);

    expect(fsm.dispatch({ type: 'RESUME' }).next).toBe('RUNNING');
  });

  it('supports safety stop transitions for session limit and rate limit, then allows restarting', () => {
    const sessionFsm = new CleanerStateMachine('RUNNING');
    expect(sessionFsm.dispatch({ type: 'SESSION_LIMIT_REACHED' }).next).toBe(
      'STOPPED_SESSION_LIMIT',
    );
    expect(isTerminalState(sessionFsm.getState())).toBe(true);
    expect(sessionFsm.dispatch({ type: 'START_CHECK' }).next).toBe('CHECKING');

    const rateFsm = new CleanerStateMachine('RUNNING');
    expect(rateFsm.dispatch({ type: 'RATE_LIMIT_REACHED' }).next).toBe('STOPPED_RATE_LIMITED');
    expect(isTerminalState(rateFsm.getState())).toBe(true);
    expect(rateFsm.dispatch({ type: 'RESET' }).next).toBe('IDLE');
  });

  it('allows STOP from active and paused states back to IDLE, but ignores invalid events', () => {
    const fsm = new CleanerStateMachine('PAUSED_CAPTCHA');
    expect(fsm.canDispatch({ type: 'STOP' })).toBe(true);
    expect(fsm.dispatch({ type: 'STOP' }).next).toBe('IDLE');

    expect(fsm.canDispatch({ type: 'PAUSE_BY_USER' })).toBe(false);
    expect(fsm.dispatch({ type: 'PAUSE_BY_USER' }).changed).toBe(false);
  });

  it('notifies subscribers only when the state actually changes and supports unsubscribe', () => {
    const fsm = new CleanerStateMachine();
    const listener = vi.fn();
    const unsubscribe = fsm.subscribe(listener);

    fsm.dispatch({ type: 'PAUSE_BY_USER' });
    expect(listener).not.toHaveBeenCalled();

    fsm.dispatch({ type: 'START_CHECK' });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(
      { changed: true, previous: 'IDLE', next: 'CHECKING' },
      { type: 'START_CHECK' },
    );

    unsubscribe();
    fsm.dispatch({ type: 'CHECK_PASSED' });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
