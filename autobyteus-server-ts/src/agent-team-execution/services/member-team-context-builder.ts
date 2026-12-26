import type { AgentTeamDefinitionService } from "../../agent-team-definition/services/agent-team-definition-service.js";
import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import {
  type MemberTeamReader,
  MemberCollaborationContext,
  MemberExecutionContext,
} from "../../agent-collaboration/execution/domain/member-execution-context.js";
import {
  createCollaborationMemberExecutionIdentity,
  requireRootExecutionIdentityKind,
  type CollaborationMemberExecutionIdentity,
} from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { AvailableCollaborator } from "../../agent-collaboration/collaborators/collaborator-candidate-policy.js";
import type { MemberTaskCapability } from "../../agent-collaboration/execution/task/member-task-capability.js";
import {
  buildDeliveryEndpointForParticipant,
  type InterAgentMessageDeliveryHandler,
} from "../domain/inter-agent-message-delivery.js";
import type { TeamRunAgentNode } from "../domain/team-run-config.js";
import type { TeamRunContext } from "../domain/team-run-context.js";
import type { CollaborationHandoff } from "../../agent-collaboration/domain/collaboration-handoff.js";
import { ContainedTeamAddressSpace } from "../container/contained-team-address-space.js";
import {
  resolveMemberCollaborationScope,
  type MemberHostTeam,
} from "../../agent-collaboration/execution/domain/member-instance-scope.js";

/** Team subject adapter that prepares the root-neutral AgentRun member context. */
export class MemberExecutionContextBuilder {
  private readonly summaryCache = new Map<string, Promise<{ instruction: string | null }>>();

  constructor(
    private readonly teamDefinitionService: Pick<AgentTeamDefinitionService, "getDefinitionById">,
    /** Whether the team run works on a Task an org assigned (the organization line, SR-058), and a Team unit's Org rules. */
    private readonly tree: Pick<DelegationIndex, "collaborationTreeOf">,
  ) {}

  async build(input: {
    teamContext: TeamRunContext<unknown>;
    agentNode: TeamRunAgentNode;
    deliverInterAgentMessage: InterAgentMessageDeliveryHandler;
    /** The root's `list_available_agents` for this member; absent in application-owned runs. */
    describeTeam?: ((identity: CollaborationMemberExecutionIdentity, address: string) => ReturnType<MemberTeamReader>) | null;
    listAvailableAgents?: ((identity: CollaborationMemberExecutionIdentity) => Promise<readonly AvailableCollaborator[]>) | null;
    taskCapability: MemberTaskCapability;
    /** The TeamRun hosting the Agent (a delegated Team run); absent for the root TeamRun's own members. */
    hostTeam?: MemberHostTeam | null;
  }): Promise<MemberExecutionContext> {
    const root = requireRootExecutionIdentityKind(input.teamContext.rootIdentity, "agent_team");
    const identity = createCollaborationMemberExecutionIdentity({
      root,
      memberAddress: input.agentNode.address,
      agentRunId: input.agentNode.agentRunId,
    });
    // CR-001: the one owner decides the member's handoffs and enclosing instruction.
    const scope = resolveMemberCollaborationScope({
      memberAddress: input.agentNode.address,
      agentRunId: input.agentNode.agentRunId,
      hostTeam: input.hostTeam,
      root: {
        configured: {
          addresses: input.teamContext.teamNode.children.map((child) => child.address),
          agentRunIds: input.teamContext.teamNode.children.map((child) => child.agentRunId),
          role: "team_member",
        },
        handoffs: input.teamContext.handoffs,
        definition: { kind: "agent_team", definitionId: input.teamContext.teamNode.teamDefinitionId },
      },
    });
    const agentRunId = input.agentNode.agentRunId;
    const membership = input.teamContext.membership;
    const teamRules = scope.role === "team_member" ? () => membership.handoffsOf(agentRunId) : () => scope.outgoingHandoffs;
    const collaboration = new MemberCollaborationContext({
      // DS-005: read from the team's membership on each call: a current member's rules now, none once it left. A Team
      // unit's member is shown them in the Org, with the Org's rules from its Org address (design R-1'', R-6).
      outgoingHandoffs: await this.withOrgRules(root, input.agentNode, membership, teamRules),
      deliverLogicalMessage: (message) => input.deliverInterAgentMessage({
        rootTeamRunId: root.rootRunId,
        recipientAddress: message.recipientAddress,
        sender: buildDeliveryEndpointForParticipant(Object.freeze({
          kind: "agent",
          identity,
          displayName: input.agentNode.address.split("/").at(-1) ?? input.agentNode.agentRunId,
        })),
        content: message.content,
        messageType: message.messageType,
        referenceFiles: message.referenceFiles ? [...message.referenceFiles] : null,
      }),
      describeTeam: input.describeTeam ? address => input.describeTeam!(identity, address) : null,
      listAvailableAgents: input.listAvailableAgents ? () => input.listAvailableAgents!(identity) : null,
    });
    const summary = scope.instructionDefinition
      ? await this.resolveSummary(scope.instructionDefinition.definitionId)
      : { instruction: null };
    return new MemberExecutionContext({
      identity,
      teamScoped: true,
      collaborationRole: scope.role,
      inOrganization: await this.tree.collaborationTreeOf(root).inOrganization(),
      authoredEnclosingScopeInstruction: summary.instruction,
      teamToolNames: scope.role === "team_member" && scope.instructionDefinition
        ? this.teamToolNamesReader(scope.instructionDefinition.definitionId)
        : null,
      collaboration,
      tasks: input.taskCapability,
    });
  }

  /** A Team unit member's rules: the Team's own shown in the Org, then the Org's from its Org address; none once it left. */
  private async withOrgRules(root: CollaborationMemberExecutionIdentity["root"], agentNode: TeamRunAgentNode, membership: TeamRunContext<unknown>["membership"],
    teamRules: () => readonly CollaborationHandoff[]): Promise<() => readonly CollaborationHandoff[]> {
    const unit = await this.tree.collaborationTreeOf(root).orgUnit();
    if (!unit) return teamRules;
    const space = ContainedTeamAddressSpace.of(unit.containedIn)!;
    const orgAddress = space.toOrg(agentNode.address);
    return () => membership.stateOf(agentNode.agentRunId) === "current" ? [...space.rulesToOrg(teamRules()), ...unit.orgRulesFrom(orgAddress)] : [];
  }

  /** Reads the Team on each call, never the summary cache, so a member gets the tools its Team has now. */
  private teamToolNamesReader(teamDefinitionId: string): () => Promise<readonly string[]> {
    return async () => (await this.teamDefinitionService.getDefinitionById(teamDefinitionId))?.toolNames ?? [];
  }

  private resolveSummary(teamDefinitionId: string): Promise<{ instruction: string | null }> {
    if (!this.summaryCache.has(teamDefinitionId)) {
      this.summaryCache.set(teamDefinitionId, this.teamDefinitionService.getDefinitionById(teamDefinitionId)
        .then((definition) => ({ instruction: definition?.instructions?.trim() || null })));
    }
    return this.summaryCache.get(teamDefinitionId)!;
  }
}
