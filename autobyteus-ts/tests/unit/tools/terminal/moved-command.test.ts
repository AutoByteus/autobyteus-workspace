/** A running foreground command moved to the background: the real processes, their output and their one end. */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { TurnForegroundCommands } from '../../../../src/agent/turn-foreground-commands.js';
import { BackgroundProcessManager, type BackgroundTaskState, type CommandRunOutcome,
} from '../../../../src/tools/terminal/background-process-manager.js';
import { getBackgroundManager } from '../../../../src/tools/terminal/background-process-context.js';
import { NativeCommandProcessScope } from '../../../../src/tools/terminal/command-execution/native-command-process-scope.js';
import { ProcessGroupObserver } from '../../../../src/tools/terminal/command-execution/process-group-observer.js';
import { runBash } from '../../../../src/tools/terminal/tools/run-bash.js';
import { COMMAND_HELD_BACK_NOTE } from '../../../../src/tools/terminal/running-command-notes.js';
import type { TerminalResult } from '../../../../src/tools/terminal/types.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (predicate: () => boolean, timeoutMs = 8_000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error(`Condition not met within ${timeoutMs} ms.`);
    await sleep(20);
  }
};
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

describe.skipIf(process.platform === 'win32')('a foreground command moved to the background', () => {
  let cwd = '';
  let manager: BackgroundProcessManager;
  let changes: BackgroundTaskState[];

  beforeEach(async () => {
    cwd = await mkdtemp(path.join(tmpdir(), 'moved-command-'));
    manager = new BackgroundProcessManager();
    changes = [];
    manager.onChange((change) => { changes.push(change); });
  });

  afterEach(async () => {
    await manager.stopAllForRunEnd();
    await manager.scope.close();
    await rm(cwd, { recursive: true, force: true });
  });

  /** Runs `command` and moves it once `ready` holds (the default: a moment after it started). */
  const runAndMove = async (command: string, options: { ready?: () => Promise<void>; timeoutSeconds?: number;
    signal?: AbortSignal } = {}): Promise<Extract<CommandRunOutcome, { kind: 'moved' }>> => {
    const turn = new TurnForegroundCommands();
    const running = manager.run(command, cwd, { background: false, timeoutSeconds: options.timeoutSeconds,
      signal: options.signal, onMovable: (move) => turn.running(move) });
    await (options.ready ?? (() => sleep(400)))();
    turn.moveToBackground();
    const outcome = await running;
    if (outcome.kind !== 'moved') throw new Error('The command was not moved.');
    return outcome;
  };
  const ends = (pid: number) => changes.filter((change) => change.end?.pid === pid).map((change) => change.end!);
  const ended = async (pid: number) => { await waitFor(() => ends(pid).length > 0); return ends(pid)[0]!; };
  const log = (outcome: { task: { outputFile: string } }) => readFile(outcome.task.outputFile);

  it('returns with the output so far while the command goes on, and ends once with its exit code', async () => {
    const outcome = await runAndMove('echo one; sleep 1; echo two; echo err >&2; sleep 0.2; echo three; exit 3');

    expect(outcome.stdout).toBe('one\n');
    expect(outcome.stderr).toBe('');
    expect(outcome.task).toMatchObject({ pid: expect.any(Number), effectiveCwd: cwd,
      stopCommand: `kill -- -${outcome.task.pid}` });
    expect(manager.list()).toEqual([{ task: outcome.task, end: null }]);

    const end = await ended(outcome.task.pid);
    expect(end).toMatchObject({ outcome: { exitCode: 3 }, outputFile: outcome.task.outputFile });
    expect(end.durationMs).toBeGreaterThanOrEqual(1_000);
    const output = (await log(outcome)).toString('utf8');
    for (const line of ['one', 'two', 'err', 'three']) expect(output.split('\n').filter((l) => l === line)).toHaveLength(1);
    expect(end.lastLines).toContain('three');
    await sleep(300);
    expect(ends(outcome.task.pid)).toHaveLength(1);
  });

  it('is stopped as a whole by its stop command, and ends once with the signal', async () => {
    const outcome = await runAndMove(`sleep 30 & echo "$!" > child.pid; echo started; wait`);
    const child = Number((await readFile(path.join(cwd, 'child.pid'), 'utf8')).trim());
    expect(alive(child)).toBe(true);

    execFileSync('bash', ['-c', outcome.task.stopCommand!]);

    expect((await ended(outcome.task.pid)).outcome).toEqual({ signal: 'SIGTERM' });
    await waitFor(() => !alive(child));
    expect(ends(outcome.task.pid)).toHaveLength(1);
  });

  /** Runs `command` through run_bash, moves it as an arriving message does, and lets the message be read. */
  const moveThroughRunBash = async (context: any, command: string) => {
    const turn = new TurnForegroundCommands();
    const running = path.join(cwd, `running-${Date.now()}`);
    const call = runBash(context, `echo > ${running}; ${command}`, cwd, 30, false, { foregroundCommands: turn });
    await waitFor(() => existsSync(running));
    await sleep(200);
    turn.moveToBackground();
    const moved = await call as { pid: number };
    turn.messagesTaken();
    const stop = (stopCommand: string) => runBash(context, stopCommand, cwd, 30, false,
      { foregroundCommands: turn }) as Promise<TerminalResult>;
    return { pid: moved.pid, stop };
  };
  const stoppedBySigterm = (pid: number) => [expect.objectContaining({ pid, outcome: { signal: 'SIGTERM' } })];

  it('reports its end in the run_bash call that stops it, every time, and leaves nothing for a notice', async () => {
    const context: any = { agentId: 'moved-command-stop', workspaceRootPath: cwd };
    const own = getBackgroundManager(context);
    const stops = [(pid: number) => `kill -- -${pid}`, (pid: number) => `kill -TERM -- -${pid}`,
      (pid: number) => `kill -- -${pid}; echo stopped`];
    try {
      for (let round = 0; round < 6; round++) {
        const { pid, stop } = await moveThroughRunBash(context, round % 2 ? 'sleep 30 & wait' : 'sleep 30');

        const result = await stop(stops[round % stops.length]!(pid));

        expect(result.backgroundTasksEnded).toEqual(stoppedBySigterm(pid));
        expect(own.takeUnreported()).toEqual([]);
      }
    } finally {
      await own.stopAllForRunEnd();
      await own.scope.close();
    }
  }, 60_000);

  it('reports it in the stop call also when the process table takes longer to read than 300 ms', async () => {
    const run = promisify(execFile);
    let readDelayMs = 0;
    const scope = new NativeCommandProcessScope(new ProcessGroupObserver(async (file, args, options) => {
      await sleep(readDelayMs);
      return await run(file, args, options) as unknown as { stdout: string; stderr: string };
    }));
    const context: any = { agentId: 'moved-command-slow-read', workspaceRootPath: cwd, nativeCommandProcessScope: scope };
    const own = getBackgroundManager(context);
    try {
      const { pid, stop } = await moveThroughRunBash(context, 'sleep 30');
      readDelayMs = 700;

      const result = await stop(`kill -- -${pid}`);

      expect(result.backgroundTasksEnded).toEqual(stoppedBySigterm(pid));
      readDelayMs = 0;
    } finally {
      await own.stopAllForRunEnd();
      await scope.close();
    }
  }, 60_000);

  it('does not make a call that leaves it running wait for it', async () => {
    const outcome = await runAndMove('sleep 30');
    const { pid, outputFile } = outcome.task;

    for (const command of ['echo quick', `tail -n 5 ${outputFile}`, `kill -0 ${pid}`, `kill -- -${pid}0`,
      `kill -0 -- -${pid} && echo alive`, `kill -s 0 -- -${pid} 2>&1`]) {
      const began = Date.now();
      expect(await manager.takeEndsSince(manager.markCallStart(), command)).toEqual([]);
      // A call that stops the command may wait a second for its shell to exit; these do not wait at all.
      expect(Date.now() - began, command).toBeLessThan(500);
    }
  });

  it('returns from a stop that the command ignores, with no end, while the command goes on', async () => {
    const armed = path.join(cwd, 'armed');
    const outcome = await runAndMove(`trap '' TERM; echo > armed; sleep 30`,
      { ready: async () => { await waitFor(() => existsSync(armed)); await sleep(200); } });
    const stopCommand = outcome.task.stopCommand!;
    const mark = manager.markCallStart();
    await manager.run(stopCommand, cwd, { background: false });

    expect(await manager.takeEndsSince(mark, stopCommand)).toEqual([]);
    expect(manager.list()).toEqual([{ task: outcome.task, end: null }]);
  });

  it('writes every byte to its log, also a character the move cut in two', async () => {
    const outcome = await runAndMove(`printf 'a\\xe2'; sleep 0.8; printf '\\x82\\xac\\n'`);

    await ended(outcome.task.pid);

    expect(await log(outcome)).toEqual(Buffer.from('a€\n'));
  });

  it('keeps the command running past the call\'s timeout and a later Stop', async () => {
    const stop = new AbortController();
    const outcome = await runAndMove('sleep 1.5; echo late', { timeoutSeconds: 1, signal: stop.signal });
    stop.abort();

    expect((await ended(outcome.task.pid)).outcome).toEqual({ exitCode: 0 });
    expect((await log(outcome)).toString('utf8')).toBe('late\n');
  });

  it('turns the `&` jobs of a moved command into tasks of the same log', async () => {
    const outcome = await runAndMove('sleep 0.8; (sleep 0.3; echo from-job; exit 5) & echo foreground-done');

    expect((await ended(outcome.task.pid)).outcome).toEqual({ exitCode: 0 });
    await waitFor(() => manager.list().length === 2);
    const job = manager.list().find((state) => state.task.pid !== outcome.task.pid)!.task;
    expect(job).toMatchObject({ outputFile: outcome.task.outputFile });
    expect(job.stopCommand).toBeUndefined();
    expect((await ended(job.pid)).outcome).toEqual({ exitCode: 5 });
    await waitFor(() => manager.scope.size === 0);
    expect((await log(outcome)).toString('utf8')).toBe('foreground-done\nfrom-job\n');
  });

  it('is stopped with the run, its end never reported to the agent', async () => {
    const outcome = await runAndMove('echo $$; sleep 30');

    expect(await manager.stopAllForRunEnd()).toEqual([]);

    expect(ends(outcome.task.pid)).toHaveLength(1);
    expect(manager.takeUnreported()).toEqual([]);
    await waitFor(() => !alive(Number(outcome.stdout.trim())));
  });

  it('is not moved once it has ended', async () => {
    const turn = new TurnForegroundCommands();
    const outcome = await manager.run('echo quick', cwd, { background: false, onMovable: (move) => turn.running(move) });

    turn.moveToBackground();

    expect(outcome.kind).toBe('ended');
    expect(turn.holdsNextCommand).toBe(false);
    expect(manager.list()).toEqual([]);
  });

  it('is moved in the unwrapped `sh` fallback too, and ends with the shell', async () => {
    const { NonInteractiveShellResolver } = await import(
      '../../../../src/tools/terminal/command-execution/non-interactive-shell-resolver.js');
    const resolver = new NonInteractiveShellResolver();
    const shOnly = Object.assign(Object.create(resolver), { shell: () => 'sh',
      resolve: (script: string, dir: string) => ({ ...resolver.resolve(script, dir), executable: '/bin/sh',
        args: ['-c', script] }) });
    await manager.stopAllForRunEnd();
    await manager.scope.close();
    manager = new BackgroundProcessManager({ resolver: () => shOnly });
    manager.onChange((change) => { changes.push(change); });

    const outcome = await runAndMove('echo one; sleep 1; echo two; exit 2');

    expect((await ended(outcome.task.pid)).outcome).toEqual({ exitCode: 2 });
    expect((await log(outcome)).toString('utf8')).toBe('one\ntwo\n');
  });

  it('gives run_bash a result that says it still runs, and holds the next command back', async () => {
    const turn = new TurnForegroundCommands();
    const context: any = { agentId: 'moved-command-agent', workspaceRootPath: cwd };
    const call = runBash(context, 'echo building; sleep 1; echo built', cwd, 30, false, { foregroundCommands: turn });
    await sleep(400);
    turn.moveToBackground();
    const result = await call;

    expect(result).toEqual({
      status: 'running',
      pid: expect.any(Number),
      startedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
      effectiveCwd: expect.any(String),
      stdout: 'building\n',
      outputFile: expect.any(String),
      note: expect.stringContaining('This command is still running in the background (pid '),
    });
    const moved = result as { pid: number; note: string; outputFile: string };
    expect(moved.note).toContain(`stop it with \`kill -- -${moved.pid}\``);
    expect(moved.note).toContain(`Its output: ${moved.outputFile}.`);
    for (const inBackground of [false, true]) {
      await expect(runBash(context, 'echo more > more.txt', cwd, 30, inBackground, { foregroundCommands: turn }))
        .resolves.toEqual({ status: 'not_started', note: COMMAND_HELD_BACK_NOTE });
    }

    turn.messagesTaken();
    await expect(runBash(context, 'echo after', cwd, 30, false, { foregroundCommands: turn }))
      .resolves.toMatchObject({ exitCode: 0, stdout: 'after\n' });
    await expect(readFile(path.join(cwd, 'more.txt'))).rejects.toThrow();
    const own = (await import('../../../../src/tools/terminal/background-process-context.js')).getBackgroundManager(context);
    await own.stopAllForRunEnd();
  });
});
