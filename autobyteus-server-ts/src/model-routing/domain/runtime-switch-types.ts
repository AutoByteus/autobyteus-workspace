import type { LaunchSettings } from "./router-choice.js";

/** A runtime and model, as a switch moves between them. */
export type SwitchLaunch = Readonly<{ runtimeKind: string; llmModelIdentifier: string }>;

/** A launch with its settings (contract § 1): what a proposal offers and a switch moves to. */
export type ProposedLaunch = Readonly<{ runtimeKind: string; llmModelIdentifier: string; llmConfig: LaunchSettings }>;

/** A runtime usable now and its usable models (installed, signed in, offered, not blocked, not exhausted). */
export type UsableRuntime = Readonly<{ runtimeKind: string; models: readonly string[] }>;

/** One agent definition's launches on one runtime and model in the last 30 days (C-8). */
export type AgentLaunchHistoryEntry = Readonly<{ runtimeKind: string; llmModelIdentifier: string; runs: number; lastUsedAt: string }>;

export type SwitchOutcomeKind = "switched" | "no_fallback" | "switch_failed";
/** Who proposed a launch (contract § 4): the Model Router, this agent's history, or the node's most used. */
export const PROPOSED_BY = ["model_router", "agent_history", "node_fallback"] as const;
export type ProposedBy = typeof PROPOSED_BY[number];
export const isProposedBy = (value: unknown): value is ProposedBy => PROPOSED_BY.some(source => value === source);
/** Who chose the launch a run switched to: a strategy (auto-approve), or the person's tap (autobyteus-771). */
export type SwitchChosenBy = ProposedBy | "person";

/**
 * One handled usage-limit switch (autobyteus-646 C-2; contract § 7), in `<appData>/model-routing/switches_*.jsonl`. `to`
 * is null when there was no fallback, and so is `chosenBy` (nothing chose). `to.llmConfig`, `proposedBy` and `accepted`
 * are absent on lines written before autobyteus-771.
 */
export type SwitchRecord = Readonly<{
  at: string;
  agentRunId: string;
  agentDefinitionId: string;
  from: SwitchLaunch;
  to: (SwitchLaunch & Readonly<{ llmConfig?: LaunchSettings }>) | null;
  chosenBy: SwitchChosenBy | null;
  /** The router's one sentence, or "most used by this agent in the last 30 days". */
  reason: string | null;
  /** Why the router could not choose; null when it chose (or was not asked). */
  routerFailure: string | null;
  outcome: SwitchOutcomeKind;
  /** A person's switch: who proposed what the card preselected; null when no proposal was stored. */
  proposedBy?: ProposedBy | null;
  /** A person's switch: whether the person took the stored proposal (runtime, model and settings); null without one. */
  accepted?: boolean | null;
}>;

/** How far back an agent's launches and earlier switches count (C-2 reads, C-8). */
export const AGENT_LAUNCH_HISTORY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
