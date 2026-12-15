import type { ProposedBy } from "../../model-routing/domain/runtime-switch-types.js";

export type CollaboratorMentionErrorCode =
  | "COLLABORATOR_MENTION_INVALID"
  | "COLLABORATOR_MENTION_UNAVAILABLE";

/** A mention that admission rejects; nothing is committed or delivered. */
export class CollaboratorMentionError extends Error {
  constructor(readonly code: CollaboratorMentionErrorCode, message: string, readonly collaboratorName?: string) {
    super(message);
    this.name = "CollaboratorMentionError";
  }
}

/**
 * A mentioned collaborator that cannot be added on send (REQ-008): nothing is added and the
 * message is not posted. `collaboratorName` is the definition name shown in the notice.
 */
export class CollaboratorAddError extends Error {
  readonly code = "COLLABORATOR_ADD_FAILED";
  /**
   * A `defaults_only` start's refusal for want of a launch (autobyteus-771 UC-007): every agent of the copy without one, so
   * the delegating node's card can ask for each; empty for every other refusal.
   */
  unlaunched: readonly UnlaunchedAgent[] = [];
  constructor(
    readonly collaboratorName: string,
    readonly reason: string,
    /**
     * A `defaults_only` delegated run refused because no layer could run it: why the node's Model Router did not choose either
     * (the delegating node words it, supplement § 6). Absent for every other refusal.
     */
    readonly routerState?: DelegatedRunRouterState,
    /**
     * What the delegating agent can do next when this node refuses its own delegation (autobyteus-500 FU-030); a peer's
     * refusal reaches the delegating node as the peer's reason, without it (the peer's settings are not the agent's).
     */
    readonly nextStep: string | null = null,
  ) {
    super(reason);
    this.name = "CollaboratorAddError";
  }
}

/** An agent of a copy that got no launch on this node: its address in the copy, name and agent definition. */
export type UnlaunchedAgent = Readonly<{ address: string; name: string; agentDefinitionId: string }>;

/** `error` with the agents of its copy that got no launch (a `defaults_only` start's launch refusal). */
export const withUnlaunched = <E extends CollaboratorAddError>(error: E, agents: readonly UnlaunchedAgent[]): E => {
  error.unlaunched = Object.freeze([...agents]);
  return error;
};

/** Why the node's Model Router did not choose for an agent no layer covers: Model Routing is off, or why it is not active. */
export type DelegatedRunRouterState = Readonly<{ kind: "off" }> | Readonly<{ kind: "not_active"; reason: string }>;

/**
 * A target with no configured default runtime and model where there is nothing to inherit (the
 * `defaults_only` launch base): no configured layer, or only an incomplete one, and no active Model Router. It is an
 * add failure, so every existing caller still sees `CollaboratorAddError`.
 */
export class CollaboratorNoDefaultLaunchError extends CollaboratorAddError {
  constructor(collaboratorName: string, readonly targetKind: "agent" | "agent_team", routerState: DelegatedRunRouterState) {
    super(collaboratorName, `There is no default runtime configured for the target ${targetKind === "agent" ? "agent" : "agent team"} ${collaboratorName}`, routerState);
    this.name = "CollaboratorNoDefaultLaunchError";
  }
}

/**
 * A `defaults_only` delegated run whose agents the node's Model Router could not choose for (supplement § 5): nothing starts.
 * `agentName` is the first agent it was asked about; `failure` the router's reason.
 */
export class CollaboratorRouterFailedError extends CollaboratorAddError {
  constructor(collaboratorName: string, readonly agentName: string, readonly failure: string) {
    super(collaboratorName, failure);
    this.name = "CollaboratorRouterFailedError";
  }
}

/** What a peer node proposes for one agent that needs a launch (autobyteus-771 SR-016): the router's choice, or a history pick. */
export type LaunchSuggestion = Readonly<{
  runtimeKind: string;
  llmModelIdentifier: string;
  /** The router's checked settings; null for none (a history pick, or a model without settings). */
  llmConfig: Readonly<Record<string, unknown>> | null;
  proposedBy: ProposedBy;
  /** The router's one sentence; null for a history pick. */
  reason: string | null;
}>;

/**
 * A `defaults_only` delegated run (a start for a peer node) with Model Routing on and auto-approve off on this node
 * (autobyteus-771 DEC-019, SR-016): the router was asked for a proposal only, and nothing starts. One entry per agent no
 * explicit launch or default covers, with the router's proposal, or its history pick and the router's failure. The
 * receiver words it as `AGENT_NEEDS_LAUNCH`; the delegating node's card decides.
 */
export class CollaboratorNeedsLaunchError extends CollaboratorAddError {
  constructor(collaboratorName: string, readonly needs: readonly Readonly<{
    address: string; name: string; suggestion: LaunchSuggestion | null; routerFailure: string | null;
  }>[]) {
    super(collaboratorName, `${needs.length === 1 ? "An agent needs" : `${needs.length} agents need`} a launch chosen on the delegating node: auto-approve is off here.`);
    this.name = "CollaboratorNeedsLaunchError";
  }
}

/** `delegate_task` to an address that is not mounted and not an available agent of this run. */
export const delegationTargetUnavailableMessage = (address: string): string =>
  `'${address}' is not the address of an available agent or agent team. If you have list_available_agents, it shows the addresses you can use.`;

/** `send_message_to(address)` to an address that is not a standing instance of the sender's run (CM-4). */
export const messageTargetNotFoundMessage = (address: string): string =>
  `No agent or agent team you can talk with has the address ${address}. To answer a message or report your task result, use send_message_to with target_agent_run_id set to the sender run id. To have a task done by a new agent, use delegate_task.`;

/** A message to a member that left its team (REQ-009; design § Exact Texts): its name is its address's last segment. */
export const formerMemberRefusalMessage = (address: string): string =>
  `${address.split("/").filter(Boolean).at(-1) ?? address} (${address}) is no longer a member of your team: it was removed from the team definition. Call get_handoff_rules for your current handoff rules.`;

/** `delegate_task(address)` to the sender's own address (autobyteus-435 REQ-013): an agent cannot delegate to itself. */
export const selfDelegationRefusedMessage = (address: string): string =>
  `${address} is your own address; you can't delegate to yourself. Do the work yourself, or delegate it to another agent or agent team.`;

/** `delegate_task(address)` to a teammate or the sender's own Team (CM-1). */
export const ownTeamDelegationRefusedMessage = (address: string): string =>
  `${address} is in your own team; you can't delegate to it. Talk with it using send_message_to.`;
