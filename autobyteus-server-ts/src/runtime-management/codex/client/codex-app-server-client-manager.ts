import { type RuntimeAccountEnvironment } from "../../runtime-accounts/runtime-accounts.js";
import path from "node:path";
import { resolveCodexAppServerLaunch, resolveLaunchCommand, resolveRequestTimeoutMs } from "./codex-app-server-launch-config.js";
import { CodexAppServerClient } from "./codex-app-server-client.js";

export interface CodexAppServerClientManagerOptions { createClient?: (cwd: string, account: RuntimeAccountEnvironment | null) => CodexAppServerClient; }
export interface CodexAppServerClientLease {
  readonly account: RuntimeAccountEnvironment | null;
  isShared(): boolean;
  acquire(): Promise<CodexAppServerClient>;
  release(): Promise<void>;
}

/**
 * One app-server client (process) for a folder and its holders. Starting or live while in the folder's slot; retired
 * once its close began or its process exited; gone when it never created a client or its client `isGone`.
 */
type Generation = {
  key: string; cwd: string; account: RuntimeAccountEnvironment | null; client: CodexAppServerClient | null; startPromise: Promise<CodexAppServerClient> | null;
  holders: number; retired: boolean; closeAttempt: Promise<void> | null;
};

/**
 * One Codex app-server generation per folder, shared by its holders (one lease each). A folder's slot holds only its
 * starting or live generation; a retired generation stays in `retiring` until its whole app-server is gone. A new
 * generation spawns only after every earlier generation of its folder is gone (autobyteus-43): it closes each one,
 * retries a failed close once, and otherwise refuses this start; the next start checks again.
 */
export class CodexAppServerClientManager {
  private readonly slots = new Map<string, Generation>();
  private readonly retiring = new Set<Generation>();
  private readonly createClient: NonNullable<CodexAppServerClientManagerOptions["createClient"]>;
  constructor(options: CodexAppServerClientManagerOptions = {}) {
    this.createClient = options.createClient ?? ((cwd, account) => {
      const launch = resolveCodexAppServerLaunch();
      return new CodexAppServerClient({
        command: resolveLaunchCommand(), args: launch.args, env: account ? account.build(launch.env) : launch.env, cwd, requestTimeoutMs: resolveRequestTimeoutMs(),
      });
    });
  }

  beginAcquire(cwd: string, account: RuntimeAccountEnvironment | null): CodexAppServerClientLease {
    cwd = path.resolve(cwd?.trim() || process.cwd());
    const key = [account?.accountId ?? "relay", account?.signInRevision ?? 0, cwd].join("\u0000");
    let generation = this.slots.get(key);
    if (!generation) {
      generation = { key, cwd, account, client: null, startPromise: null, holders: 0, retired: false, closeAttempt: null };
      this.slots.set(key, generation);
    }
    const exact = generation;
    exact.holders += 1;
    let relinquished = false;
    let released = false;
    return Object.freeze({
      account: exact.account,
      isShared: () => exact.holders > 1,
      acquire: () => {
        if (relinquished) return Promise.reject(new Error("Codex client lease has been released."));
        return this.ensureStarted(exact);
      },
      release: async () => {
        if (released) return;
        if (!relinquished) { relinquished = true; exact.holders -= 1; }
        if (exact.holders > 0) { released = true; return; }
        await this.closeEntry(exact);
        released = true;
      },
    });
  }

  /** Server shutdown: closes every generation, live or retiring. */
  async close(): Promise<void> {
    const errors: unknown[] = [];
    for (const generation of [...this.slots.values(), ...this.retiring]) {
      generation.holders = 0;
      try { await this.closeEntry(generation); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, "Codex client shutdown failed.");
  }

  /** Leaves the folder's slot. With a client it stays in `retiring` until gone; without one it is gone at once. */
  private retire(generation: Generation): void {
    if (generation.retired) return;
    generation.retired = true;
    this.slots.delete(generation.key); // a generation is its folder's slot from creation until this, its one retirement
    if (generation.client) this.retiring.add(generation);
  }

  private isGone(generation: Generation): boolean {
    return generation.client === null || generation.client.isGone;
  }

  private closeEntry(generation: Generation): Promise<void> {
    if (generation.closeAttempt) return generation.closeAttempt;
    this.retire(generation);
    const client = generation.client;
    const attempt = client ? client.close() : Promise.resolve();
    generation.closeAttempt = attempt;
    attempt.then(() => {
      if (generation.closeAttempt === attempt) generation.closeAttempt = null;
      this.retiring.delete(generation); // a client's close resolves only once its app-server is gone
    }, (error: unknown) => {
      if (generation.closeAttempt === attempt) generation.closeAttempt = null;
      this.log("warn", "generation-close-failed", generation, { pid: client?.processId ?? "none", holders: generation.holders, cause: error });
    });
    return attempt;
  }

  private ensureStarted(generation: Generation): Promise<CodexAppServerClient> {
    if (generation.retired) return Promise.reject(new Error("Codex client generation is closing."));
    if (!generation.startPromise) generation.startPromise = this.startClient(generation);
    return generation.startPromise;
  }

  private async startClient(generation: Generation): Promise<CodexAppServerClient> {
    await this.awaitPredecessors(generation);
    if (generation.retired) throw new Error("Codex client generation is closing.");
    const client = this.createClient(generation.cwd, generation.account);
    generation.client = client; // before start/initialize: a failed startup keeps its client for the close
    client.onClose((error) => this.handleClientClose(generation, client, error));
    await client.start();
    await client.request("initialize", {
      clientInfo: { name: "autobyteus-server-ts", version: "0.1.1" }, capabilities: { experimentalApi: true },
    });
    client.notify("initialized", {});
    if (generation.retired) throw new Error("Codex client closed during initialization.");
    return client;
  }

  /** Waits until every earlier generation of the folder is gone, closing each one; refuses this start otherwise. */
  private async awaitPredecessors(generation: Generation): Promise<void> {
    const startedAt = Date.now();
    let waitedFor: Generation | null = null;
    for (const predecessor of [...this.retiring].filter((candidate) => candidate.cwd === generation.cwd && candidate.account?.accountId === generation.account?.accountId)) {
      let cause: unknown = null;
      try {
        if (this.isGone(predecessor)) { this.retiring.delete(predecessor); continue; }
        waitedFor = predecessor;
        try { await this.closeEntry(predecessor); } catch (error) {
          cause = error;
          await this.closeEntry(predecessor); // its close forces the stop again
          this.log("warn", "generation-forced-exit", predecessor, { pid: predecessor.client?.processId ?? "none" });
        }
      } catch (error) { cause = error; }
      let gone = false;
      try { gone = this.isGone(predecessor); } catch (error) { cause = error; }
      if (!gone) this.refuseStart(generation, predecessor, cause);
      this.retiring.delete(predecessor);
    }
    if (waitedFor) {
      this.log("warn", "start-waited-for-previous", generation, {
        previousPid: waitedFor.client?.processId ?? "none", waitedMs: Date.now() - startedAt,
      });
    }
  }

  private refuseStart(generation: Generation, predecessor: Generation, cause: unknown): never {
    const pid = predecessor.client?.processId ?? "none";
    this.log("error", "start-refused", generation, { previousPid: pid, cause });
    this.retire(generation); // it never spawned: the folder's next lease gets a new generation, which checks again
    throw new Error(`Codex's previous app-server for '${generation.cwd}' (pid ${pid}) did not exit after it was stopped. `
      + "AutoByteus will try again on the next message; if this keeps happening, restart the AutoByteus server.");
  }

  /** An app-server close this manager did not start: retire the generation so the folder's next lease starts anew. */
  private handleClientClose(generation: Generation, client: CodexAppServerClient, error: Error | null): void {
    if (generation.client !== client || generation.retired) return;
    this.retire(generation);
    const status = client.exitStatus;
    this.log("warn", "generation-exited-unexpectedly", generation, {
      pid: client.processId ?? "none", code: status?.code, signal: status?.signal, holders: generation.holders, cause: error,
    });
    let gone = false;
    try { gone = client.isGone; } catch { /* the close below reports it */ }
    if (gone) { this.retiring.delete(generation); return; }
    // Its holders were told it closed. Stop what is left of its app-server now, so its process group is proven empty
    // (and the proof latched) before the group id could be reused.
    void this.closeEntry(generation).catch(() => undefined);
  }

  private log(level: "warn" | "error", event: string, generation: Generation, fields: Record<string, unknown>): void {
    const details = Object.entries(fields)
      .map(([name, value]) => `${name}=${name === "cause" ? formatCause(value) : value === undefined ? "unknown" : String(value)}`)
      .join(" ");
    console[level](`[CodexAppServerClientManager] ${event} runtime=codex_app_server cwd=${JSON.stringify(generation.cwd)} ${details}`);
  }
}

const formatCause = (cause: unknown): string => JSON.stringify(cause instanceof Error ? cause.message : String(cause));

let cachedCodexAppServerClientManager: CodexAppServerClientManager | null = null;
export const getCodexAppServerClientManager = (): CodexAppServerClientManager =>
  cachedCodexAppServerClientManager ??= new CodexAppServerClientManager();
