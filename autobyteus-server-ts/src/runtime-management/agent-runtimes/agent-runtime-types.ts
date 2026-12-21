import type { RuntimeKind } from "../runtime-kind-enum.js";

/** The five external runtimes the Agent Runtimes page shows, in page order. */
export type AgentRuntimeKind =
  | RuntimeKind.CODEX_APP_SERVER
  | RuntimeKind.CLAUDE_AGENT_SDK
  | RuntimeKind.ANTIGRAVITY_CLI
  | RuntimeKind.GROK_BUILD
  | RuntimeKind.DEEPSEEK_HARNESS;

export type AgentRuntimeAccountEntry = Readonly<{
  id: string; label: string | null; active: boolean; state: AgentRuntimeAccountState; signInCommand: string | null;
  usage: Readonly<{ state: "read" | "not_reported" | "unknown"; limits: readonly {
    name: string; remainingPercent: number | null; resetsAt: string | null;
  }[] }>;
}>;

export type AgentRuntimeUpdateState = "checking" | "upToDate" | "updateAvailable" | "checkFailed" | "notChecked";

/** `notApplicable`: not installed, or Codex with a provider that needs no OpenAI sign-in (DEC-008). */
export type AgentRuntimeAccountState = "checking" | "signedIn" | "signedOut" | "unknown" | "notApplicable";

/**
 * BROWSER: the page starts the runtime's own login. COMMAND_LINE: the user signs in from its command line.
 * API_KEY_SETTING: the runtime always uses a provider key, chosen in Settings → Key Vault (DeepSeek Harness).
 */
export type AgentRuntimeSignInRoute = "browser" | "commandLine" | "apiKeySetting";

/** A version this node will not install until a newer one appears: it failed its check, or the owner went back from it. */
export type RuntimeSkippedVersion = Readonly<{ version: string; reason: "failedCheck" | "wentBack" }>;

/**
 * `update`, `switchChannel` and `usePrevious` change the installed version; `install` installs a missing runtime (node installs).
 * `error`: the installer's text (a vendor's or package manager's own output, ANSI stripped, at most 4 KB).
 */
export type AgentRuntimeOperation =
  | Readonly<{ kind: "update" | "switchChannel" | "usePrevious"; state: "running"; command: string; step: string | null; fromVersion: string }>
  | Readonly<{ kind: "update" | "switchChannel" | "usePrevious"; state: "succeeded"; command: string; fromVersion: string; toVersion: string }>
  | Readonly<{ kind: "update" | "switchChannel" | "usePrevious"; state: "failed"; command: string; fromVersion: string; error: string }>
  | Readonly<{ kind: "install"; state: "running"; command: string; step: string | null }>
  | Readonly<{ kind: "install"; state: "succeeded"; command: string; toVersion: string }>
  | Readonly<{ kind: "install"; state: "failed"; command: string; error: string }>
  | Readonly<{ kind: "signIn"; accountId: string; state: "running" }>
  | Readonly<{ kind: "signIn"; accountId: string; state: "didNotFinish" }>;

/** A newer version on a different channel. Only the user's explicit Switch action installs it. */
export type RuntimeNewerChannel = Readonly<{
  channel: string;
  version: string;
  switchArgv: readonly string[];
}>;

/** The newest version the installer can install and its channel when the vendor names it. */
export type NewestVersionReading = Readonly<{
  version: string;
  channel: string | null;
  newerChannel: RuntimeNewerChannel | null;
}>;

/** One row of the page, as the status service holds it. `installedVersion` is null iff not installed. */
export type AgentRuntimeStatus = Readonly<{
  runtimeKind: AgentRuntimeKind;
  installed: boolean;
  installedVersion: string | null;
  updateState: AgentRuntimeUpdateState;
  latestVersion: string | null;
  channel: string | null;
  newerChannel: RuntimeNewerChannel | null;
  /** Node installs: the kept copy "Use previous version" returns to; null on user installs. */
  previousVersion: string | null;
  /** Node installs: the version not installed until a newer one appears; null on user installs. */
  skippedVersion: RuntimeSkippedVersion | null;
  accounts: AgentRuntimeAccountEntry[];
  supportsAccounts: boolean;
  signInRoute: AgentRuntimeSignInRoute;
  installInstructionsUrl: string;
  runningAgentCount: number;
  operation: AgentRuntimeOperation | null;
  /** When this runtime's last check finished; null before the first one. */
  checkedAt: Date | null;
}>;

/**
 * One runtime's update facts for the update notifications: no status, no operation.
 * `checked` is false until a check in this process read the installed version.
 */
export type RuntimeUpdateState = Readonly<{
  runtimeKind: AgentRuntimeKind;
  checked: boolean;
  /** Null when not installed (or not checked yet). */
  installedVersion: string | null;
  /**
   * The newest version when newer than the installed one, else the installed one; null when unknown. A newest version
   * the owner went back from reads as the installed one; one that failed its check stays the newest (C-11).
   */
  latestVersion: string | null;
  /** The last check could not read the newest version; the installed one is current. */
  checkFailed: boolean;
  lastCheckedAt: Date | null;
}>;

/** `VERSION_SKIPPED`: the newest version is the node's skipped version (C-11). */
export type RuntimeUpdateRefusalReason = "NOT_INSTALLED" | "BUSY" | "AGENTS_RUNNING" | "VERSION_SKIPPED";

/** A refused update: nothing was started. */
export type RuntimeUpdateRefusal = Readonly<{ result: "refused"; reason: RuntimeUpdateRefusalReason; runningAgents: number }>;

/** The result of one update through `AgentRuntimeStatusService.runUpdate`. */
export type RuntimeUpdateResult =
  | RuntimeUpdateRefusal
  | Readonly<{ result: "updated"; fromVersion: string; toVersion: string }>
  /** `error`: the installer's text, as the page shows it. */
  | Readonly<{ result: "failed"; error: string }>;
