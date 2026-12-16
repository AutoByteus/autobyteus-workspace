import type { LaunchSettings } from "./router-choice.js";

/** A runtime and model, as a switch moves between them. */
export type SwitchLaunch = Readonly<{ runtimeKind: string; llmModelIdentifier: string }>;

/** A launch with its settings (contract § 1): what a proposal offers and a switch moves to. */
export type ProposedLaunch = Readonly<{ runtimeKind: string; llmModelIdentifier: string; llmConfig: LaunchSettings }>;

/** A runtime usable now and its usable models (installed, signed in, offered, not blocked). */
export type UsableRuntime = Readonly<{ runtimeKind: string; models: readonly string[] }>;

/** One agent definition's launches on one runtime and model in the last 30 days (C-8). */
export type AgentLaunchHistoryEntry = Readonly<{ runtimeKind: string; llmModelIdentifier: string; runs: number; lastUsedAt: string }>;

/** Who proposed a launch (contract § 4): the Model Router, this agent's history, or the node's most used. */
export const PROPOSED_BY = ["model_router", "agent_history", "node_fallback"] as const;
export type ProposedBy = typeof PROPOSED_BY[number];
export const isProposedBy = (value: unknown): value is ProposedBy => PROPOSED_BY.some(source => value === source);
/** How far back an agent's launches count for a history pick (C-8). */
export const AGENT_LAUNCH_HISTORY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
