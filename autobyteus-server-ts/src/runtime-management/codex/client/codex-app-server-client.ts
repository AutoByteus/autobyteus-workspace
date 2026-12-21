import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { readdirSync } from "node:fs";
import { processGroupsInactive, signalProcessGroups } from "../../../utils/process-tree.js";
import type {
  CodexAppServerClientOptions,
  CodexNotificationMessage,
  CodexServerRequestMessage,
  JsonRpcId,
} from "./codex-app-server-client-types.js";
import { DEFAULT_REQUEST_TIMEOUT_MS } from "./codex-app-server-launch-config.js";

type JsonRpcResponseError = {
  code?: number;
  message?: string;
  data?: unknown;
};

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timeoutHandle: NodeJS.Timeout;
};

/** How the app-server ended, once its spawned process exited. */
export type CodexAppServerExitStatus = Readonly<{ code: number | null; signal: NodeJS.Signals | null }>;

/**
 * The one app-server process this client spawned, remembered after it exits. On POSIX it leads its own process group
 * (`detached`), so `pgid` names everything it started, the native app-server included when `codex` is the Node wrapper
 * that spawns it (autobyteus-43).
 */
type SpawnedAppServer = {
  readonly child: ChildProcessWithoutNullStreams;
  readonly pid: number | null; // null: the spawn failed, no process exists
  readonly pgid: number | null; // POSIX only
  exit: CodexAppServerExitStatus | null;
  stdioClosed: boolean;
};

const FORCE_STOP_AFTER_MS = 2_000;
const STOP_CONFIRM_BOUND_MS = 5_000;
const GONE_POLL_MS = 50;
const WINDOWS_TREE_KILL_TIMEOUT_MS = 2_000;

export class CodexAppServerClient {
  private readonly options: CodexAppServerClientOptions;
  private readonly pendingRequests = new Map<JsonRpcId, PendingRequest>();
  private readonly notificationListeners = new Set<(message: CodexNotificationMessage) => void>();
  private readonly serverRequestListeners = new Set<(message: CodexServerRequestMessage) => void>();
  private readonly closeListeners = new Set<(error: Error | null) => void>();
  private process: ChildProcessWithoutNullStreams | null = null;
  private spawned: SpawnedAppServer | null = null;
  private gone = false;
  private stdoutBuffer = "";
  private nextRequestId = 1;
  private closed = false;
  private closeAttempt: Promise<void> | null = null;
  private launchContext: CodexAppServerClientOptions | null = null;

  constructor(options: CodexAppServerClientOptions) {
    this.options = options;
  }

  /** Snapshot of the actual child launch context; never expose this through transport. */
  getLaunchContext(): CodexAppServerClientOptions {
    if (!this.launchContext) throw new Error("Codex client has not been launched.");
    return { ...this.launchContext, args: [...this.launchContext.args], env: { ...this.launchContext.env } };
  }

  /** The spawned app-server's pid; null before the spawn or when it failed. */
  get processId(): number | null { return this.spawned?.pid ?? null; }

  /** How the spawned app-server exited; null while it runs. */
  get exitStatus(): CodexAppServerExitStatus | null { return this.spawned?.exit ?? null; }

  /**
   * The whole app-server has ended. POSIX: the spawned process exited and its process group is empty. Windows: it
   * exited and its stdio closed. True when no process was spawned. Latched: once proven, the remembered pid and group
   * are never read or signalled again, because an emptied group's id can be reused by another process. Throws when
   * the group's state cannot be read (EPERM).
   */
  get isGone(): boolean {
    if (this.gone) return true;
    const spawned = this.spawned;
    if (!spawned) return true;
    if (spawned.pid === null) return (this.gone = true);
    if (!spawned.exit) return false;
    this.gone = spawned.pgid === null ? spawned.stdioClosed : processGroupsInactive([spawned.pgid]);
    return this.gone;
  }

  /** Spawns the app-server once; a client never spawns a second process. */
  async start(): Promise<void> {
    if (this.spawned) {
      return;
    }
    this.launchContext = { ...this.options, args: [...this.options.args], env: { ...(this.options.env ?? process.env) } };
    const posix = process.platform !== "win32";
    let child: ChildProcessWithoutNullStreams;
    try {
      child = spawn(this.options.command, this.options.args, {
        cwd: this.options.cwd,
        env: this.launchContext.env,
        stdio: ["pipe", "pipe", "pipe"],
        // Its own process group on POSIX: the stop and the proof of exit reach everything the app-server started.
        ...(posix ? { detached: true } : {}),
      });
    } catch (error) {
      const diagnostic = describeCodexAppServerSpawnFailure(this.options, error);
      console.error(diagnostic);
      throw new Error(diagnostic);
    }
    const pid = typeof child.pid === "number" ? child.pid : null;
    const spawned: SpawnedAppServer = { child, pid, pgid: posix ? pid : null, exit: null, stdioClosed: false };
    this.spawned = spawned;
    this.process = child;

    child.stdout.on("data", (chunk: Buffer) => {
      this.onStdout(chunk.toString("utf-8"));
    });
    child.stderr.on("data", (chunk: Buffer) => {
      console.warn(`[CodexAppServerClient] stderr: ${chunk.toString("utf-8").trimEnd()}`);
    });
    child.on("error", (error) => {
      const diagnostic = describeCodexAppServerSpawnFailure(this.options, error);
      const processError = new Error(`Codex app server process error: ${String(error)}. ${diagnostic}`);
      console.error(diagnostic);
      this.failAllPending(processError);
      this.emitClose(processError);
      this.closed = true;
    });
    child.on("exit", (code, signal) => {
      spawned.exit = { code, signal };
    });
    child.on("close", (code, signal) => {
      spawned.stdioClosed = true;
      this.process = null;
      const error = this.closed ? null : new Error(`Codex app server process closed unexpectedly (${code ?? signal}).`);
      this.closed = true;
      if (error) this.failAllPending(error);
      this.emitClose(error);
    });
  }

  /**
   * Stops the whole app-server and resolves only when it is gone (`isGone`). Ends its stdin (Codex exits on EOF, the
   * native process behind the wrapper too) and sends SIGTERM to its group; after 2 s forces: SIGKILL to the group on
   * POSIX, `taskkill /T /F` on Windows while the spawned process still runs. Rejects at 5 s naming the pid. Acts on the
   * pid and group remembered at spawn, whether or not the spawned process still runs. Repeatable after a rejection.
   */
  close(): Promise<void> {
    if (this.closeAttempt) return this.closeAttempt;
    const attempt = this.closeProcess();
    this.closeAttempt = attempt;
    void attempt.finally(() => { if (this.closeAttempt === attempt) this.closeAttempt = null; }).catch(() => undefined);
    return attempt;
  }

  private async closeProcess(): Promise<void> {
    this.closed = true;
    this.failAllPending(new Error("Codex app server client closed."));
    if (this.isGone) return;
    const spawned = this.spawned as SpawnedAppServer & { pid: number };
    try { spawned.child.stdin.end(); } catch { /* the pipe is already closed */ }
    // Windows has no graceful signal (`kill()` terminates the wrapper alone and orphans the native process), so the
    // graceful stop there is stdin EOF only, and the forced stop keeps the tree intact for `taskkill /T`.
    if (spawned.pgid !== null) this.signalGroup(spawned.pgid, "SIGTERM", "stop");
    const startedAt = Date.now();
    let forced = false;
    while (!this.isGone) {
      const elapsed = Date.now() - startedAt;
      if (elapsed >= STOP_CONFIRM_BOUND_MS) {
        throw new Error(`Codex exact process exit could not be confirmed (pid ${spawned.pid}).`);
      }
      if (!forced && elapsed >= FORCE_STOP_AFTER_MS) {
        forced = true;
        this.forceStop(spawned);
      }
      await new Promise<void>((resolve) => setTimeout(resolve, GONE_POLL_MS));
    }
    // The child's `close` event clears `process` and tells the close listeners; it can come after the proof of exit.
  }

  private forceStop(spawned: SpawnedAppServer & { pid: number }): void {
    if (spawned.pgid !== null) {
      this.signalGroup(spawned.pgid, "SIGKILL", "escalation");
      return;
    }
    if (spawned.exit) return; // the pid may already belong to another process
    const result = spawnSync("taskkill", ["/PID", String(spawned.pid), "/T", "/F"], {
      stdio: "ignore", windowsHide: true, timeout: WINDOWS_TREE_KILL_TIMEOUT_MS,
    });
    if (result.error) throw new Error(`Codex exact process escalation failed: ${String(result.error)}`);
  }

  private signalGroup(pgid: number, signal: NodeJS.Signals, step: "stop" | "escalation"): void {
    if (this.isGone) return; // latched: the group id may already belong to another process
    try { signalProcessGroups([pgid], signal); }
    catch (error) { throw new Error(`Codex exact process ${step} failed: ${String(error)}`); }
  }

  onNotification(listener: (message: CodexNotificationMessage) => void): () => void {
    this.notificationListeners.add(listener);
    return () => {
      this.notificationListeners.delete(listener);
    };
  }

  onServerRequest(listener: (message: CodexServerRequestMessage) => void): () => void {
    this.serverRequestListeners.add(listener);
    return () => {
      this.serverRequestListeners.delete(listener);
    };
  }

  onClose(listener: (error: Error | null) => void): () => void {
    this.closeListeners.add(listener);
    return () => {
      this.closeListeners.delete(listener);
    };
  }

  async request<T = unknown>(
    method: string,
    params: Record<string, unknown> | undefined,
    timeoutMs = this.options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS,
  ): Promise<T> {
    this.ensureStarted();
    const id = this.nextRequestId++;
    const frame = {
      jsonrpc: "2.0",
      id,
      method,
      params: params ?? {},
    } satisfies Record<string, unknown>;

    const promise = new Promise<T>((resolve, reject) => {
      const timeoutHandle = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`Codex app server request timed out: ${method}`));
      }, timeoutMs);

      this.pendingRequests.set(id, {
        resolve: (value) => {
          clearTimeout(timeoutHandle);
          resolve(value as T);
        },
        reject: (error) => {
          clearTimeout(timeoutHandle);
          reject(error);
        },
        timeoutHandle,
      });
    });

    this.writeFrame(frame);
    return promise;
  }

  notify(method: string, params?: Record<string, unknown>): void {
    this.ensureStarted();
    this.writeFrame({
      jsonrpc: "2.0",
      method,
      params: params ?? {},
    });
  }

  respondSuccess(id: JsonRpcId, result: Record<string, unknown>): void {
    this.ensureStarted();
    this.writeFrame({
      jsonrpc: "2.0",
      id,
      result,
    });
  }

  respondError(id: JsonRpcId, code: number, message: string, data?: unknown): void {
    this.ensureStarted();
    this.writeFrame({
      jsonrpc: "2.0",
      id,
      error: {
        code,
        message,
        data,
      },
    });
  }

  private emitClose(error: Error | null): void {
    for (const listener of this.closeListeners) {
      try {
        listener(error);
      } catch (listenerError) {
        console.warn(
          `[CodexAppServerClient] close listener failed: ${String(listenerError)}`,
        );
      }
    }
  }

  private failAllPending(error: Error): void {
    for (const pending of this.pendingRequests.values()) {
      clearTimeout(pending.timeoutHandle);
      pending.reject(error);
    }
    this.pendingRequests.clear();
  }

  private ensureStarted(): void {
    if (!this.process) {
      throw new Error("Codex app server client is not started.");
    }
  }

  private writeFrame(frame: Record<string, unknown>): void {
    if (!this.process) {
      throw new Error("Codex app server client is not started.");
    }
    this.process.stdin.write(`${JSON.stringify(frame)}\n`);
  }

  private onStdout(chunk: string): void {
    this.stdoutBuffer += chunk;
    while (true) {
      const newlineIndex = this.stdoutBuffer.indexOf("\n");
      if (newlineIndex < 0) {
        return;
      }
      const line = this.stdoutBuffer.slice(0, newlineIndex).trim();
      this.stdoutBuffer = this.stdoutBuffer.slice(newlineIndex + 1);
      if (!line) {
        continue;
      }
      this.handleLine(line);
    }
  }

  private handleLine(line: string): void {
    let payload: unknown;
    try {
      payload = JSON.parse(line);
    } catch (error) {
      console.warn(`[CodexAppServerClient] invalid JSON line: ${line} (${String(error)})`);
      return;
    }

    const envelope = this.asObject(payload);
    if (!envelope) {
      return;
    }

    const method = typeof envelope.method === "string" ? envelope.method : null;
    const id = this.parseId(envelope.id);
    const hasResult = Object.prototype.hasOwnProperty.call(envelope, "result");
    const error = this.asObject(envelope.error);

    if (method && id !== null) {
      const params = this.asObject(envelope.params) ?? {};
      for (const listener of this.serverRequestListeners) {
        try {
          listener({ id, method, params });
        } catch (listenerError) {
          console.warn(
            `[CodexAppServerClient] server-request listener failed: ${String(listenerError)}`,
          );
        }
      }
      return;
    }

    if (method) {
      const params = this.asObject(envelope.params) ?? {};
      for (const listener of this.notificationListeners) {
        try {
          listener({ method, params });
        } catch (listenerError) {
          console.warn(
            `[CodexAppServerClient] notification listener failed: ${String(listenerError)}`,
          );
        }
      }
      return;
    }

    if (id !== null && (hasResult || error)) {
      const pending = this.pendingRequests.get(id);
      if (!pending) {
        return;
      }
      this.pendingRequests.delete(id);
      if (error) {
        const rpcError = error as JsonRpcResponseError;
        const rpcMessage = typeof rpcError.message === "string" ? rpcError.message : null;
        pending.reject(
          new CodexAppServerRpcError(
            `Codex app server RPC error${typeof rpcError.code === "number" ? ` ${rpcError.code}` : ""}: ${rpcMessage ?? "Unknown error"}`,
            rpcMessage,
            rpcErrorDataType(rpcError.data),
          ),
        );
        return;
      }
      pending.resolve(envelope.result);
    }
  }

  private parseId(value: unknown): JsonRpcId | null {
    if (typeof value === "number" || typeof value === "string") {
      return value;
    }
    return null;
  }

  private asObject(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return null;
    }
    return value as Record<string, unknown>;
  }
}

const DESCRIPTOR_PRESSURE_CODES = new Set(["EBADF", "EMFILE", "ENFILE"]);

export function describeCodexAppServerSpawnFailure(
  options: Pick<CodexAppServerClientOptions, "command" | "args" | "cwd">,
  error: unknown,
): string {
  const code = getErrorCode(error);
  const fdCount = getOpenFileDescriptorCount();
  const resourceUsage = process.resourceUsage();
  const descriptorHint = code && DESCRIPTOR_PRESSURE_CODES.has(code)
    ? " Descriptor pressure is likely; inspect active file watchers and leaked descriptors."
    : "";

  return [
    `[CodexAppServerClient] Failed to spawn '${options.command}' (${String(error)}).`,
    "runtime=codex_app_server",
    `cwd=${formatDiagnosticValue(options.cwd)}`,
    `command=${formatDiagnosticValue(options.command)}`,
    `args=${formatDiagnosticArgs(options.args)}`,
    `code=${code ?? "unknown"}`,
    `open_fds=${fdCount ?? "unavailable"}`,
    `fs_read=${resourceUsage.fsRead}`,
    `fs_write=${resourceUsage.fsWrite}`,
    descriptorHint.trim(),
  ].filter(Boolean).join(" ");
}

function formatDiagnosticValue(value: string): string {
  return JSON.stringify(value);
}

function formatDiagnosticArgs(args: readonly string[]): string {
  return JSON.stringify(args);
}

function getErrorCode(error: unknown): string | null {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

function getOpenFileDescriptorCount(): number | null {
  for (const fdDir of ["/proc/self/fd", "/dev/fd"]) {
    try {
      return readdirSync(fdDir).length;
    } catch {
      // try next platform-specific fd directory
    }
  }
  return null;
}

/** Explicit provider RPC rejection, distinct from transport/acceptance uncertainty; keeps the provider's own message. */
const rpcErrorDataType = (data: unknown): string | null => {
  const type = data && typeof data === "object" ? (data as { type?: unknown }).type : null;
  return typeof type === "string" ? type : null;
};

export class CodexAppServerRpcError extends Error {
  /** `dataType`: the error's own kind (`error.data.type`), when Codex names one. */
  constructor(message: string, readonly rpcMessage: string | null, readonly dataType: string | null = null) {
    super(message);
    this.name = "CodexAppServerRpcError";
  }
}
