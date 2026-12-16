import type { NodeRuntimesReading } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import type { RouterChoice } from "./router-choice.js";

/**
 * The Task a fresh delegated copy serves (design § SR-014 D1): a Project Task (key, Project, title), or a Task with no
 * Project (no key; its title is the first line of its description). `taskId` is null only while a description-only
 * delegation's own Task does not exist yet: the Task side creates it when the copy is linked, after placement.
 */
export type DelegationTaskIdentity = Readonly<{
  taskId: string | null;
  taskKey: string | null;
  projectId: string | null;
  title: string;
}>;

/** The work a fresh delegated copy is started for, known before its placement is resolved (DS-001). */
export type DelegationWork = Readonly<{
  /** The Task's description (a saved Task's comments follow it), as the copy receives it. */
  text: string;
  /** Caller budget for routing and starting the copy together (absent on older peers). */
  answerWithinMs?: number;
  task: DelegationTaskIdentity;
}>;

/** A layer skipped before routing, as the routing request names it. */
export type RoutingSkippedLayer = Readonly<{
  layer: "agent_default" | "team_default";
  runtimeKind: string | null;
  llmModelIdentifier: string | null;
  detail: string;
}>;

/** One agent the Model Router is asked to choose for (supplement § 5 "What it is told"). */
export type RoutingAgentToChoose = Readonly<{
  /** The agent's address in the copy (the decision tool's key for its choice). */
  address: string;
  agentDefinitionId: string;
  name: string;
  description: string;
  role: string | null;
  skipped: readonly RoutingSkippedLayer[];
  /** A usable runtime-only default's runtime: the choice must stay on it (supplement § 3.2); null otherwise. */
  requiredRuntime: string | null;
}>;

/** A member of the copy that its own or its Team's default already covers. */
export type RoutingCoveredAgent = Readonly<{
  address: string;
  runtimeKind: string;
  llmModelIdentifier: string;
  source: "agent_default" | "team_default";
}>;

/** One delegation's routing: its agents that steps 1–2 did not cover (the router's runtime request is built from it). */
export type RoutingRequest = Readonly<{
  work: DelegationWork;
  target: Readonly<{ kind: "agent" | "agent_team"; name: string; description: string }>;
  agents: readonly RoutingAgentToChoose[];
  covered: readonly RoutingCoveredAgent[];
  /** The copy's workspace, where a chosen launch's model and settings are checked (AR-008). */
  workspaceRootPath: string;
}>;

/**
 * The outcome of asking the node's Model Router: a valid choice for every asked agent; the router is not active (and
 * why); or it could not choose (and why). Each is an explicit result (Principle 13), never a missing value.
 */
export type ModelRoutingOutcome =
  | Readonly<{ kind: "chosen"; choices: readonly RouterChoice[] }>
  | Readonly<{ kind: "not_active"; reason: string }>
  | Readonly<{ kind: "failed"; reason: string }>;

/**
 * Routing for one delegation while Model Routing is on. It holds the node's runtime facts read for this delegation
 * (the launch usability rule's U3 and U4b; null when they could not be read) and its routing budget, which started
 * when the delegation was opened (QR-001).
 */
export type DelegationRouting = Readonly<{
  facts: NodeRuntimesReading | null;
  /**
   * Why the node's Model Router cannot choose now (supplement § 4, as the delegation note words it); null when it is
   * active. A runtime-only default is routed on its runtime only while the router is active (§ 3.2).
   */
  notActiveReason: string | null;
  /**
   * Auto-approve, as `openDelegation` read the mode (one read per delegation; autobyteus-771 SR-016): off, a start for a
   * peer node only asks the router for a proposal and the delegating node's card decides (DEC-019).
   */
  autoApprove: boolean;
  /** `not_active` with `notActiveReason` when the router is not active. */
  route(request: RoutingRequest): Promise<ModelRoutingOutcome>;
}>;

/** The port `agent-collaboration` resolves launches through (design § Dependency Rules). */
export interface ModelRouterPort {
  /**
   * Model Routing on: reads the node's runtime facts once and starts this delegation's routing budget. Off: null,
   * with nothing read (REQ-002, DEC-022).
   */
  openDelegation(answerWithinMs?: number): Promise<DelegationRouting | null>;
}

/** A server that does not compose Model Routing (an application execution scope, a unit test): always off. */
export const NO_MODEL_ROUTING: ModelRouterPort = Object.freeze({ openDelegation: async () => null });
