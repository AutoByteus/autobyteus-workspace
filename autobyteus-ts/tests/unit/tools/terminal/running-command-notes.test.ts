import { describe, expect, it } from 'vitest';

import {
  COMMAND_HELD_BACK_NOTE, formatTaskDuration, runningCommandMovedNote,
} from '../../../../src/tools/terminal/running-command-notes.js';

describe('the notes about a command moved to the background for a new message', () => {
  it('names the task, its start, how long it ran, its output, and how to stop it', () => {
    const note = runningCommandMovedNote({
      task: 'pid 4711',
      stop: '`kill -- -4711`',
      startedAt: '2026-11-17T10:00:00.000Z',
      outputFile: '/tmp/out.log',
    }, Date.parse('2026-11-17T10:04:12.000Z'));

    expect(note).toBe('This command is still running in the background (pid 4711, started 10:00:00 UTC, 4m 12s ago). '
      + 'Its output: /tmp/out.log. A new message has arrived for you, so you no longer wait for the command. Read the '
      + 'message, then decide: let the command finish (you are told when it ends), or stop it with `kill -- -4711` and '
      + 'run it again. Do not start another command that uses the same files while it runs.');
  });

  it('says why the next command was not started', () => {
    expect(COMMAND_HELD_BACK_NOTE).toBe('Not started: a new message has arrived for you, and your previous command is '
      + 'still running in the background. Read the message first, then start this command if you still need it.');
  });

  it.each([[4_400, '4s'], [252_000, '4m 12s'], [3_900_000, '1h 5m']])('writes %i ms as %s', (ms, text) => {
    expect(formatTaskDuration(ms)).toBe(text);
  });
});
