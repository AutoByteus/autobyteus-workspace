import type { ChoiceTarget } from "../../runtime-choice/runtime-choice-matching.js";
import type { AgentOperationResult } from "../../../agent-execution/domain/agent-operation-result.js";
import {
  cloneCollaborationHandoffs,
  type CollaborationHandoff,
} from "../../domain/collaboration-handoff.js";
import {
  assertAgentTeamAddress,
  type AgentTeamAddress,
} from "../../domain/agent-team-address.js";
import {
  cloneCollaborationMemberExecutionIdentity,
  sameRootExecutionIdentity,
  type CollaborationMemberExecutionIdentity,
} from "./root-execution-identity.js";
import {
  requireMemberTaskCapability,
  type MemberTaskCapability,
} from "../task/member-task-capability.js";
import type { AvailableCollaborator } from "../../collaborators/collaborator-candidate-policy.js";
import type { MemberCollaborationRole } from "./member-instance-scope.js";

export type MemberLogicalMessageInput = Readonly<{
  recipientAddress: AgentTeamAddress;
  content: string;
  messageType?: string | null;
  referenceFiles?: readonly string[] | null;
}>;

export type MemberLogicalMessageDelivery = (
  input: MemberLogicalMessageInput,
) => Promise<AgentOperationResult>;

/** `list_available_agents` bound to this member (DS-001); read-only. */
export type MemberTeamReader = (address: string) => Promise<ChoiceTarget | null>;
export type MemberAvailableAgentsLister = () => Promise<readonly AvailableCollaborator[]>;

/** A member's outgoing handoff rules as they are now (a team run's rules follow its definition). */
export type MemberOutgoingHandoffsReader = () => readonly CollaborationHandoff[];

/** The tools of a member's Team as they are now (none once the Team's definition is gone). */
export type MemberTeamToolNamesReader = () => Promise<readonly string[]>;

export class MemberCollaborationContext {
  /** The member's outgoing handoff rules, read on each call (`get_handoff_rules`, the prompt's Handoffs section). */
  readonly outgoingHandoffs: MemberOutgoingHandoffsReader;
  readonly deliverLogicalMessage: MemberLogicalMessageDelivery;
  /** Null where the run has no catalog (application-owned and internal runs). */
  readonly describeTeam: MemberTeamReader | null;
  readonly listAvailableAgents: MemberAvailableAgentsLister | null;

  constructor(input: {
    /** Absent: the member has no handoff rules. */
    outgoingHandoffs?: MemberOutgoingHandoffsReader | null;
    deliverLogicalMessage: MemberLogicalMessageDelivery;
    describeTeam?: MemberTeamReader | null;
    listAvailableAgents?: MemberAvailableAgentsLister | null;
  }) {
    if (typeof input.deliverLogicalMessage !== "function") {
      throw new Error("deliverLogicalMessage is required.");
    }
    const read = input.outgoingHandoffs ?? (() => []);
    this.outgoingHandoffs = () => Object.freeze(cloneCollaborationHandoffs(read()));
    this.deliverLogicalMessage = async (message) => input.deliverLogicalMessage(normalizeMessage(message));
    this.describeTeam = input.describeTeam ?? null;
    this.listAvailableAgents = input.listAvailableAgents ?? null;
    Object.freeze(this);
  }
}

export class MemberExecutionContext {
  readonly identity: CollaborationMemberExecutionIdentity;
  /**
   * Whether the member belongs to a Team: a member of a Team or Org root (configured or task)
   * or of a task Team in any root. A standalone run's agent and a task Agent directly under an
   * Agent root are not; they get no `get_handoff_rules`.
   */
  readonly teamScoped: boolean;
  /** What the agent is, which decides the collaboration prompt it reads (decided once by the scope owner). */
  readonly collaborationRole: MemberCollaborationRole;
  /**
   * Whether the agent can reach an organization's other agents and teams: an agent of an Org run, or of a run working
   * on a Task an org assigned (its collaboration tree, SR-058, SR-060). A team member then reads the organization line.
   */
  readonly inOrganization: boolean;
  readonly authoredEnclosingScopeInstruction: string | null;
  /** Team tools, which the agent gets on top of its own, read on each call; null where it is a member of no Team. */
  readonly teamToolNames: MemberTeamToolNamesReader | null;
  readonly collaboration: MemberCollaborationContext;
  readonly tasks: MemberTaskCapability;

  constructor(input: {
    identity: CollaborationMemberExecutionIdentity;
    teamScoped: boolean;
    collaborationRole: MemberCollaborationRole;
    inOrganization: boolean;
    authoredEnclosingScopeInstruction?: string | null;
    teamToolNames: MemberTeamToolNamesReader | null;
    collaboration: MemberCollaborationContext;
    tasks: MemberTaskCapability;
  }) {
    if (typeof input.teamScoped !== "boolean") throw new Error("teamScoped is required.");
    this.identity = cloneCollaborationMemberExecutionIdentity(input.identity);
    this.teamScoped = input.teamScoped;
    if (!COLLABORATION_ROLES.has(input.collaborationRole)) throw new Error("collaborationRole is required.");
    this.collaborationRole = input.collaborationRole;
    if (typeof input.inOrganization !== "boolean") throw new Error("inOrganization is required.");
    this.inOrganization = input.inOrganization;
    this.authoredEnclosingScopeInstruction = optional(input.authoredEnclosingScopeInstruction);
    if (input.teamToolNames !== null && typeof input.teamToolNames !== "function") throw new Error("teamToolNames is required.");
    this.teamToolNames = input.teamToolNames;
    this.collaboration = new MemberCollaborationContext(input.collaboration);
    this.tasks = requireMemberTaskCapability(input.tasks);
    if (!sameRootExecutionIdentity(this.identity.root, this.tasks.root)) {
      throw new Error("Member identity and task commands must belong to the same root.");
    }
    Object.freeze(this);
  }
}

const COLLABORATION_ROLES: ReadonlySet<string> = new Set<MemberCollaborationRole>(["standalone_agent", "task_agent", "team_member", "org_agent"]);

const optional = (value: string | null | undefined): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const normalizeMessage = (input: MemberLogicalMessageInput): MemberLogicalMessageInput => {
  const content = typeof input.content === "string" ? input.content.trim() : "";
  if (!content) throw new Error("Logical message content is required.");
  return Object.freeze({
    recipientAddress: assertAgentTeamAddress(input.recipientAddress),
    content,
    messageType: optional(input.messageType),
    referenceFiles: Object.freeze((input.referenceFiles ?? []).map((entry, index) => {
      const normalized = typeof entry === "string" ? entry.trim() : "";
      if (!normalized) throw new Error(`referenceFiles[${index}] is required.`);
      return normalized;
    })),
  });
};
