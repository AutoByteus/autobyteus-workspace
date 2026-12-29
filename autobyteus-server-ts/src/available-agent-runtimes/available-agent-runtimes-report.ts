import type { modelSettingsView } from "../llm-management/services/model-config-schema-validation.js";

/**
 * The answer of `list_available_agent_runtimes` and of GraphQL `availableAgentRuntimes`: only what is useful for
 * choosing (REQ-004). No plans, tiers, credits or vendor texts; an AutoByteus provider's money balance is shown because
 * it is that provider's limit. `AvailableAgentRuntimesReport`, what can run now, names no account; only
 * `AccountsReport`, the list tool's answer to an agent that can switch accounts, does (autobyteus-979).
 */

/** One usage limit: what it covers and its window, how much is left, when it resets (ISO-8601). */
export type UsageLimitView = Readonly<{ name: string; remainingPercent: number | null; resetsAt: string | null }>;

/** Why a model cannot run now: until the reset (null when unknown), by a limit's name or the provider's reason. */
export type ModelBlock = Readonly<{ until: string | null; by: string }>;

export type AvailableModel = Readonly<{
  id: string;
  name: string;
  /** Present where known. */
  contextTokens?: number;
  /** Only on a focused runtime read. */
  settings?: Readonly<ReturnType<typeof modelSettingsView>>;
  /** A limit reported by the runtime or provider itself. */
  blocked?: ModelBlock;
}>;

export type ExternalAgentRuntimeKindName = "codex_app_server" | "claude_agent_sdk" | "antigravity_cli" | "grok_build" | "deepseek_harness";

/** `unknown: <reason>`: a step failed or timed out; nothing is guessed (REQ-007). */
export type UnknownText = `unknown: ${string}`;

export type ExternalAgentRuntimeEntry = Readonly<{
  accountIdentityId?: string;
  runtime: ExternalAgentRuntimeKindName;
  name: string;
  /**
   * Present only when the sign-in step could not tell: the runtime is listed because it is not known to be signed out
   * (DEC-002). Shown as "sign-in could not be checked".
   */
  signIn?: "not checked";
  limits: readonly UsageLimitView[] | "not reported" | UnknownText;
  /** One short sentence from the runtime, only with read limits, when a runtime-specific fact changes how to read them. */
  limitsNote?: string;
  /** Never an empty list: a runtime whose models cannot be read says why. */
  models: readonly AvailableModel[] | UnknownText;
}>;

export type AutoByteusProviderEntry = Readonly<{
  /** The provider's display name. */
  provider: string;
  /** "0.14 USD". */
  balance?: string;
  /** Why the provider cannot run now; its models carry the same block. */
  blocked?: string;
  limits?: "not reported" | UnknownText;
  /** `unknown: <reason>`: a keyed discovered provider (custom endpoint) whose models could not be read now. */
  models: readonly AvailableModel[] | UnknownText;
}>;

export type AutoByteusEntry = Readonly<{
  runtime: "autobyteus";
  name: "AutoByteus";
  providers: readonly AutoByteusProviderEntry[];
}>;

export type AvailableAgentRuntimeEntry = ExternalAgentRuntimeEntry | AutoByteusEntry;

export type AvailableAgentRuntimesReport = Readonly<{
  /** When this read started (ISO-8601). */
  checkedAt: string;
  agentRuntimes: readonly AvailableAgentRuntimeEntry[];
}>;

/** An account as the agent and the user tell accounts apart; email and organization only where the vendor reports them. */
export type AccountName = Readonly<{ accountId: string; email?: string; organization?: string }>;

/** One account of a runtime with its own limits; a signed-out account has none. */
export type AccountUsage = AccountName & (
  | Readonly<{ signIn: "signed out" }>
  | Readonly<{ signIn?: "not checked"; limits: ExternalAgentRuntimeEntry["limits"]; limitsNote?: string }>
);

/** A runtime that runs on an account: what it can run now, and every account with its limits. */
export type AccountRuntimeEntry = Readonly<{
  runtime: ExternalAgentRuntimeKindName;
  name: string;
  models: ExternalAgentRuntimeEntry["models"];
  accountInUse: AccountUsage;
  /** In the page's order; absent when the runtime has one account. */
  otherAccounts?: readonly AccountUsage[];
}>;

/** By account: a runtime without an account (AutoByteus, an API key, a relay) keeps its by-runtime entry. */
export type AccountsReport = Readonly<{
  checkedAt: string;
  agentRuntimes: readonly (AvailableAgentRuntimeEntry | AccountRuntimeEntry)[];
}>;

/** `AccountsReport` and the runtimes the same read found signed out, as `NodeRuntimesReading` has them. */
export type NodeAccountsReading = Readonly<{
  report: AccountsReport;
  signedOutRuntimes: ReadonlySet<string>;
}>;

/**
 * The report and the runtimes the same read found installed but signed out (they are left out of the report). Read by
 * the launch usability rule (autobyteus-32 U3, U4b); never part of a tool or page answer.
 */
export type NodeRuntimesReading = Readonly<{
  report: AvailableAgentRuntimesReport;
  signedOutRuntimes: ReadonlySet<string>;
}>;
