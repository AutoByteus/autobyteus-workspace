import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { antigravityCommand } from "../../../../runtime-management/antigravity-cli-capability.js";
import { parseAgyStreamMessage, type AgyStreamMessage } from "./agy-stream-message.js";
import { AgyStartupRefusedError } from "./agy-startup-refused-error.js";
import {
  processGroupsInactive, processTableTimedOut, readProcessTable, selectDescendantProcessGroups, signalProcessGroups,
} from "../../../../utils/process-tree.js";

const MAX_LINE = 2 * 1024 * 1024;
const MAX_STDERR = 4096;
const BACKGROUND_GROUP_KILL_DELAY_MS = 1_500;

/**
 * AGY runs each background command (e.g. a daemon started with `IsDaemon`) in its own process group
 * under the AGY process. Those groups survive a SIGTERM of AGY, so they are found while AGY is still
 * alive: groups led by an AGY descendant, never AGY's own group or this server's group. macOS/Linux
 * only; Windows is not covered.
 */
const listAgyBackgroundProcessGroups = (agyPid: number): number[] => {
  if (process.platform === "win32") return [];
  const rows = readProcessTableOnceMoreOnTimeout();
  const excluded = [agyPid, process.pid].flatMap((pid) => rows.find((row) => row.pid === pid)?.pgid ?? []);
  return selectDescendantProcessGroups(rows, agyPid, excluded);
};

/**
 * The process table for the Stop's group discovery (autobyteus-685 E-7): a `ps` that did not answer within its limit is a
 * rare transient stall (seen once at load about 59, while reads around it took about 25 ms), so it is read once more with
 * the same limit. An exit or a spawn error is not retried; a second timeout is the discovery's named cause.
 */
const readProcessTableOnceMoreOnTimeout = (): ReturnType<typeof readProcessTable> => {
  try { return readProcessTable(); } catch (error) {
    if (!processTableTimedOut(error)) throw error;
    return readProcessTable();
  }
};

/** A discovery failure's cause as one line of text. */
const causeOf = (error: unknown): string => (error instanceof Error ? error.message : String(error)).replace(/\.$/, "");

export class AgyStreamProcess {
  private child: ChildProcessWithoutNullStreams | null = null;
  private readonly capturedGroups = new Set<number>();
  private readonly closedChildren = new WeakSet<ChildProcessWithoutNullStreams>();
  private groupDiscoveryFailure: unknown = null;
  private accepting = true;
  private stopping: Promise<void> | null = null;
  private stdoutBuffer = "";
  private stderrTail = "";
  private listeners = new Set<(message: AgyStreamMessage) => void>();
  private closeListeners = new Set<(error: Error) => void>();
  private startupResolve: ((message: Extract<AgyStreamMessage, { event: "init" }>) => void) | null = null;
  private startupReject: ((error: Error) => void) | null = null;
  private initSeen = false;

  async start(input: {
    capsulePath: string; agentName: string; workspacePath: string;
    model: string; conversationId: string | null; env?: NodeJS.ProcessEnv;
    /** Arguments of the launch itself (an API key through the relay). */
    launchArgs?: readonly string[];
  }): Promise<Extract<AgyStreamMessage, { event: "init" }>> {
    if (this.child) throw new Error("AGY_PROCESS_ALREADY_STARTED");
    const argv = [
      ...(input.launchArgs ?? []),
      ...(input.conversationId ? ["--conversation", input.conversationId] : ["--new-project"]),
      "--agent", input.agentName, "--add-dir", input.workspacePath,
      "--model", input.model, "--input-format", "stream-json", "--output-format", "stream-json",
      // Always auto-approve: linked skill folders live outside the capsule and headless AGY
      // cannot prompt for the reads it would otherwise deny.
      "--dangerously-skip-permissions",
    ];
    const promise = new Promise<Extract<AgyStreamMessage, { event: "init" }>>((resolve, reject) => {
      this.startupResolve = resolve; this.startupReject = reject;
    });
    const child = spawn(antigravityCommand(), argv, { cwd: input.capsulePath, env: input.env, shell: false, stdio: ["pipe", "pipe", "pipe"] });
    this.child = child;
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => this.acceptStdout(chunk));
    child.stderr.on("data", (chunk: string) => { this.stderrTail = (this.stderrTail + chunk).slice(-MAX_STDERR); });
    child.on("error", (error) => this.fail(error));
    child.on("close", (code, signal) => { this.closedChildren.add(child); this.fail(new Error(`AGY process exited (${code ?? signal ?? "unknown"}): ${this.stderrTail}`)); });
    const timer = setTimeout(() => this.fail(new Error("AGY_STARTUP_TIMEOUT: no init message.")), 60_000);
    try { return await promise; }
    finally { clearTimeout(timer); }
  }

  /**
   * Whether AGY's stderr shows `text` within `timeoutMs`. stderr and stdout are separate pipes, so a line AGY writes before an
   * event can arrive after it.
   */
  async stderrShows(text: string, timeoutMs: number): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    while (!this.stderrTail.includes(text)) {
      if (Date.now() >= deadline) return false;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return true;
  }

  subscribe(listener: (message: AgyStreamMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onClose(listener: (error: Error) => void): () => void {
    this.closeListeners.add(listener);
    return () => this.closeListeners.delete(listener);
  }

  async sendUserMessage(content: string): Promise<void> {
    const child = this.child;
    if (!this.accepting || !child || !this.initSeen || !child.stdin.writable) throw new Error("AGY_PROCESS_NOT_READY");
    const line = `${JSON.stringify({ event: "user", message: { content } })}\n`;
    await new Promise<void>((resolve, reject) => child.stdin.write(line, (error) => error ? reject(error) : resolve()));
  }

  /**
   * Stops AGY and, while AGY is still alive, the background process groups it started (daemons survive
   * a SIGTERM of AGY alone). If AGY already exited on its own its groups can no longer be found.
   */
  stop(): Promise<void> {
    this.accepting = false;
    if (this.stopping) return this.stopping;
    const attempt = this.stopExact();
    this.stopping = attempt;
    void attempt.finally(() => { if (this.stopping === attempt) this.stopping = null; }).catch(() => undefined);
    return attempt;
  }

  private async stopExact(): Promise<void> {
    const child = this.child;
    if (!child && !this.capturedGroups.size) return;
    const errors: unknown[] = [];
    const attempt = (work: () => void) => { try { work(); } catch (error) { if (errors.length < 10) errors.push(error); } };
    if (child && !this.closedChildren.has(child) && child.pid) {
      try {
        for (const group of listAgyBackgroundProcessGroups(child.pid)) this.capturedGroups.add(group);
        this.groupDiscoveryFailure = null;
      } catch (error) { this.groupDiscoveryFailure = error; }
    }
    const groups = [...this.capturedGroups];
    if (groups.length) attempt(() => signalProcessGroups(groups, "SIGTERM"));
    if (child && !this.closedChildren.has(child)) attempt(() => { child.kill("SIGTERM"); });
    const deadline = Date.now() + 5_000;
    const killAt = Date.now() + BACKGROUND_GROUP_KILL_DELAY_MS;
    let escalated = false;
    while (true) {
      const childInactive = !child || this.closedChildren.has(child);
      let groupsInactive = false;
      try { groupsInactive = processGroupsInactive(groups); } catch (error) { if (errors.length < 10) errors.push(error); }
      if (childInactive && groupsInactive) {
        // The discovery's own cause (the process table's: `ps` timed out, exited or could not start) is in the message,
        // so a failed Stop says why (autobyteus-685 E-2).
        if (this.groupDiscoveryFailure) throw new AggregateError([this.groupDiscoveryFailure, ...errors],
          `AGY exact background ownership discovery remains unconfirmed: ${causeOf(this.groupDiscoveryFailure)}.`);
        if (this.child === child) this.child = null;
        this.capturedGroups.clear(); this.listeners.clear(); this.closeListeners.clear();
        this.stdoutBuffer = ""; this.stderrTail = "";
        return;
      }
      if (Date.now() >= deadline) throw new AggregateError(errors, "AGY_EXACT_STOP_UNCONFIRMED: child IO or captured groups remain active.");
      if (!escalated && Date.now() >= killAt) {
        if (groups.length) attempt(() => signalProcessGroups(groups, "SIGKILL"));
        if (!childInactive) attempt(() => { child?.kill("SIGKILL"); });
        escalated = true;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }

  private acceptStdout(chunk: string): void {
    this.stdoutBuffer += chunk;
    while (true) {
      const newline = this.stdoutBuffer.indexOf("\n");
      if (newline < 0) {
        if (this.stdoutBuffer.length > MAX_LINE) this.fail(new Error("AGY_STREAM_LINE_TOO_LONG"));
        return;
      }
      if (newline > MAX_LINE) { this.fail(new Error("AGY_STREAM_LINE_TOO_LONG")); return; }
      const line = this.stdoutBuffer.slice(0, newline).trim();
      this.stdoutBuffer = this.stdoutBuffer.slice(newline + 1);
      if (!line) continue;
      try {
        const message = parseAgyStreamMessage(line);
        if (!message) continue;
        if (message.event === "init") {
          if (this.initSeen) throw new Error("AGY_STREAM_DUPLICATE_INIT");
          this.initSeen = true;
          this.startupResolve?.(message);
          this.startupResolve = null; this.startupReject = null;
        } else if (!this.initSeen) {
          // A `result` first is the CLI refusing to start (agy 1.5.22: an unknown `--conversation`), with its own reason.
          throw message.event === "result" ? AgyStartupRefusedError.fromResult(message.result) : new Error("AGY_STREAM_BEFORE_INIT");
        }
        for (const listener of this.listeners) listener(message);
      } catch (error) { this.fail(error instanceof Error ? error : new Error(String(error))); return; }
    }
  }

  private fail(error: Error): void {
    this.startupReject?.(error);
    this.startupResolve = null; this.startupReject = null;
    for (const listener of this.closeListeners) listener(error);
    void this.stop().catch((error) => console.warn("AGY_EXACT_STOP_FAILED", error));
  }
}
