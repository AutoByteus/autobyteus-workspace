import type { RuntimeInstallOperation } from "./agent-runtime-installer.js";
import type { AgentRuntimeStatusServiceDependencies, RuntimeStatusRow as Row } from "./runtime-status-row.js";
import { RuntimeAccountActions } from "./runtime-account-actions.js";
import { RuntimeAccountReadings } from "./runtime-account-readings.js";
import { RuntimeAccountError } from "../runtime-accounts/runtime-account-types.js";
import os from "node:os";
import type { RuntimeKey } from "../../credential-proxy/provider-relays/provider-relay-access.js";
import type {
  AgentRuntimeKind, AgentRuntimeStatus,
  RuntimeSkippedVersion, RuntimeUpdateRefusal, RuntimeUpdateResult, RuntimeUpdateState,
} from "./agent-runtime-types.js";
import { getCommandSessionFactory } from "autobyteus-ts";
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
  | "AGENT_RUNTIMES_CLOSED";

/** A refused action; its message is safe to show (it never carries vendor output). */
export class AgentRuntimeError extends Error {
  constructor(readonly code: AgentRuntimeErrorCode, message: string) {
    super(message);
    this.name = "AgentRuntimeError";
  }
}

type CheckScope = "versions" | "withAccount";

const skippedMessage = (skipped: RuntimeSkippedVersion | null | undefined): string => !skipped
  ? "This version was skipped on this node."
  : `Version ${skipped.version} was skipped on this node: it did not start.`;

const REFUSAL_ERRORS: Record<RuntimeUpdateRefusal["reason"], (agents: number, skipped?: RuntimeSkippedVersion | null) => AgentRuntimeError> = {
  NOT_INSTALLED: () => new AgentRuntimeError("AGENT_RUNTIME_NOT_INSTALLED", "This runtime is not installed."),
  BUSY: () => new AgentRuntimeError("AGENT_RUNTIME_BUSY", "This runtime is already updating or signing in."),
  AGENTS_RUNNING: (agents) =>
    new AgentRuntimeError("AGENT_RUNTIME_AGENTS_RUNNING", `Update unavailable while ${agents} agent(s) are running.`),
  VERSION_SKIPPED: (_agents, skipped) => new AgentRuntimeError("AGENT_RUNTIME_VERSION_SKIPPED", skippedMessage(skipped)),
};

/**
 * The Agent Runtimes page's state for this node: per runtime its installed version, newest
 * version, sign-in state and at most one running operation (update, install, switch or
 * sign-in). Updates, installs and switches go through the injected installer, which settles a
 * verified outcome; this service owns the rows and the refusals. Checks run independently per
 * runtime; the page polls `list()`, which never starts work.
 */
export class AgentRuntimeStatusService extends RuntimeAccountActions {
  private readonly rows: ReadonlyMap<AgentRuntimeKind, Row>;
  private readonly browserAvailable: boolean;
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
      changingAccount: false, terminal: null, login: null, closing: false,
      readings: new RuntimeAccountReadings(dependencies.accounts, dependencies.signInReader, strategy, dependencies.homeDirectory ?? os.homedir()),
      operation: null,
      work: null,
      checking: null,
      generation: 0,
      checkedAt: null,
    } satisfies Row]));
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
    return [...this.rows.values()].map((row) => ({
      runtimeKind: row.strategy.runtimeKind,
      installed: row.installed,
      installedVersion: row.installedVersion,
      updateState: row.updateState,
      latestVersion: row.latestVersion,
      channel: row.channel,
      newerChannel: row.newerChannel,
      skippedVersion: this.dependencies.installer.skippedVersionOf(row.strategy.runtimeKind),
      accounts: row.readings.list(row.installed), accountsMode: row.readings.mode,
      signInRoute: row.strategy.signInRoute,
      installInstructionsUrl: row.strategy.installInstructionsUrl,
      runningAgentCount: this.runningAgents(row),
      operation: row.operation?.kind !== "signIn" && row.operation?.state === "running"
        ? { ...row.operation, step: row.work?.latestLine() ?? null }
        : row.operation,
      checkInProgress: row.checking !== null,
      accountChangeInProgress: row.changingAccount,
      checkedAt: row.checkedAt,
    }));
  }

  /** The node's key for this runtime, if it uses one. */
  readKey(runtimeKind: AgentRuntimeKind): Promise<RuntimeKey | null> {
    return this.dependencies.signInReader.readKey(runtimeKind);
  }

  /**
   * A user-started check (page open, Check again): clears finished update/sign-in results and
   * checks idle runtimes, promoting an ongoing version check to include sign-in. Settles once new
   * installed versions are read; newest versions and sign-in states arrive independently later.
   */
  async checkAll(): Promise<void> {
    this.assertOpen();
    const installReads: Promise<void>[] = [];
    for (const row of this.rows.values()) {
      if (row.changingAccount || row.operation?.state === "running") continue;
      if (row.operation?.state !== "didNotFinish") row.operation = null;
      // A page opened during the background pass still needs its first sign-in reading.
      if (row.checking === "versions") row.checking = "withAccount";
      else if (!row.checking) installReads.push(this.check(row));
    }
    await Promise.all(installReads);
  }

  /** Starts the runtime's update (the page); a refusal throws its error code. */
  startUpdate(runtimeKind: AgentRuntimeKind): void {
    const started = this.beginUpdate(runtimeKind);
    if ("result" in started) {
      throw REFUSAL_ERRORS[started.reason](started.runningAgents, this.dependencies.installer.skippedVersionOf(runtimeKind));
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
   * A background check (the update notifications' pass): reads the
   * installed and newest versions only, never the sign-in (which for Codex starts its app-server),
   * and keeps finished operation and sign-in results. Skipped while the runtime is checking or has
   * a running operation. A runtime found missing is installed when the installer allows it (DS-009).
   */
  async checkInBackground(runtimeKind: AgentRuntimeKind): Promise<void> {
    const row = this.requireRow(runtimeKind);
    if (row.checking || row.changingAccount || row.operation?.state === "running") return;
    return this.check(row, "versions");
  }

  /** A change of active copy invalidates the current check, including any pending account read. */
  async recheckChangedCopy(runtimeKind: AgentRuntimeKind): Promise<void> {
    const row = this.requireRow(runtimeKind);
    if (!row.checking && row.operation?.state === "running") return;
    this.clearNewest(row);
    return this.check(row, row.checking ?? "versions");
  }

  /** Each runtime's update facts, in page order. Reads only. */
  listUpdateStates(): RuntimeUpdateState[] {
    return [...this.rows.values()].map((row) => ({
      runtimeKind: row.strategy.runtimeKind,
      checked: row.checkedAt !== null,
      installedVersion: row.installedVersion,
      latestVersion: row.updateState === "updateAvailable" ? row.latestVersion
        : row.updateState === "upToDate" ? row.installedVersion : null,
      checkFailed: row.updateState === "checkFailed",
      lastCheckedAt: row.checkedAt,
    }));
  }

  /** One listener, told after a check finished or an update settled. */
  setUpdateStateListener(listener: (() => void) | null): void {
    this.updateStateListener = listener;
  }

  identities(kind: AgentRuntimeKind) { return this.requireRow(kind).readings.identities(); }
  terminal(kind: string) { return this.rows.get(kind as AgentRuntimeKind)?.terminal; }

  async discardLeftovers() {
    if (![...this.rows.values()].some(row => row.readings.local)) return;
    for (const add of this.dependencies.accounts.leftoverAdds()) {
      const row = this.rows.get(add.runtimeKind as AgentRuntimeKind);
      if (!row?.readings.local) continue;
      try { await this.discard(row, add); }
      catch { console.warn("RUNTIME_ADD_DISCARD_FAILED", add.runtimeKind); }
    }
  }

  /**
   * The one switch of the account in use, for the page and for an agent. `askedBy`: the run whose agent asked; it is
   * stopped last (autobyteus-979).
   */
  async useAccount(kind: AgentRuntimeKind, id: string, askedBy?: string) {
    const row = this.requireRow(kind);
    // Nothing has checked the runtime since the start (or its first check still runs). Read before the refusals below:
    // no wait may come between "no other change is in progress" and claiming the row.
    if (row.checkedAt === null) await this.readInstalledVersion(row);
    if (!row.installed) throw REFUSAL_ERRORS.NOT_INSTALLED(0);
    if (row.changingAccount) throw REFUSAL_ERRORS.BUSY(0);
    return this.change(row, async () => {
      const { state } = await row.readings.check(id, () => !this.closed);
      if (state === "unknown") throw new RuntimeAccountError("ACCOUNT_SIGN_IN_UNREADABLE");
      if (state !== "signedIn") throw new RuntimeAccountError("ACCOUNT_NOT_SIGNED_IN");
      // Written first: what starts from here on starts on the new account.
      this.dependencies.accounts.use(kind, id);
      const { notStopped } = await this.dependencies.restartOutdatedRuns(kind, askedBy);
      return { agentsNotStopped: notStopped, accountInUse: this.dependencies.accounts.list(kind).find((account) => account.id === id)! };
    });
  }

  async removeAccount(kind: AgentRuntimeKind, id: string) {
    const row = this.requireIdleInstalledRow(kind, id);
    return this.change(row, () => this.signOutAndRemove(row, kind, id));
  }

  addAccount(kind: AgentRuntimeKind) { return this.startSignIn(kind, null); }

  async startSignIn(runtimeKind: AgentRuntimeKind, accountId: string | null): Promise<void> {
    const row = this.requireRow(runtimeKind);
    const mode = row.readings.mode;
    const restricted = mode === "OWN_ONLY" && accountId !== "default";
    if (mode === "UNREADABLE" || (restricted && this.dependencies.accounts.supports(runtimeKind))) {
      throw new RuntimeAccountError("ACCOUNTS_UNREADABLE");
    }
    if (!row.strategy.signInArgv || mode === "STATE_ONLY" || restricted || !this.browserAvailable ||
        !(this.dependencies.createTerminal || getCommandSessionFactory())) {
      throw new AgentRuntimeError("AGENT_RUNTIME_SIGN_IN_UNSUPPORTED", "Cannot sign in on this node.");
    }
    if (row.checkedAt === null && !row.checking) await this.readInstalledVersion(row);
    this.requireIdleInstalledRow(runtimeKind);
    this.beginLogin(row, accountId);
  }

  async endSignIn(kind: AgentRuntimeKind) {
    const row = this.requireRow(kind);
    if (row.operation?.kind !== "signIn") return;
    if (row.login) {
      row.closing = true;
      row.terminal?.end();
      await row.login;
    } else {
      row.terminal = null;
      row.operation = null;
    }
  }

  /** Server close: no new work; every running operation is stopped (QR-003). */
  async close(): Promise<void> {
    this.closed = true;
    for (const row of this.rows.values()) row.terminal?.end();
    await Promise.all([...this.rows.values()].map(row => row.login));
    const running = [...this.rows.values()].map((row) => row.work).filter((work) => work !== null);
    for (const work of running) work.cancel();
    await Promise.all(running.map((work) => work.finished));
  }

  private async check(row: Row, scope: CheckScope = "withAccount"): Promise<void> {
    const generation = ++row.generation;
    const current = () => row.generation === generation && !this.closed;
    row.checking = scope;
    row.updateState = "checking";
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
    if (row.checking === "versions") {
      await latest;
      if (!current()) return;
      if (row.checking === "versions") return this.finishCheck(row);
    }
    const account = Promise.all(row.readings.list().map(a => row.readings.check(a.id, current)));
    // The installed version is known: the caller settles now; the rest finishes on its own.
    void Promise.allSettled([latest, account]).then(() => { if (current()) this.finishCheck(row); });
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
      this.clearNewest(row);
    }
  }

  private clearNewest(row: Row): void {
    row.latestVersion = null;
    row.channel = null;
    row.newerChannel = null;
  }

  /** Whether a runtime no check has finished for is installed; the rest of its row is a check's to fill. */
  private async readInstalledVersion(row: Row): Promise<void> {
    const { version } = await this.readInstalled(row);
    row.installedVersion = version;
    row.installed = version !== null;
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
    row.checking = null;
    row.checkedAt = new Date();
    this.announce();
  }

  /**
   * A runtime found missing: not checked, and installed now when the installer allows it (DS-009).
   * The install's row shows its progress; success re-checks the row, failure waits for the next check.
   */
  private markNotInstalled(row: Row): void {
    row.updateState = "notChecked";
    this.clearNewest(row);
    row.readings.reset();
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
    const skipped = this.dependencies.installer.skippedVersionOf(runtimeKind);
    if (skipped && skipped.version === row.latestVersion) {
      return { result: "refused", reason: "VERSION_SKIPPED", runningAgents: agents };
    }
    const fromVersion = row.installedVersion;
    const executable = row.strategy.resolveExecutable();
    const operation = this.dependencies.installer.startUpdate(row.strategy, executable, fromVersion, row.latestVersion ?? fromVersion);
    return this.runChange(row, "update", operation, fromVersion);
  }

  /**
   * One rule for an update or switch, whichever installer settled it: the row shows
   * "from X to Y" or the installer's text, and is re-checked (the re-check keeps that result, AR-006).
   */
  private runChange(
    row: Row, kind: "update" | "switchChannel", operation: RuntimeInstallOperation, fromVersion: string,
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

  private requireIdleInstalledRow(runtimeKind: AgentRuntimeKind, removingId?: string): Row {
    const row = this.requireRow(runtimeKind);
    if (!row.installed || !row.installedVersion) {
      throw new AgentRuntimeError("AGENT_RUNTIME_NOT_INSTALLED", "This runtime is not installed.");
    }
    const otherSignIn = removingId !== undefined && row.operation?.kind === "signIn" && row.operation.accountId !== removingId;
    if (row.changingAccount || (row.operation?.state === "running" && !otherSignIn)) {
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

/** The bound service; null on a server that does not compose it. */
export const findAgentRuntimeStatusService = (): AgentRuntimeStatusService | null => configuredService;

export const getAgentRuntimeStatusService = (): AgentRuntimeStatusService => {
  if (!configuredService) throw new Error("The agent runtime status service is not configured.");
  return configuredService;
};
