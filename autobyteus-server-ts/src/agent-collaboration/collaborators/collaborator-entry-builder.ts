import type { AgentLaunchConfiguration } from "../../agent-team-execution/domain/team-run-config.js";
import type { AgentDefinition } from "../../agent-definition/domain/models.js";
import type { DefaultLaunchConfig } from "../../launch-preferences/default-launch-config.js";
import { FlatTeamDefinitionResolver } from "../../agent-team-definition/services/flat-team-definition-resolver.js";
import type { CollaborationHandoff } from "../domain/collaboration-handoff.js";
import type { LaunchConfigurationSource } from "../domain/launch-configuration-source.js";
import { CollaborationHandoffCompiler } from "../definition/collaboration-handoff-compiler.js";
import {
  createAgentTeamAddress,
  getAgentTeamAddressSegments,
  type AgentTeamAddress,
} from "../domain/agent-team-address.js";
import type { AdmissibleCollaboratorDefinition, CollaboratorDefinitionCatalog } from "./collaborator-candidate-policy.js";

type PlanIdentity = Readonly<{ name: string; address: AgentTeamAddress }>;
type TeamLayout = Readonly<{ teamDefinitionId: string; coordinatorAddress: AgentTeamAddress; handoffs: readonly CollaborationHandoff[] }>;

/**
 * A catalog delegated run before its launch is resolved: the structural snapshot and
 * the definition defaults captured with it (an Agent's own default; a Team's default and each
 * member's agent default). Admission's launch resolver turns it into an entry plan.
 */
export type CollaboratorDefinitionPlan =
  | (PlanIdentity & AgentProfile & Readonly<{ kind: "agent"; agentDefinitionId: string; agentDefault: DefaultLaunchConfig | null }>)
  | (PlanIdentity & TeamLayout & Readonly<{
      kind: "agent_team";
      /** The Team definition's description (the Model Router is told what the target is). */
      description: string;
      members: readonly (AgentProfile & Readonly<{
        address: AgentTeamAddress;
        /** The member's agent definition name. */
        name: string;
        agentDefinitionId: string;
        agentDefault: DefaultLaunchConfig | null;
      }>)[];
      teamDefault: DefaultLaunchConfig | null;
    }>);

/** What the Model Router is told about an agent besides its name (supplement § 5). */
type AgentProfile = Readonly<{ description: string; role: string | null }>;

/**
 * A resolved Team member (see `RecordedMemberLaunch`, D-5): its complete launch (its own agent default when
 * usable, else the Team's) and whether it follows the Team (it does iff it does not run on its own default).
 * `launchSource` is present only when its agent definition had a default (used or skipped).
 */
export type CollaboratorEntryPlanMember = Readonly<{
  address: AgentTeamAddress;
  agentDefinitionId: string;
  launchConfiguration: AgentLaunchConfiguration;
  followsTeam: boolean;
  launchSource?: LaunchConfigurationSource;
}>;

/** A catalog delegated run plan with resolved launches: what a delegated run's source snapshot is built from. */
export type CollaboratorEntryPlan =
  | (PlanIdentity & Readonly<{
      kind: "agent";
      agentDefinitionId: string;
      launchConfiguration: AgentLaunchConfiguration;
      launchSource: LaunchConfigurationSource;
    }>)
  | (PlanIdentity & TeamLayout & Readonly<{
      kind: "agent_team";
      members: readonly CollaboratorEntryPlanMember[];
      defaultLaunchConfiguration: AgentLaunchConfiguration;
      defaultLaunchSource: LaunchConfigurationSource;
    }>);

export type CollaboratorEntryInput = Readonly<{ address: AgentTeamAddress }>;

const profileOf = (definition: Pick<AgentDefinition, "description" | "role"> | null): AgentProfile =>
  ({ description: definition?.description ?? "", role: definition?.role?.trim() || null });

const captured = (value: DefaultLaunchConfig | null | undefined): DefaultLaunchConfig | null =>
  value ? Object.freeze(structuredClone(value)) : null;

/**
 * Snapshots a definition into a definition plan. A Team plan keeps its layout (mounted at the
 * delegated run's address), its rebased Team-local handoffs and the defaults of the Team and of
 * each member's agent definition, so reopening the run never depends on later definition
 * edits. Resolving the Team layout fails when a member definition is missing.
 */
export class CollaboratorEntryBuilder {
  constructor(
    private readonly catalog: Pick<CollaboratorDefinitionCatalog, "getAgentDefinition">,
    private readonly teamResolver = new FlatTeamDefinitionResolver(),
    private readonly handoffCompiler = new CollaborationHandoffCompiler(),
  ) {}

  async build(
    definition: AdmissibleCollaboratorDefinition,
    input: CollaboratorEntryInput,
  ): Promise<CollaboratorDefinitionPlan> {
    const identity = { name: definition.definition.name, address: input.address };
    if (definition.kind === "agent") {
      return Object.freeze({
        kind: "agent",
        ...identity,
        ...profileOf(definition.definition),
        agentDefinitionId: definition.definition.id,
        agentDefault: captured(definition.definition.defaultLaunchConfig),
      });
    }
    // The layout lookup reads each member's definition once; its default is captured from it.
    const memberDefinitions = new Map<string, AgentDefinition | null>();
    const resolved = await this.teamResolver.resolve({
      rootDefinition: definition.definition,
      rootDefinitionId: definition.definition.id,
      mountPath: getAgentTeamAddressSegments(input.address),
      lookup: { getAgentById: async (id) => {
        const member = await this.catalog.getAgentDefinition(id);
        memberDefinitions.set(id, member);
        return member;
      } },
    });
    return Object.freeze({
      kind: "agent_team",
      ...identity,
      teamDefinitionId: definition.definition.id,
      description: definition.definition.description ?? "",
      coordinatorAddress: createAgentTeamAddress(resolved.coordinator.absolutePath),
      members: Object.freeze(resolved.members.map((member) => {
        const memberDefinition = memberDefinitions.get(member.agentDefinitionId) ?? null;
        return Object.freeze({
          address: createAgentTeamAddress(member.absolutePath),
          name: memberDefinition?.name ?? member.agentDefinitionId,
          ...profileOf(memberDefinition),
          agentDefinitionId: member.agentDefinitionId,
          agentDefault: captured(memberDefinition?.defaultLaunchConfig),
        });
      })),
      // A catalog Team is placed for a delegation: a `to` outside the team is kept (CR-461-009).
      handoffs: Object.freeze(this.handoffCompiler.compileTeam(resolved, { kind: "delegated_team" })),
      teamDefault: captured(definition.definition.defaultLaunchConfig),
    });
  }
}
