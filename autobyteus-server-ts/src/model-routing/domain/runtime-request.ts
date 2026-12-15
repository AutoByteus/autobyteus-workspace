import type { UsageLimitReachedData } from "../../run-events/run-event-types.js";
import type { DelegationWork, RoutingSkippedLayer } from "./model-routing-types.js";
import type { SwitchLaunch, UsableRuntime } from "./runtime-switch-types.js";

/** A launch's model settings (`llmConfig`): `{}` for a model with none or its defaults (contract § 1). */
export type LaunchSettings = Readonly<Record<string, unknown>>;

/** Why one agent needs a launch (contract § 2): no usable default at a start, or a usage limit mid-run. */
export type RuntimeRequestNeed =
  | Readonly<{ kind: "no_usable_default"; skipped: readonly RoutingSkippedLayer[] }>
  | Readonly<{ kind: "usage_limit"; data: UsageLimitReachedData }>;

/**
 * One agent a runtime request asks a launch for (contract § 6). The router's text adds the agent's launches of the last
 * 30 days and its earlier switches, read by its definition.
 */
export type RuntimeRequestAgent = Readonly<{
  /** The key of its choice: the agent's address in a delegated copy, or the switching run's agent name. */
  address: string;
  agentDefinitionId: string;
  name: string;
  role: string | null;
  description: string | null;
  why: RuntimeRequestNeed;
  /** A usable runtime-only default's runtime: the choice must stay on it (supplement § 3.2); null otherwise. */
  mustStayOn: string | null;
}>;

/** A member of the copy that its own or its Team's default already covers (context for the router). */
export type RuntimeRequestCoveredMember = Readonly<{
  address: string;
  runtimeKind: string;
  llmModelIdentifier: string;
  source: "agent_default" | "team_default";
}>;

/**
 * Where a chosen launch is checked (AR-008): a start is a fresh launch in the copy's workspace; a switch continues the
 * failed run in its workspace, so a model of the failed runtime is checked as that run's next model.
 */
export type RuntimeRequestLaunchContext =
  | Readonly<{ kind: "start"; workspaceRootPath: string }>
  | Readonly<{ kind: "switch"; workspaceRootPath: string; failed: SwitchLaunch }>;

/**
 * One runtime request (contract § 6, "Runtime request <id>"): every agent that needs a launch, with why, the runtimes and
 * models usable now, the context, and the moment the router's answer is due (`deadlineAt`, epoch ms).
 */
export type RuntimeRequest = Readonly<{
  agents: readonly RuntimeRequestAgent[];
  covered: readonly RuntimeRequestCoveredMember[];
  /** The delegation's Task and target; null for a switch. */
  delegation: Readonly<{ work: DelegationWork; target: Readonly<{ kind: "agent" | "agent_team"; name: string; description: string }> }> | null;
  /** The delegating run's launch on this node; null for a switch or a copy started for a peer node. */
  delegatingLaunch: SwitchLaunch | null;
  usable: readonly UsableRuntime[];
  launchContext: RuntimeRequestLaunchContext;
  deadlineAt: number;
}>;

/**
 * The router's launch for one agent, checked (contract § 6). Not the delegator's `RuntimeChoice` (`runtime_model`,
 * GLOSSARY): this one the Model Router proposes.
 */
export type RouterChoice = Readonly<{
  address: string;
  runtimeKind: string;
  llmModelIdentifier: string;
  /** The checked settings, as the model's schema normalized them; `{}` when it has none. */
  llmConfig: LaunchSettings;
  /** The router's short free-text label, trimmed, 1–40 characters. */
  taskKind: string;
  /** One sentence. */
  reason: string;
}>;

/** A runtime request's result: a checked launch for every agent, or why there is none. */
export type RuntimeRequestOutcome =
  | Readonly<{ kind: "chosen"; choices: readonly RouterChoice[] }>
  | Readonly<{ kind: "failed"; reason: string }>;
