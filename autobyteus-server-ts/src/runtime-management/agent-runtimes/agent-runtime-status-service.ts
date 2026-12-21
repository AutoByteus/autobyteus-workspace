import { RuntimeAccountActions } from "./runtime-account-actions.js";
import { RuntimeAccountReadings } from "./runtime-account-readings.js";
import type { RuntimeAccounts } from "../runtime-accounts/runtime-accounts.js";
import { RuntimeAccountError } from "../runtime-accounts/runtime-account-types.js";
import os from "node:os";
import type { AgentRuntimeInstaller, RuntimeInstallOperation } from "./agent-runtime-installer.js";
import type { AgentRuntimeSignInReader } from "./agent-runtime-sign-in-reader.js";
import type { RuntimeAuth } from "../../credential-proxy/provider-relays/provider-relay-access.js";
import type { AgentRuntimeStrategy } from "./agent-runtime-strategy.js";
import type {
  AgentRuntimeKind, AgentRuntimeOperation, AgentRuntimeStatus, AgentRuntimeUpdateState,
  RuntimeNewerChannel, RuntimeSkippedVersion, RuntimeUpdateRefusal, RuntimeUpdateResult, RuntimeUpdateState,
} from "./agent-runtime-types.js";
import { OPERATION_TIMEOUT_MS, RuntimeProcessOperation } from "./runtime-process-operation.js";
import { compareRuntimeVersions } from "./runtime-version.js";
import { isSignInBrowserAvailable } from "./sign-in-browser-availability.js";

export type AgentRuntimeErrorCode =
  | "AGENT_RUNTIME_UNKNOWN"
  | "AGENT_RUNTIME_NOT_INSTALLED"
  | "AGENT_RUNTIME_BUSY"
  | "AGENT_RUNTIME_AGENTS_RUNNING"
  | "AGENT_RUNTIME_SIGN_IN_UNSUPPORTED"
  | "AGENT_RUNTIME_VERSION_SKIPPED"
  | "AGENT_RUNTIME_NO_NEWER_CHANNEL"
  | "AGENT_RUNTIME_NO_PREVIOUS_VERSION"
  | "AGENT_RUNTIMES_CLOSED";

/** A refused action; its message is safe to show (it never carries vendor output). */
export class AgentRuntimeError extends Error {
  constructor(readonly code: AgentRuntimeErrorCode, message: string) {
    super(message);
    this.name = "AgentRuntimeError";
  }
}

export type AgentRuntimeStatusServiceDependencies = Readonly<{
  accounts: RuntimeAccounts;
  endIdleRunsOn(kind: string, id: string): Promise<boolean>;
  strategies: readonly AgentRuntimeStrategy[];
  signInReader: Pick<AgentRuntimeSignInReader, "read" | "readAuth">;
  /** Running agents of that runtime on this node: standalone, team, Org and Application agents. */
  countRunningAgents: (runtimeKind: AgentRuntimeKind) => number;
  /** The folder sign-in reads use as cwd (Codex reads its global config there); the home folder by default. */
  homeDirectory?: string;
  /** Where the runtimes come from and how they change: the user's own installs or the node's installs. */
  installer: AgentRuntimeInstaller;
  /** Starts a vendor login process. */
  createProcess?: (argv: readonly string[], options: Readonly<{ timeoutMs: number; env: NodeJS.ProcessEnv; discardOutput: boolean }>) => RuntimeProcessOperation;
  /** Whether the runtimes' own logins can open a browser on this node's desktop; by default read once from this process. */
  signInBrowserAvailable?: boolean;
}>;

export type RuntimeStatusRow = Row;
type Row = {
  readonly strategy: AgentRuntimeStrategy;
  installed: boolean;
  installedVersion: string | null;
  updateState: AgentRuntimeUpdateState;
  latestVersion: string | null;
  channel: string | null;
  newerChannel: RuntimeNewerChannel | null;
  readings: RuntimeAccountReadings;
  changingAccount: boolean;
  operation: AgentRuntimeOperation | null;
  /** The running operation's work: a sign-in process or an installer operation. */
  work: Pick<RuntimeInstallOperation, "latestLine" | "cancel"> & Readonly<{ finished: Promise<unknown> }> | null;
  checking: boolean;
  /** Each check takes the next number; a result is written only while its check is the latest. */
  generation: number;
  checkedAt: Date | null;
};

const skippedMessage = (skipped: RuntimeSkippedVersion | null | undefined): string => !skipped
  ? "This version was skipped on this node."
  : `Version ${skipped.version} was skipped on this node: ${skipped.reason === "wentBack" ? "you went back from it" : "it did not start"}.`;

const REFUSAL_ERRORS: Record<RuntimeUpdateRefusal["reason"], (agents: number, skipped?: RuntimeSkippedVersion | null) => AgentRuntimeError> = {
  NOT_INSTALLED: () => new AgentRuntimeError("AGENT_RUNTIME_NOT_INSTALLED", "This runtime is not installed."),
  BUSY: () => new AgentRuntimeError("AGENT_RUNTIME_BUSY", "This runtime is already updating or signing in."),
  AGENTS_RUNNING: (agents) =>
    new AgentRuntimeError("AGENT_RUNTIME_AGENTS_RUNNING", `Update unavailable while ${agents} agent(s) are running.`),
  VERSION_SKIPPED: (_agents, skipped) => new AgentRuntimeError("AGENT_RUNTIME_VERSION_SKIPPED", skippedMessage(skipped)),
};

/**
 * The Agent Runtimes page's state for this node: per runtime its installed version, newest
 * version, sign-in state and at most one running operation (update, install, use previous or
 * sign-in). Updates, installs and returns go through the injected installer, which settles a
 * verified outcome; this service owns the rows and the refusals. Checks run independently per
 * runtime; the page polls `list()`, which never starts work.
 */
export class AgentRuntimeStatusService extends RuntimeAccountActions {
  private readonly rows: ReadonlyMap<AgentRuntimeKind, Row>;
  private readonly createProcess: NonNullable<AgentRuntimeStatusServiceDependencies["createProcess"]>;
  private readonly browserAvailable: boolean;
  private closed = false;
  private updateStateListener: (() => void) | null = null;

  constructor(dependencies: AgentRuntimeStatusServiceDependencies) {
    super(dependencies);
    this.rows = new Map(dependencies.strategies.map((strategy) => [strategy.runtimeKind, {
      strategy,
      installed: false,
      installedVersion: null,
      updateState: "notChecked",
      latestVersion: null,
      channel: null,
      newerChannel: null,
      changingAccount: false,
      readings: new RuntimeAccountReadings(dependencies.accounts, dependencies.signInReader, strategy, dependencies.homeDirectory ?? os.homedir()),
      operation: null,
      work: null,
      checking: false,
      generation: 0,
      checkedAt: null,
    } satisfies Row]));
    this.createProcess = dependencies.createProcess
      ?? ((argv, options) => new RuntimeProcessOperation(argv, options));
    this.browserAvailable = dependencies.signInBrowserAvailable
      ?? isSignInBrowserAvailable(process.platform, process.env);
  }

  /**
   * Whether this node's runtimes' own logins can open a browser on its own desktop (a Docker
   * node's VNC Chromium, a desktop session); the page offers Sign in on a remote node only then.
   * Fixed for the server's lifetime; reading it starts no work.
   */
  signInBrowserAvailable(): boolean {
    return this.browserAvailable;
  }

  /** The rows in page order. Reads only. */
  list(): AgentRuntimeStatus[] {
    return [...this.rows.values()].map((row) => {
      const copies = this.dependencies.installer.copiesOf(row.strategy.runtimeKind);
      return {
        runtimeKind: row.strategy.runtimeKind,
        installed: row.installed,
        installedVersion: row.installedVersion,
        updateState: row.updateState,
        latestVersion: row.latestVersion,
        channel: row.channel,
        newerChannel: row.newerChannel,
        previousVersion: copies?.previousVersion ?? null,
        skippedVersion: copies?.skipped ?? null,
        accounts: row.readings.list(), supportsAccounts: row.readings.supportsAccounts,
        signInRoute: row.strategy.signInRoute,
        installInstructionsUrl: row.strategy.installInstructionsUrl,
        runningAgentCount: this.runningAgents(row),
        operation: row.operation?.kind !== "signIn" && row.operation?.state === "running"
          ? { ...row.operation, step: row.work?.latestLine() ?? null }
          : row.operation,
        checkedAt: row.checkedAt,
      };
    });
  }

  /** "Sign-in or API key" of one runtime with its key in use, as they are now; null when there is nothing to choose. */
  readAuth(runtimeKind: AgentRuntimeKind): Promise<RuntimeAuth | null> {
    return this.dependencies.signInReader.readAuth(runtimeKind);
  }

  /**
   * A user-started check (page open, Check again): clears finished update/sign-in results and
   * checks every runtime that is not checking and has no running operation. Settles once their
   * installed versions are read; newest versions and sign-in states arrive independently later.
   */
  async checkAll(): Promise<void> {
    this.assertOpen();
    const installReads: Promise<void>[] = [];
    for (const row of this.rows.values()) {
      if (row.changingAccount || row.operation?.state === "running") continue;
      row.operation = null;
      if (!row.checking) installReads.push(this.check(row));
    }
    await Promise.all(installReads);
  }

  /** Starts the runtime's update (the page); a refusal throws its error code. */
  startUpdate(runtimeKind: AgentRuntimeKind): void {
    const started = this.beginUpdate(runtimeKind);
    if ("result" in started) {
      throw REFUSAL_ERRORS[started.reason](started.runningAgents, this.dependencies.installer.copiesOf(runtimeKind)?.skipped);
    }
  }

  /**
   * The same update, awaited (a notification's Update, the automatic update): refused while the
   * runtime's agents run, when not installed or busy, or when the newest version is skipped;
   * otherwise the installer's verified result.
   */
  runUpdate(runtimeKind: AgentRuntimeKind): Promise<RuntimeUpdateResult> {
    const started = this.beginUpdate(runtimeKind);
    return "result" in started ? Promise.resolve(started) : started;
  }

  /** Only the page requests a switch. Never accept a command or a channel from the client. */
  startSwitchChannel(runtimeKind: AgentRuntimeKind): void {
    const row = this.requireIdleInstalledRow(runtimeKind);
    const agents = this.runningAgents(row);
    if (agents > 0) throw REFUSAL_ERRORS.AGENTS_RUNNING(agents);
    if (!row.newerChannel || row.updateState === "checking") {
      throw new AgentRuntimeError("AGENT_RUNTIME_NO_NEWER_CHANNEL", "There is no newer channel for this runtime.");
    }
    const fromVersion = row.installedVersion!;
    const operation = this.dependencies.installer.startSwitchChannel(
      row.strategy, row.strategy.resolveExecutable(), fromVersion, row.newerChannel,
    );
    void this.runChange(row, "switchChannel", operation, fromVersion);
  }

  /**
   * Node installs: returns to the kept previous copy and skips the version left (DS-004). Refused
   * while that runtime's agents run, when not installed, busy, or without a previous copy.
   */
  startUsePrevious(runtimeKind: AgentRuntimeKind): void {
    const row = this.requireIdleInstalledRow(runtimeKind);
    const agents = this.runningAgents(row);
    if (agents > 0) throw REFUSAL_ERRORS.AGENTS_RUNNING(agents);
    if (!this.dependencies.installer.copiesOf(runtimeKind)?.previousVersion) {
      throw new AgentRuntimeError("AGENT_RUNTIME_NO_PREVIOUS_VERSION", "There is no previous version on this node.");
    }
    void this.runChange(row, "usePrevious", this.dependencies.installer.startUsePrevious(row.strategy), row.installedVersion!);
  }

  /**
   * A background check (the update notifications' pass, a copy switched at start): reads the
   * installed and newest versions only, never the sign-in (which for Codex starts its app-server),
   * and keeps finished operation and sign-in results. Skipped while the runtime is checking or has
   * a running operation. A runtime found missing is installed when the installer allows it (DS-009).
   */
  async checkInBackground(runtimeKind: AgentRuntimeKind): Promise<void> {
    const row = this.requireRow(runtimeKind);
    if (row.checking || row.operation?.state === "running") return;
    const generation = ++row.generation;
    const current = () => row.generation === generation && !this.closed;
    row.checking = true;
    row.updateState = "checking";
    const { executable, version } = await this.readInstalled(row);
    if (!current()) return;
    row.installedVersion = version;
    row.installed = version !== null;
    if (version === null || !executable) {
      this.markNotInstalled(row);
    } else {
      await this.checkNewest(row, executable, version, current);
      if (!current()) return;
    }
    this.finishCheck(row);
  }

  /** Each runtime's update facts, in page order. Reads only. */
  listUpdateStates(): RuntimeUpdateState[] {
    return [...this.rows.values()].map((row) => {
      const skipped = this.dependencies.installer.copiesOf(row.strategy.runtimeKind)?.skipped;
      const wentBackFromNewest = skipped?.reason === "wentBack" && skipped.version === row.latestVersion;
      return {
        runtimeKind: row.strategy.runtimeKind,
        checked: row.checkedAt !== null,
        installedVersion: row.installedVersion,
        // C-11: no update is offered for a version the owner left; a failed check keeps its version, and its record.
        latestVersion: row.updateState === "updateAvailable" && !wentBackFromNewest ? row.latestVersion
          : row.updateState === "upToDate" || row.updateState === "updateAvailable" ? row.installedVersion : null,
        checkFailed: row.updateState === "checkFailed",
        lastCheckedAt: row.checkedAt,
      };
    });
  }

  /** One listener, told after a check finished or an update settled. */
  setUpdateStateListener(listener: (() => void) | null): void {
    this.updateStateListener = listener;
  }

  addAccount(kind: AgentRuntimeKind, label: string) {
    const row = this.requireIdleInstalledRow(kind);
    return this.change(row, async () => {
      const id = this.dependencies.accounts.add(kind, label);
      await row.readings.check(id, () => !this.closed);
      return id;
    });
  }

  renameAccount(kind: AgentRuntimeKind, id: string, label: string) {
    return this.change(this.requireIdleInstalledRow(kind), async () => this.dependencies.accounts.rename(kind, id, label));
  }

  useAccount(kind: AgentRuntimeKind, id: string) {
    const row = this.requireIdleInstalledRow(kind);
    return this.change(row, async () => {
      const reading = await row.readings.signIn(id);
      if (reading.state !== "signedIn") throw new RuntimeAccountError("ACCOUNT_NOT_SIGNED_IN");
      this.dependencies.accounts.use(kind, id);
    });
  }

  removeAccount(kind: AgentRuntimeKind, id: string) {
    const row = this.requireIdleInstalledRow(kind);
    return this.change(row, () => this.signOutAndRemove(row, kind, id));
  }

  /**
   * Starts the runtime's own browser login (Codex, Grok); the vendor CLI opens the browser. A
   * runtime that was never checked (an application's setup page can ask first) has only its
   * installed version read before the refusals apply.
   */
  async startSignIn(runtimeKind: AgentRuntimeKind, accountId: string): Promise<void> {
    const row = this.requireRow(runtimeKind);
    if (!row.strategy.signInArgv || !row.readings.local) {
      throw new AgentRuntimeError("AGENT_RUNTIME_SIGN_IN_UNSUPPORTED", "Sign in from this runtime's command line.");
    }
    if (row.checkedAt === null && !row.checking) {
      const { version } = await this.readInstalled(row);
      row.installedVersion = version;
      row.installed = version !== null;
    }
    this.requireIdleInstalledRow(runtimeKind);
    const account = this.dependencies.accounts.environmentOf(runtimeKind, accountId);
    const process = this.createProcess(
      row.strategy.signInArgv(row.strategy.resolveExecutable()),
      { timeoutMs: OPERATION_TIMEOUT_MS, env: account.build(globalThis.process.env), discardOutput: true },
    );
    row.work = process;
    row.operation = { kind: "signIn", accountId, state: "running" };
    // The output can hold a sign-in URL or code: it is never kept, shown or logged (REQ-008).
    void process.finished.then(async (result) => {
      if (row.work !== process || this.closed) return;
      if (result.cancelled && !result.timedOut) {
        row.work = null;
        row.operation = null;
        return;
      }
      const state = await row.readings.check(accountId, () => !this.closed && row.work === process);
      if (row.work !== process || this.closed) return;
      row.work = null;
      row.operation = state === "signedIn" ? null : { kind: "signIn", accountId, state: "didNotFinish" };
    });
  }

  /** Stops a running sign-in; the row returns to its Sign in button. */
  cancelSignIn(runtimeKind: AgentRuntimeKind, accountId: string): void {
    const row = this.requireRow(runtimeKind);
    if (row.operation?.kind === "signIn" && row.operation.accountId === accountId && row.operation.state === "running") row.work?.cancel();
  }

  /** Server close: no new work; every running operation is stopped (QR-003). */
  async close(): Promise<void> {
    this.closed = true;
    const running = [...this.rows.values()].map((row) => row.work).filter((work) => work !== null);
    for (const work of running) work.cancel();
    await Promise.all(running.map((work) => work.finished));
  }

  private async check(row: Row): Promise<void> {
    const generation = ++row.generation;
    const current = () => row.generation === generation && !this.closed;
    row.checking = true;
    row.updateState = "checking";
    if (!row.installed) row.readings.reset("checking");
    const { executable, version } = await this.readInstalled(row);
    if (!current()) return;
    row.installedVersion = version;
    row.installed = version !== null;
    if (version === null || !executable) {
      this.markNotInstalled(row);
      this.finishCheck(row);
      return;
    }
    const latest = this.checkNewest(row, executable, version, current);
    const account = Promise.all(row.readings.list().map(a => row.readings.check(a.id, current)));
    // The installed version is known: the caller settles now; the rest finishes on its own.
    void Promise.all([latest, account]).then(() => { if (current()) this.finishCheck(row); });
  }

  private async checkNewest(row: Row, executable: string, installedVersion: string, current: () => boolean): Promise<void> {
    try {
      const reading = await this.dependencies.installer.readNewestVersion(row.strategy, executable);
      if (!current()) return;
      row.updateState = compareRuntimeVersions(reading.version, installedVersion) > 0 ? "updateAvailable" : "upToDate";
      row.latestVersion = reading.version;
      row.channel = reading.channel;
      row.newerChannel = reading.newerChannel;
    } catch {
      if (!current()) return;
      row.updateState = "checkFailed";
      row.latestVersion = null;
      row.channel = null;
      row.newerChannel = null;
    }
  }

  /** The runtime's executable and installed version; the version is null when it cannot be read. */
  private async readInstalled(row: Row): Promise<{ executable: string | null; version: string | null }> {
    let executable: string | null = null;
    try {
      executable = row.strategy.resolveExecutable();
      return { executable, version: await row.strategy.readVersion(executable) };
    } catch {
      return { executable, version: null };
    }
  }

  private finishCheck(row: Row): void {
    row.checking = false;
    row.checkedAt = new Date();
    this.announce();
  }

  /**
   * A runtime found missing: not checked, and installed now when the installer allows it (DS-009).
   * The install's row shows its progress; success re-checks the row, failure waits for the next check.
   */
  private markNotInstalled(row: Row): void {
    row.updateState = "notChecked";
    row.latestVersion = null;
    row.channel = null;
    row.newerChannel = null;
    row.readings.reset("notApplicable");
    if (row.changingAccount || row.operation?.state === "running") return;
    const operation = this.dependencies.installer.startInstall(row.strategy);
    if (!operation) return;
    const { command } = operation;
    row.work = operation;
    row.operation = { kind: "install", state: "running", command, step: null };
    void operation.finished.then((outcome) => {
      if (row.work !== operation || this.closed) return;
      row.work = null;
      row.operation = outcome.result === "installed"
        ? { kind: "install", state: "succeeded", command, toVersion: outcome.version }
        : { kind: "install", state: "failed", command, error: outcome.error };
      this.announce();
      if (outcome.result === "installed") void this.check(row);
    });
  }

  /**
   * The one update path: the refusals, checked synchronously, or the started installer update
   * (the row is claimed before this returns), settling with its verified result.
   */
  private beginUpdate(runtimeKind: AgentRuntimeKind): RuntimeUpdateRefusal | Promise<RuntimeUpdateResult> {
    const row = this.requireRow(runtimeKind);
    const agents = this.runningAgents(row);
    if (!row.installed || !row.installedVersion) return { result: "refused", reason: "NOT_INSTALLED", runningAgents: agents };
    if (row.changingAccount || row.operation?.state === "running") return { result: "refused", reason: "BUSY", runningAgents: agents };
    if (agents > 0) return { result: "refused", reason: "AGENTS_RUNNING", runningAgents: agents };
    const skipped = this.dependencies.installer.copiesOf(runtimeKind)?.skipped;
    if (skipped && skipped.version === row.latestVersion) {
      return { result: "refused", reason: "VERSION_SKIPPED", runningAgents: agents };
    }
    const fromVersion = row.installedVersion;
    const executable = row.strategy.resolveExecutable();
    const operation = this.dependencies.installer.startUpdate(row.strategy, executable, fromVersion, row.latestVersion ?? fromVersion);
    return this.runChange(row, "update", operation, fromVersion);
  }

  /**
   * One rule for an update, switch or return, whichever installer settled it: the row shows
   * "from X to Y" or the installer's text, and is re-checked (the re-check keeps that result, AR-006).
   */
  private runChange(
    row: Row, kind: "update" | "switchChannel" | "usePrevious", operation: RuntimeInstallOperation, fromVersion: string,
  ): Promise<RuntimeUpdateResult> {
    const { command } = operation;
    row.work = operation;
    row.operation = { kind, state: "running", command, step: null, fromVersion };
    return operation.finished.then((outcome): RuntimeUpdateResult => {
      const result: RuntimeUpdateResult = outcome.result === "installed"
        ? { result: "updated", fromVersion, toVersion: outcome.version }
        : { result: "failed", error: outcome.error };
      if (row.work !== operation || this.closed) return result;
      row.work = null;
      if (outcome.result === "installed") row.installedVersion = outcome.version;
      row.operation = outcome.result === "installed"
        ? { kind, state: "succeeded", command, fromVersion, toVersion: outcome.version }
        : { kind, state: "failed", command, fromVersion, error: outcome.error };
      this.announce();
      void this.check(row);
      return result;
    });
  }

  private announce(): void {
    try {
      this.updateStateListener?.();
    } catch (error) {
      console.warn("AGENT_RUNTIME_UPDATE_STATE_LISTENER_FAILED", error);
    }
  }

  private runningAgents(row: Row): number {
    return this.dependencies.countRunningAgents(row.strategy.runtimeKind);
  }

  private requireRow(runtimeKind: AgentRuntimeKind): Row {
    this.assertOpen();
    const row = this.rows.get(runtimeKind);
    if (!row) throw new AgentRuntimeError("AGENT_RUNTIME_UNKNOWN", `Unknown agent runtime '${runtimeKind}'.`);
    return row;
  }

  private requireIdleInstalledRow(runtimeKind: AgentRuntimeKind): Row {
    const row = this.requireRow(runtimeKind);
    if (!row.installed || !row.installedVersion) {
      throw new AgentRuntimeError("AGENT_RUNTIME_NOT_INSTALLED", "This runtime is not installed.");
    }
    if (row.changingAccount || row.operation?.state === "running") {
      throw new AgentRuntimeError("AGENT_RUNTIME_BUSY", "This runtime is already updating or signing in.");
    }
    return row;
  }

  private assertOpen(): void {
    if (this.closed) throw new AgentRuntimeError("AGENT_RUNTIMES_CLOSED", "The server is shutting down.");
  }
}

let configuredService: AgentRuntimeStatusService | null = null;

/** Binds the studio server's service for the GraphQL resolver; `close()` unbinds it and stops its processes. */
export const configureAgentRuntimeStatusService = (
  service: AgentRuntimeStatusService,
): Readonly<{ close(): Promise<void> }> => {
  if (configuredService) throw new Error("The agent runtime status service is already configured.");
  configuredService = service;
  return Object.freeze({
    close: async () => {
      if (configuredService === service) configuredService = null;
      await service.close();
    },
  });
};

export const getAgentRuntimeStatusService = (): AgentRuntimeStatusService => {
  if (!configuredService) throw new Error("The agent runtime status service is not configured.");
  return configuredService;
};
