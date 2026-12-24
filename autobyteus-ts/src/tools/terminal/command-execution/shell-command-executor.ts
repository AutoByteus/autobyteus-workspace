import type { PassThrough } from 'node:stream';
import type { NonInteractiveShellInvocation } from './non-interactive-shell-resolver.js';
import type { NativeCommandProcessScope } from './native-command-process-scope.js';
import type { AnchoredCommandHandle, CommandCompletion, ForegroundDone } from './anchored-command-launcher.js';
import { COMMAND_END_MARKER_GRACE_MS, COMMAND_START_LIMIT_MS } from './command-deadline.js';

export interface ShellCallOptions {
  /** Limits the foreground part; a timeout stops the whole command group. Null: no limit (background form). */
  timeoutSeconds: number | null;
  signal?: AbortSignal | null;
  /**
   * Told once the command runs and can be moved to the background: `move` ends this call while the command goes on,
   * no longer limited or stopped by it. The returned function takes the offer back, as this executor does itself
   * once the command can no longer be moved.
   */
  onMovable?: (move: () => void) => () => void;
}

/** One shell call, up to its foreground end. */
export interface ShellCall {
  kind: 'ended';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  timedOut: boolean;
  /** The wrapper's foreground end; null when the call ended without it (unwrapped, `exec`, stopped, failed). */
  foreground: ForegroundDone | null;
  /** The launched command; null when it could not be launched. */
  handle: AnchoredCommandHandle | null;
}

/** How a moved command's foreground part ended. Its output went to the sink, so a long command does not fill memory. */
export interface FollowedCallEnd {
  foreground: ForegroundDone | null;
  completion: CommandCompletion | null;
}

/** A call that returned while its command still runs, moved to the background. The handle is the caller's. */
export interface MovedShellCall {
  kind: 'moved';
  handle: AnchoredCommandHandle;
  startedAtMs: number;
  /** The bytes read until the move, undecoded: a character may be cut in half at its end. */
  outputSoFar: { stdout: Buffer; stderr: Buffer };
  /** Passes every later byte to `sink` and resolves when the command's foreground part is over. Called once. */
  followOutput(sink: (bytes: Buffer) => void): Promise<FollowedCallEnd>;
}

const ended = (stream: PassThrough): Promise<void> =>
  stream.readableEnded ? Promise.resolve() : new Promise(resolve => stream.once('end', () => resolve()));
const sleep = (ms: number) => new Promise<null>(resolve => setTimeout(() => resolve(null), ms));

/**
 * Runs one invocation through the host scope and returns when its foreground part ends: at the wrapper's call
 * boundary (end marker and `FOREGROUND_DONE`, both streams read up to them), or at the shell's exit when the
 * wrapper never reported it. A command its caller moves returns at once, while it still runs. Timeout and Stop
 * apply to the foreground part only, and no longer to a moved command. After the boundary, or a move, the handle
 * belongs to the caller.
 */
export class ShellCommandExecutor {
  async execute(invocation: NonInteractiveShellInvocation, scope: NativeCommandProcessScope,
    options: ShellCallOptions): Promise<ShellCall | MovedShellCall> {
    const stdout: Buffer[] = [], stderr: Buffer[] = [];
    // Where an output byte goes: into this call's result, and after a move to the caller's sink.
    let keep = (bytes: Buffer, buffer: Buffer[]) => { buffer.push(bytes); };
    const onOut = (bytes: Buffer) => keep(bytes, stdout);
    const onErr = (bytes: Buffer) => keep(bytes, stderr);
    let handle: AnchoredCommandHandle | undefined, timedOut = false, stoppedByCaller = false, moved = false;
    let foreground: ForegroundDone | null = null;
    let takeMoveOfferBack: (() => void) | undefined;
    const withdraw = () => { takeMoveOfferBack?.(); takeMoveOfferBack = undefined; };
    const interrupt = (reason: 'tool-timeout' | 'tool-abort') => {
      if (foreground) return;
      timedOut = true;
      withdraw();
      if (reason === 'tool-abort') stoppedByCaller = true;
      if (handle) void scope.stop(handle, reason);
    };
    const abort = () => interrupt('tool-abort');
    const timeoutMs = options.timeoutSeconds === null ? null : Math.max(1, options.timeoutSeconds) * 1000;
    const timer = timeoutMs === null ? undefined : setTimeout(() => interrupt('tool-timeout'), timeoutMs);
    options.signal?.addEventListener('abort', abort, { once: true });
    const closeOutput = () => {
      if (!foreground) handle?.flushOutput();
      handle?.stdout.off('data', onOut); handle?.stderr.off('data', onErr);
    };
    // The start may take the start limit, or the call's own timeout when that is shorter.
    const startLimitMs = Math.min(COMMAND_START_LIMIT_MS, timeoutMs ?? COMMAND_START_LIMIT_MS);
    let completion: CommandCompletion | null = null;
    try {
      handle = await scope.start(invocation, Date.now() + startLimitMs, h => {
        handle = h; h.stdout.on('data', onOut); h.stderr.on('data', onErr);
        void h.foregroundDone.then(done => { foreground = done; withdraw(); });
        if (options.signal?.aborted) abort();
      });
      const started = handle;
      const startedAtMs = Date.now();
      const boundary = Promise.all([started.foregroundDone, ended(started.stdout), ended(started.stderr)]).then(() => null);
      // Resolves when the foreground part is over; with the completion when the wrapper's boundary never came.
      const followToEnd = async (): Promise<CommandCompletion | null> => {
        const settled = await Promise.race([boundary, started.completion]);
        withdraw();
        if (settled && foreground) {
          // The wrapper reported its end and exited at once: its stdout marker is still on its way.
          await Promise.race([boundary, sleep(COMMAND_END_MARKER_GRACE_MS)]);
        } else if (settled) {
          // The shell exited without the wrapper's boundary: read its output to the end, as before the wrapper.
          // Its last bytes may still be in the pipes when the exit is reported; retirement may belong to the scope.
          await Promise.all([sleep(25),
            settled.kind === 'result' && !started.stopReason && scope.isOpen ? scope.retireCompleted(started) : null]);
          return settled;
        }
        return null;
      };
      const toEnd = followToEnd();
      const moveAsked = new Promise<'move'>(resolve => {
        if (foreground || timedOut || started.completed) return;
        takeMoveOfferBack = options.onMovable?.(() => resolve('move'));
      });
      const first = await Promise.race([toEnd, moveAsked]);
      if (first === 'move') {
        moved = true;
        withdraw();
        const sinceMove: Buffer[] = [];
        keep = bytes => { sinceMove.push(bytes); };
        return {
          kind: 'moved',
          handle: started,
          startedAtMs,
          outputSoFar: { stdout: Buffer.concat(stdout), stderr: Buffer.concat(stderr) },
          followOutput: async sink => {
            for (const bytes of sinceMove) sink(bytes);
            keep = bytes => sink(bytes);
            const end = await toEnd;
            closeOutput();
            return { foreground, completion: end };
          },
        };
      }
      completion = first;
    } catch (error) {
      // Only the start throws; its own cleanup settled the handle as stopped, which hides why it did not start.
      // A Stop during the start ends the call as that Stop; otherwise say how long the start was given and why it failed.
      completion = stoppedByCaller ? { kind: 'interrupted', reason: 'tool-abort' } : { kind: 'failed', reason: 'launch-failure',
        message: `Command did not start within ${startLimitMs / 1000} s: ${error instanceof Error ? error.message : String(error)}` };
    } finally {
      clearTimeout(timer); options.signal?.removeEventListener('abort', abort);
      if (!moved) closeOutput();
    }
    const done = foreground as ForegroundDone | null;
    if (!done && completion && completion.kind !== 'result')
      stderr.push(Buffer.from(`${completion.kind === 'failed' ? completion.message : completion.reason}\n`));
    return {
      kind: 'ended',
      stdout: Buffer.concat(stdout).toString('utf8'),
      stderr: Buffer.concat(stderr).toString('utf8'),
      exitCode: done ? done.exitCode : completion?.kind === 'result' ? completion.code : null,
      timedOut,
      foreground: done,
      handle: handle ?? null,
    };
  }
}
