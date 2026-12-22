import type { AccountsMode } from "../runtime-accounts/runtime-account-types.js";
import type { RuntimeKind } from "../runtime-kind-enum.js";

/** The five external runtimes the Agent Runtimes page shows, in page order. */
export type AgentRuntimeKind =
  | RuntimeKind.CODEX_APP_SERVER
  | RuntimeKind.CLAUDE_AGENT_SDK
  | RuntimeKind.ANTIGRAVITY_CLI
  | RuntimeKind.GROK_BUILD
  | RuntimeKind.DEEPSEEK_HARNESS;

export type AgentRuntimeAccountEntry = Readonly<{
  id: string; own: boolean; email: string | null; organization: string | null; active: boolean; state: AgentRuntimeAccountState;
}>;

export type SignInOutcome = "added" | "signedIn" | "signedInAsOther" | "listedTwice"
  | "alreadyListed" | "alreadyListedSignedOut" | "notConfirmed";

export type AgentRuntimeUpdateState = "checking" | "upToDate" | "updateAvailable" | "checkFailed" | "notChecked";

/** `notApplicable`: not installed, or Codex with a provider that needs no OpenAI sign-in (DEC-008). */
export type AgentRuntimeAccountState = "checking" | "signedIn" | "signedOut" | "unknown" | "notApplicable";

/**
 * BROWSER: the page starts the runtime's own login. COMMAND_LINE: the user signs in from its command line.
 * API_KEY_SETTING: the runtime always uses a provider key, chosen in Settings → Key Vault (DeepSeek Harness).
 */
export type AgentRuntimeSignInRoute = "browser" | "commandLine" | "apiKeySetting";

/** A version skipped by Update after a failed start. The user can retry it with Switch. */
export type RuntimeSkippedVersion = Readonly<{ version: string }>;

/**
 * `update` and `switchChannel` change the installed version; `install` installs a missing runtime (node installs).
 * `error`: the installer's text (a vendor's or package manager's own output, ANSI stripped, at most 4 KB).
 */
export type AgentRuntimeOperation =
  | Readonly<{ kind: "update" | "switchChannel"; state: "running"; command: string; step: string | null; fromVersion: string }>
  | Readonly<{ kind: "update" | "switchChannel"; state: "succeeded"; command: string; fromVersion: string; toVersion: string }>
  | Readonly<{ kind: "update" | "switchChannel"; state: "failed"; command: string; fromVersion: string; error: string }>
  | Readonly<{ kind: "install"; state: "running"; command: string; step: string | null }>
  | Readonly<{ kind: "install"; state: "succeeded"; command: string; toVersion: string }>
  | Readonly<{ kind: "install"; state: "failed"; command: string; error: string }>
  | Readonly<{ kind: "signIn"; accountId: string | null; state: "running" | "didNotFinish" }>
  | Readonly<{ kind: "signIn"; accountId: string | null; state: "finished"; outcome: SignInOutcome; outcomeAccountId: string | null }>;

/** A newer version on a different channel. Only the user's explicit Switch action installs it. */
export type RuntimeNewerChannel = Readonly<{
  channel: string;
  version: string;
  /** Null when the node installs its own copy, without a user command. */
  switchArgv: readonly string[] | null;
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
  /** Node installs: the version skipped by Update; null on user installs. */
  skippedVersion: RuntimeSkippedVersion | null;
  accounts: AgentRuntimeAccountEntry[];
  accountsMode: AccountsMode;
  signInRoute: AgentRuntimeSignInRoute;
  installInstructionsUrl: string;
  runningAgentCount: number;
  operation: AgentRuntimeOperation | null;
  /** A version or sign-in check is running, independently of the last readings shown. */
  checkInProgress: boolean;
  /**
   * A Switch or Remove of one of its accounts is running: up from before its first wait until just before it answers.
   * A reader that lost that answer knows from it that the account in use may still change.
   */
  accountChangeInProgress: boolean;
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
   * The newest version when newer than the installed one, else the installed one; null when unknown.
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
