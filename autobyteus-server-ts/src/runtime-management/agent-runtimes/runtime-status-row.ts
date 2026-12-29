import type { SignInTerminal } from "./runtime-sign-in-terminal.js";
import type { AgentRuntimeInstaller, RuntimeInstallOperation } from "./agent-runtime-installer.js";
import type { RuntimeAccounts } from "../runtime-accounts/runtime-accounts.js";
import type { AgentRuntimeSignInReader } from "./agent-runtime-sign-in-reader.js";
import type { AgentRuntimeStrategy } from "./agent-runtime-strategy.js";
import type { AgentRuntimeKind, AgentRuntimeOperation, AgentRuntimeUpdateState, RuntimeNewerChannel } from "./agent-runtime-types.js";
import type { RuntimeProcessOperation } from "./runtime-process-operation.js";
import type { RuntimeAccountReadings } from "./runtime-account-readings.js";

/** How many of a runtime's outdated runs could not be stopped. */
export type StoppedRuns = Readonly<{ notStopped: number }>;

export type AgentRuntimeStatusServiceDependencies = Readonly<{
  accounts: RuntimeAccounts;
  /**
   * Stops the runtime's live runs that are not on the present sign-in of the account in use, through their owners, then
   * continues the ones that were working or had stopped at the usage limit. Settles after the stops. `askedBy`: the run
   * whose agent asked for the change; it is stopped after its turn, which this does not wait for.
   */
  restartOutdatedRuns(kind: string, askedBy?: string): Promise<StoppedRuns>;
  strategies: readonly AgentRuntimeStrategy[];
  signInReader: Pick<AgentRuntimeSignInReader, "read" | "readKey">;
  /** Running agents of that runtime on this node: standalone, team, Org and Application agents. */
  countRunningAgents: (runtimeKind: AgentRuntimeKind) => number;
  /** The folder sign-in reads use as cwd (Codex reads its global config there); the home folder by default. */
  homeDirectory?: string;
  /** Where the runtimes come from and how they change: the user's own installs or the node's installs. */
  installer: AgentRuntimeInstaller;
  createTerminal?: (argv: readonly string[], cwd: string, env: NodeJS.ProcessEnv) => SignInTerminal;
  /** Starts a vendor sign-out process. */
  createProcess?: (argv: readonly string[], options: Readonly<{ timeoutMs: number; env: NodeJS.ProcessEnv; discardOutput: boolean }>) => RuntimeProcessOperation;
  /** Whether the runtimes' own logins can open a browser on this node's desktop; by default read once from this process. */
  signInBrowserAvailable?: boolean;
}>;

export type RuntimeStatusRow = {
  readonly strategy: AgentRuntimeStrategy;
  installed: boolean;
  installedVersion: string | null;
  updateState: AgentRuntimeUpdateState;
  latestVersion: string | null;
  channel: string | null;
  newerChannel: RuntimeNewerChannel | null;
  readings: RuntimeAccountReadings;
  changingAccount: boolean;
  terminal: SignInTerminal | null;
  login: Promise<void> | null;
  closing: boolean;
  operation: AgentRuntimeOperation | null;
  /** The running operation's work: a sign-in process or an installer operation. */
  work: Pick<RuntimeInstallOperation, "latestLine" | "cancel"> & Readonly<{ finished: Promise<unknown> }> | null;
  checking: "versions" | "withAccount" | null;
  /** Each check takes the next number; a result is written only while its check is the latest. */
  generation: number;
  checkedAt: Date | null;
};
