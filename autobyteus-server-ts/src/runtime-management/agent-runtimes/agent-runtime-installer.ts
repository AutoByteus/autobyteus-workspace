import type { AgentRuntimeStrategy } from "./agent-runtime-strategy.js";
import type { AgentRuntimeKind, NewestVersionReading, RuntimeNewerChannel, RuntimeSkippedVersion } from "./agent-runtime-types.js";

/**
 * How one operation ended, already verified by the installer: `installed` names the version now active, read as
 * AutoByteus runs it; `failed` comes after any rollback and skip, and its text is shown on the row and recorded.
 */
export type RuntimeInstallOutcome =
  | Readonly<{ result: "installed"; version: string }>
  | Readonly<{ result: "failed"; error: string }>;

/** One running update, install or return to the previous version. `finished` never rejects. */
export type RuntimeInstallOperation = Readonly<{
  /** Its label: "codex update" (user installs) or "install codex 0.178.0" (node installs). */
  command: string;
  /** The latest progress line of its running process. */
  latestLine(): string | null;
  cancel(): void;
  finished: Promise<RuntimeInstallOutcome>;
}>;

/** The node's kept copies of one agent runtime besides the active one. */
export type RuntimeCopies = Readonly<{ previousVersion: string | null; skipped: RuntimeSkippedVersion | null }>;

/**
 * Where a node's agent runtimes come from and how they change: the user's own installs (the vendors' commands) or
 * the node's installs (AutoByteus installs, checks and switches copies). The status service knows only this port.
 */
export interface AgentRuntimeInstaller {
  /** The newest installable version and any channel information; throws if the version is unreadable. */
  readNewestVersion(strategy: AgentRuntimeStrategy, executable: string): Promise<NewestVersionReading>;
  startUpdate(strategy: AgentRuntimeStrategy, executable: string, fromVersion: string, toVersion: string): RuntimeInstallOperation;
  /** Only a switch requested by the user, using the offer from this runtime's latest check. */
  startSwitchChannel(
    strategy: AgentRuntimeStrategy, executable: string, fromVersion: string, newerChannel: RuntimeNewerChannel,
  ): RuntimeInstallOperation;
  /** Null on user installs, or when installs are not allowed now. */
  startInstall(strategy: AgentRuntimeStrategy): RuntimeInstallOperation | null;
  /** Called only when `copiesOf(kind).previousVersion` is not null. */
  startUsePrevious(strategy: AgentRuntimeStrategy): RuntimeInstallOperation;
  /** Null on user installs. */
  copiesOf(runtimeKind: AgentRuntimeKind): RuntimeCopies | null;
  /** Told the kind whose active copy changed outside a row operation; user installs never call it. */
  setCopiesChangedListener(listener: ((runtimeKind: AgentRuntimeKind) => void) | null): void;
}
