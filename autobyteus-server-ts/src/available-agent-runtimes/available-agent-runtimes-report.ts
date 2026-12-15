import type { modelSettingsView } from "../llm-management/services/model-config-schema-validation.js";

/**
 * The answer of `list_available_agent_runtimes` and of GraphQL `availableAgentRuntimes`: only what is useful for
 * choosing (REQ-004). No plans, tiers, credits, account data or vendor texts; an AutoByteus provider's money balance
 * is shown because it is that provider's limit.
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
  /** A usage limit remembered from a failed turn on this node, independently of the reader. */
  exhausted?: Readonly<{ until: string }>;
}>;

export type ExternalAgentRuntimeKindName = "codex_app_server" | "claude_agent_sdk" | "antigravity_cli" | "grok_build" | "deepseek_harness";

/** `unknown: <reason>`: a step failed or timed out; nothing is guessed (REQ-007). */
export type UnknownText = `unknown: ${string}`;

export type ExternalAgentRuntimeEntry = Readonly<{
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

/**
 * The report and the runtimes the same read found installed but signed out (they are left out of the report). Read by
 * the launch usability rule (autobyteus-32 U3, U4b); never part of a tool or page answer.
 */
export type NodeRuntimesReading = Readonly<{
  report: AvailableAgentRuntimesReport;
  signedOutRuntimes: ReadonlySet<string>;
}>;
