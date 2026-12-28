import { randomBytes, randomUUID } from 'node:crypto';
import { constants as osConstants } from 'node:os';
import path from 'node:path';
import type { BackgroundTaskEnd, BackgroundTaskOutcome, BackgroundTaskStart } from './types.js';
import { BackgroundOutputLog, backgroundOutputFolder, removeBackgroundOutputFolder } from './background-output-log.js';
import { wrapCommand } from './command-execution/command-wrapper.js';
import { NonInteractiveShellResolver } from './command-execution/non-interactive-shell-resolver.js';
import { NativeCommandProcessScope } from './command-execution/native-command-process-scope.js';
import { beforeDeadline } from './command-execution/command-deadline.js';
import {
  ShellCommandExecutor, type FollowedCallEnd, type MovedShellCall, type ShellCall, type ShellCallOptions,
} from './command-execution/shell-command-executor.js';
import type { AnchoredCommandHandle } from './command-execution/anchored-command-launcher.js';

/** One background task as the platform knows it: its start, and its end once it ended. */
export type BackgroundTaskState = Readonly<{ task: BackgroundTaskStart; end: BackgroundTaskEnd | null }>;
export type BackgroundTaskChangeListener = (change: BackgroundTaskState) => void;

export interface CommandRunOptions {
  /** The background form: the whole command is the one job; the call returns once it started. */
  background: boolean;
  /** Limits a foreground call's foreground part. */
  timeoutSeconds?: number;
  signal?: AbortSignal | null;
  /** Told when a foreground command runs and can be moved to the background (`ShellCallOptions.onMovable`). */
  onMovable?: ShellCallOptions['onMovable'];
}

/** A call up to its foreground end with the background tasks it left running, or a command moved to the background. */
export type CommandRunOutcome =
  | Readonly<{ kind: 'ended'; call: ShellCall; started: BackgroundTaskStart[] }>
  | Readonly<{ kind: 'moved'; task: BackgroundTaskStart; stdout: string; stderr: string }>;

interface TaskRecord {
  task: BackgroundTaskStart;
  startedMs: number;
  /**
   * The process whose end ends the task. For a moved command it is the shell, not `task.pid`: the group's leader lives
   * on until it has reported that end.
   */
  watchedPid: number;
  /** A moved command only: resolves once its one end is recorded. */
  movedEnd?: Promise<void>;
  handle: AnchoredCommandHandle;
  log: BackgroundOutputLog;
  end: BackgroundTaskEnd | null;
  /** Order of ends; a call reports the ends recorded after its mark. */
  endSequence: number;
  /** Not yet in a run_bash result or a notice. Ends of a platform stop (run end, app quit) never are. */
  unreported: boolean;
}

const END_SETTLE_MS = 300;
/** A stopped moved command's shell exits within milliseconds. One that ignores the signal keeps the stop call this long. */
const STOP_EXIT_LIMIT_MS = 1_000;
const signalNames = new Map(Object.entries(osConstants.signals).map(([name, number]) => [number, name]));
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** A wait status: 0-128 is an exit code, above 128 the signal `status - 128` (R-2). */
export function backgroundTaskOutcome(status: number): BackgroundTaskOutcome {
  if (status <= 128) return { exitCode: status };
  return { signal: signalNames.get(status - 128) ?? `SIG${status - 128}` };
}

/** How a moved command ended: the call's exit code, or what ended its shell without the wrapper's report. */
const movedOutcome = ({ foreground, completion }: FollowedCallEnd): BackgroundTaskOutcome => {
  if (foreground) return backgroundTaskOutcome(foreground.exitCode);
  if (completion?.kind === 'result' && completion.signal) return { signal: completion.signal };
  if (completion?.kind === 'result' && completion.code !== null) return { exitCode: completion.code };
  return { error: completion?.kind === 'failed' ? completion.message
    : completion?.kind === 'interrupted' ? completion.reason : 'Its end was not reported' };
};

const pidExists = (pid: number): boolean => {
  try { process.kill(pid, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException).code === 'EPERM'; }
};
/** The watched process no longer exists (host only: WSL pids are not host pids). */
const processGone = (record: TaskRecord): boolean =>
  record.handle.invocation.processTarget.kind === 'host' && !pidExists(record.watchedPid);
/**
 * Whether `command` names the process group of `pid`, as a moved task's `stopCommand` does (`kill -- -<pid>`), in a
 * part that is more than a `kill -0` probe.
 */
const namesProcessGroup = (command: string, pid: number): boolean => {
  const group = new RegExp(`(?<![\\w.-])-${pid}(?![\\w.-])`);
  return command.split(/[;&|\n]/).some(part => group.test(part) && !/\bkill\s+(-s\s+)?-?0\s/.test(part));
};

/**
 * The per-agent owner of native commands beyond their call: runs every `run_bash` call through the command
 * wrapper, keeps the background tasks the calls leave (start, end, whether the end was reported), tells its
 * listener about each change, and stops the agent's commands when its run ends.
 */
export class BackgroundProcessManager {
  readonly scope: NativeCommandProcessScope;
  private readonly tasks = new Map<number, TaskRecord>();
  /** Command groups of this agent's calls still owned by the scope after their call returned. */
  private readonly handles = new Set<AnchoredCommandHandle>();
  private readonly logs = new Set<BackgroundOutputLog>();
  private readonly listeners = new Set<BackgroundTaskChangeListener>();
  private readonly ownerId: string;
  private readonly resolver: () => NonInteractiveShellResolver;
  private readonly executor: ShellCommandExecutor;
  private endSequence = 0;
  private runEnded = false;

  constructor(options: Readonly<{
    /** Names the agent's output folder (its agent id). */
    ownerId?: string;
    /** Called per call: the run's child environment is evaluated for each execution. */
    resolver?: () => NonInteractiveShellResolver;
    /** The host scope; a standalone scope when absent (tests, a context without a host). */
    scope?: NativeCommandProcessScope;
    executor?: ShellCommandExecutor;
  }> = {}) {
    this.scope = options.scope ?? new NativeCommandProcessScope();
    this.ownerId = options.ownerId ?? randomUUID();
    this.resolver = options.resolver ?? (() => new NonInteractiveShellResolver());
    this.executor = options.executor ?? new ShellCommandExecutor();
  }

  async run(command: string, cwd: string, options: CommandRunOptions): Promise<CommandRunOutcome> {
    const nonce = randomBytes(16).toString('hex');
    const resolver = this.resolver();
    // The `sh` fallback runs foreground calls unwrapped (no `&` tracking); it supports the background form.
    const wrapped = options.background || resolver.shell() === 'bash';
    const script = wrapped ? wrapCommand(command, options.background ? 'background' : 'foreground', nonce) : command;
    const invocation = { ...resolver.resolve(script, cwd), ...(wrapped ? { wrapperNonce: nonce } : {}) };
    const call = await this.executor.execute(invocation, this.scope, {
      timeoutSeconds: options.background ? null : options.timeoutSeconds ?? 30, signal: options.signal,
      onMovable: options.background ? undefined : options.onMovable });
    if (call.kind === 'moved') return this.takeOver(call, command, cwd, resolver);
    const handle = call.handle;
    if (!handle) return { kind: 'ended', call, started: [] };
    const jobPids = call.foreground?.jobPids ?? [];
    if (this.runEnded || !this.scope.isOpen) {
      handle.laterOutput.resume();
      if (this.runEnded) void this.scope.stop(handle, 'run-end');
      return { kind: 'ended', call, started: [] };
    }
    const log = jobPids.length ? this.openLog(handle, resolver) : null;
    if (log && options.background) log.append(Buffer.from(call.stdout + call.stderr));
    return { kind: 'ended', call, started: this.keepAfterForeground(handle, command, cwd, log, jobPids) };
  }

  /**
   * A moved command becomes a background task of its call. The log gets every output byte: what the call read until
   * the move, then the rest. The task ends once, with the call's exit code, or the signal or error that ended the
   * shell; `&` jobs still running then become tasks of the same log, as after any call.
   */
  private takeOver(moved: MovedShellCall, command: string, cwd: string,
    resolver: NonInteractiveShellResolver): CommandRunOutcome {
    const { handle, outputSoFar } = moved;
    const log = this.openLog(handle, resolver);
    log.append(outputSoFar.stdout);
    log.append(outputSoFar.stderr);
    // The anchor leads the command's process group: `kill -- -<pid>` stops all of it, `kill <pid>` does not.
    const pid = handle.group!.anchor.pid;
    const task = this.register(pid, command, cwd, handle, log,
      { startedMs: moved.startedAtMs, watchedPid: handle.commandPid!, stopCommand: `kill -- -${pid}` });
    this.handles.add(handle);
    if (this.runEnded) void this.scope.stop(handle, 'run-end');
    this.tasks.get(pid)!.movedEnd = moved.followOutput(bytes => log.append(bytes)).then(end => {
      this.recordEnd(pid, handle, movedOutcome(end));
      this.keepAfterForeground(handle, command, cwd, log, end.foreground?.jobPids ?? []);
    });
    return { kind: 'moved', task, stdout: outputSoFar.stdout.toString('utf8'), stderr: outputSoFar.stderr.toString('utf8') };
  }

  /** After a call's foreground part: later output goes to its log, its `&` jobs are tasks, its group is owned. */
  private keepAfterForeground(handle: AnchoredCommandHandle, command: string, cwd: string,
    log: BackgroundOutputLog | null, jobPids: number[]): BackgroundTaskStart[] {
    if (log) {
      handle.laterOutput.on('data', (bytes: Buffer) => log.append(bytes));
      handle.laterOutput.once('end', () => { log.close(); this.logs.delete(log); });
    } else {
      handle.laterOutput.resume();
    }
    const started = log ? jobPids.map(pid => this.register(pid, command, cwd, handle, log)) : [];
    if (jobPids.length) handle.onJobEnded((pid, status) => this.recordEnd(pid, handle, backgroundTaskOutcome(status)));
    this.own(handle);
    return started;
  }

  /** Marks the start of a foreground call: its result reports the ends recorded after this mark (REQ-015). */
  markCallStart(): number { return this.endSequence; }

  /**
   * The unreported ends recorded since `mark`, now reported. An end the call itself brought about is waited for: a
   * moved command that the call's `command` stops, and a task whose process is already gone (the agent's own
   * `kill <pid>`), which gets up to 300 ms for its end frame.
   */
  async takeEndsSince(mark: number, command: string): Promise<BackgroundTaskEnd[]> {
    await Promise.all([...this.tasks.values()].filter(record => !record.end && record.movedEnd)
      .map(record => this.awaitMovedEnd(record, command)));
    const deadline = Date.now() + END_SETTLE_MS;
    while (Date.now() < deadline && [...this.tasks.values()].some(record => !record.end && !record.movedEnd
      && processGone(record))) await sleep(20);
    return this.take(record => record.endSequence > mark);
  }

  /**
   * A moved command's end is recorded only after its shell exited and the process table was read, which takes long on a
   * loaded computer. When the stop call returns the shell often still exists, so the call's text says that it stops it.
   * Once the shell has exited the end is waited for; the executor's own deadlines bound that. A call that neither names
   * the command nor finds its shell gone does not wait.
   */
  private async awaitMovedEnd(record: TaskRecord, command: string): Promise<void> {
    const { handle, movedEnd, task } = record;
    if (!handle.completed && !processGone(record) && !namesProcessGroup(command, task.pid)) return;
    const exited = await beforeDeadline(handle.completion, Date.now() + STOP_EXIT_LIMIT_MS).then(() => true, () => false);
    if (exited) await movedEnd;
  }

  /** Every unreported end, now reported (the notice's batch). */
  takeUnreported(): BackgroundTaskEnd[] { return this.take(() => true); }

  /** The agent's background tasks: running ones and ended ones. */
  list(): BackgroundTaskState[] { return [...this.tasks.values()].map(record => ({ task: record.task, end: record.end })); }

  onChange(listener: BackgroundTaskChangeListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  /**
   * Run end: stops every command group of this agent through the scope (verified), records the ends as never
   * reportable and removes the agent's output logs. Returns the reasons of stops that were not confirmed.
   */
  async stopAllForRunEnd(): Promise<string[]> {
    this.runEnded = true;
    const outcomes = await Promise.all([...this.handles].map(handle => this.scope.stop(handle, 'run-end')));
    for (const record of this.tasks.values())
      if (!record.end) this.recordEnd(record.task.pid, record.handle, { error: 'Stopped when the run ended' });
    for (const log of this.logs) log.close();
    await removeBackgroundOutputFolder(this.ownerId);
    return outcomes.flatMap(outcome => outcome.outcome === 'unconfirmed' ? [outcome.reason] : []);
  }

  private openLog(handle: AnchoredCommandHandle, resolver: NonInteractiveShellResolver): BackgroundOutputLog {
    const hostPath = path.join(backgroundOutputFolder(this.ownerId), `call-${Date.now()}-${handle.child.pid ?? 0}.log`);
    const log = new BackgroundOutputLog(hostPath, resolver.shellPath(hostPath));
    this.logs.add(log);
    return log;
  }

  private register(pid: number, command: string, cwd: string, handle: AnchoredCommandHandle, log: BackgroundOutputLog,
    moved?: Readonly<{ startedMs: number; watchedPid: number; stopCommand: string }>): BackgroundTaskStart {
    const startedMs = moved?.startedMs ?? Date.now();
    const task: BackgroundTaskStart = { pid, command, effectiveCwd: cwd, outputFile: log.shellPath,
      startedAt: new Date(startedMs).toISOString(), ...(moved ? { stopCommand: moved.stopCommand } : {}) };
    // A reused pid replaces the ended record of the same pid (R-1).
    this.tasks.set(pid, { task, startedMs, watchedPid: moved?.watchedPid ?? pid, handle, log, end: null,
      endSequence: 0, unreported: false });
    this.emit({ task, end: null });
    return task;
  }

  /** The call's group is the agent's until the scope retires it; tasks whose end frame never came end lost. */
  private own(handle: AnchoredCommandHandle): void {
    this.handles.add(handle);
    void handle.completion.then(async () => {
      if (!handle.stopReason && this.scope.isOpen) await this.scope.retireCompleted(handle);
      for (const record of this.tasks.values()) if (record.handle === handle && !record.end)
        this.recordEnd(record.task.pid, handle, { error: 'The command wrapper exited without reporting how this task ended' });
      if (!this.scope.holds(handle)) this.handles.delete(handle);
    });
  }

  private recordEnd(pid: number, handle: AnchoredCommandHandle, outcome: BackgroundTaskOutcome): void {
    const record = this.tasks.get(pid);
    if (!record || record.handle !== handle || record.end) return;
    const platformStop = this.runEnded || handle.stopReason === 'host-shutdown' || handle.stopReason === 'run-end';
    record.end = { pid, command: record.task.command, outcome, durationMs: Date.now() - record.startedMs,
      outputFile: record.task.outputFile, lastLines: record.log.lastLines() };
    record.endSequence = ++this.endSequence;
    record.unreported = !platformStop;
    this.emit({ task: record.task, end: record.end });
  }

  private take(filter: (record: TaskRecord) => boolean): BackgroundTaskEnd[] {
    const taken = [...this.tasks.values()].filter(record => record.unreported && filter(record))
      .sort((a, b) => a.endSequence - b.endSequence);
    for (const record of taken) record.unreported = false;
    return taken.map(record => record.end!);
  }

  private emit(change: BackgroundTaskState): void {
    for (const listener of this.listeners) {
      try { listener(change); } catch (error) { console.warn(`Background task listener failed: ${String(error)}`); }
    }
  }
}
