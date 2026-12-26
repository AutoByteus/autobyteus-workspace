import {
  Arg,
  Field,
  InputType,
  Mutation,
  ObjectType,
  Query,
  Resolver,
  registerEnumType,
} from "type-graphql";
import { GraphQLError } from "graphql";
import {
  AgentMemberRefScope,
  AgentTeamDefinitionOwnershipScope,
} from "../../../agent-team-definition/domain/enums.js";
import {
  AgentTeamDefinition as DomainAgentTeamDefinition,
  AgentTeamDefinitionUpdate,
  TeamMember as DomainTeamMember,
} from "../../../agent-team-definition/domain/agent-team-definition.js";
import { AgentTeamDefinitionConverter } from "../converters/agent-team-definition-converter.js";
import {
  getStudioAgentDefinitionService,
  getStudioAgentTeamDefinitionService,
  getStudioDefinitionAdmissionService,
} from "../studio-application-api-services.js";
import { DefinitionLoadIssueEntry } from "./definition-problems.js";
import { PersonalSetting, PersonalSettingsBase, toDomainPersonalSetting } from "./personal-settings.js";
import {
  GraphqlDefaultLaunchConfig,
  GraphqlDefaultLaunchConfigInput,
  toDomainDefaultLaunchConfig,
} from "./default-launch-config.js";

registerEnumType(AgentMemberRefScope, { name: "AgentMemberRefScope" });
registerEnumType(AgentTeamDefinitionOwnershipScope, {
  name: "AgentTeamDefinitionOwnershipScope",
});

const logger = {
  error: (...args: unknown[]) => console.error(...args),
};


const toDomainRefScope = (
  value: AgentMemberRefScope | null | undefined,
): "shared" | "team_local" | "application_owned" | null => {
  switch (value) {
    case AgentMemberRefScope.TEAM_LOCAL:
      return "team_local";
    case AgentMemberRefScope.APPLICATION_OWNED:
      return "application_owned";
    case AgentMemberRefScope.SHARED:
      return "shared";
    default:
      return null;
  }
};

@ObjectType()
export class TeamMember {
  @Field(() => String)
  memberName!: string;

  @Field(() => String)
  ref!: string;

  @Field(() => AgentMemberRefScope)
  refScope!: AgentMemberRefScope;
}

@ObjectType()
export class AgentTeamHandoff {
  @Field(() => String)
  from!: string;

  @Field(() => String)
  to!: string;

  @Field(() => [String])
  rules!: string[];
}

@InputType()
export class AgentTeamHandoffInput {
  @Field(() => String)
  from!: string;

  @Field(() => String)
  to!: string;

  @Field(() => [String])
  rules!: string[];
}

@ObjectType()
export class AgentTeamDefinition {
  @Field(() => String)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String)
  description!: string;

  @Field(() => String)
  instructions!: string;

  @Field(() => String, { nullable: true })
  category?: string | null;

  @Field(() => [TeamMember])
  nodes!: TeamMember[];

  @Field(() => String)
  coordinatorMemberName!: string;

  @Field(() => [AgentTeamHandoff])
  handoffs!: AgentTeamHandoff[];

  /** Team tools: every member gets them, on top of its own. */
  @Field(() => [String])
  toolNames!: string[];

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;

  /** The user's own picture (autobyteus-669): the one the forms edit; `avatarUrl` is what is shown. */
  @Field(() => String, { nullable: true })
  userAvatarUrl?: string | null;

  @Field(() => AgentTeamDefinitionOwnershipScope)
  ownershipScope!: AgentTeamDefinitionOwnershipScope;

  @Field(() => String, { nullable: true })
  ownerTeamId?: string | null;

  @Field(() => String, { nullable: true })
  ownerTeamName?: string | null;

  @Field(() => String, { nullable: true })
  ownerOrgId?: string | null;

  @Field(() => String, { nullable: true })
  ownerOrgName?: string | null;

  @Field(() => String, { nullable: true })
  ownerApplicationId?: string | null;

  @Field(() => String, { nullable: true })
  ownerApplicationName?: string | null;

  @Field(() => String, { nullable: true })
  ownerPackageId?: string | null;

  @Field(() => String, { nullable: true })
  ownerLocalApplicationId?: string | null;

  @Field(() => GraphqlDefaultLaunchConfig, { nullable: true })
  defaultLaunchConfig?: GraphqlDefaultLaunchConfig | null;

  @Field(() => String, { nullable: true })
  revision?: string | null;

  /** Set when the Team is served from its last working version; names the file and reason. */
  /** Every load issue in this Team's definition folder: the Team first, then its team-local agents in path order. */
  @Field(() => [DefinitionLoadIssueEntry])
  loadIssues!: DefinitionLoadIssueEntry[];

  /** The settings that hold the user's personal value on this node (tools, avatar, runtime/model). */
  @Field(() => [PersonalSetting])
  personalSettings!: PersonalSetting[];

  /** The base of the personal settings (a package); null when they do not apply. */
  @Field(() => PersonalSettingsBase, { nullable: true })
  personalSettingsBase!: PersonalSettingsBase | null;
}

@InputType()
export class TeamMemberInput {
  @Field(() => String)
  memberName!: string;

  @Field(() => String)
  ref!: string;

  @Field(() => AgentMemberRefScope)
  refScope!: AgentMemberRefScope;
}

@InputType()
export class CreateAgentTeamDefinitionInput {
  @Field(() => String)
  name!: string;

  @Field(() => String)
  description!: string;

  @Field(() => String)
  instructions!: string;

  @Field(() => String, { nullable: true })
  category?: string | null;

  @Field(() => [TeamMemberInput])
  nodes!: TeamMemberInput[];

  @Field(() => String)
  coordinatorMemberName!: string;

  @Field(() => [AgentTeamHandoffInput], { nullable: true })
  handoffs?: AgentTeamHandoffInput[] | null;

  @Field(() => [String], { nullable: true })
  toolNames?: string[] | null;

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;

  @Field(() => GraphqlDefaultLaunchConfigInput, { nullable: true })
  defaultLaunchConfig?: GraphqlDefaultLaunchConfigInput | null;
}

@InputType()
export class UpdateAgentTeamDefinitionInput {
  @Field(() => String)
  id!: string;

  @Field(() => String)
  expectedRevision!: string;

  @Field(() => String, { nullable: true })
  name?: string | null;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => String, { nullable: true })
  instructions?: string | null;

  @Field(() => String, { nullable: true })
  category?: string | null;

  @Field(() => [TeamMemberInput], { nullable: true })
  nodes?: TeamMemberInput[] | null;

  @Field(() => String, { nullable: true })
  coordinatorMemberName?: string | null;

  @Field(() => [AgentTeamHandoffInput], { nullable: true })
  handoffs?: AgentTeamHandoffInput[] | null;

  @Field(() => [String], { nullable: true })
  toolNames?: string[] | null;

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;

  @Field(() => GraphqlDefaultLaunchConfigInput, { nullable: true })
  defaultLaunchConfig?: GraphqlDefaultLaunchConfigInput | null;
}

@ObjectType()
export class DeleteAgentTeamDefinitionResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;
}

@ObjectType()
export class AgentTeamDefinitionEndpoint {
  @Field(() => String) kind!: string;
  @Field(() => String) address!: string;
  @Field(() => String) memberName!: string;
  @Field(() => String) definitionId!: string;
  @Field(() => String, { nullable: true }) coordinatorAddress!: string | null;
  @Field(() => String, { nullable: true }) coordinatorMemberName!: string | null;
}

@ObjectType()
export class AgentTeamDefinitionEndpointCatalog {
  @Field(() => [AgentTeamDefinitionEndpoint]) from!: AgentTeamDefinitionEndpoint[];
  @Field(() => [AgentTeamDefinitionEndpoint]) to!: AgentTeamDefinitionEndpoint[];
}

@Resolver()
export class AgentTeamDefinitionResolver {
  @Query(() => AgentTeamDefinitionEndpointCatalog)
  async agentTeamEndpointCatalog(@Arg("id", () => String) id: string): Promise<AgentTeamDefinitionEndpointCatalog> {
    await getStudioDefinitionAdmissionService().requireAvailable("agent_team", id);
    const value = await getStudioAgentTeamDefinitionService().getEndpointCatalog(id);
    return { from: [...value.from], to: [...value.to] };
  }
  @Query(() => AgentTeamDefinition, { nullable: true })
  async agentTeamDefinition(
    @Arg("id", () => String) id: string,
  ): Promise<AgentTeamDefinition | null> {
    try {
      const service = getStudioAgentTeamDefinitionService();
      const admitted = await getStudioDefinitionAdmissionService().requireAvailable("agent_team", id).catch(() => null);
      if (!admitted) return null;
      const domainDefinition = admitted.definition;
      if (!("nodes" in domainDefinition)) return null;
      return AgentTeamDefinitionConverter.toGraphql(
        domainDefinition, await service.getFolderLoadIssues(id), await service.getPersonalSettingsView(id),
      );
    } catch (error) {
      logger.error(`Error fetching agent team definition by ID ${id}: ${String(error)}`);
      throw new Error("Unable to fetch agent team definition at this time.");
    }
  }

  @Query(() => [AgentTeamDefinition])
  async agentTeamDefinitions(): Promise<AgentTeamDefinition[]> {
    try {
      const admitted = await getStudioDefinitionAdmissionService().scan();
      const definitions = admitted.flatMap((result) => result.status === "available" && result.subjectKind === "agent_team"
        ? [result.definition]
        : []).filter((definition): definition is DomainAgentTeamDefinition => "nodes" in definition && definition.ownershipScope !== "agent_org_owned");
      const service = getStudioAgentTeamDefinitionService();
      const issues = await service.listFolderLoadIssues();
      return Promise.all(definitions.map(async (definition) => AgentTeamDefinitionConverter.toGraphql(
        definition,
        issues.get(String(definition.id ?? "")) ?? [],
        await service.getPersonalSettingsView(String(definition.id ?? "")),
      )));
    } catch (error) {
      logger.error(`Error fetching all agent team definitions: ${String(error)}`);
      throw new Error("Unable to fetch agent team definitions at this time.");
    }
  }

  @Query(() => [AgentTeamDefinition])
  async agentTeamTemplates(): Promise<AgentTeamDefinition[]> {
    try {
      const service = getStudioAgentTeamDefinitionService();
      const definitions = await service.getTemplateDefinitions();
      return definitions.map((definition) => AgentTeamDefinitionConverter.toGraphql(definition));
    } catch (error) {
      logger.error(`Error fetching agent team templates: ${String(error)}`);
      throw new Error("Unable to fetch agent team templates at this time.");
    }
  }

  @Mutation(() => AgentTeamDefinition)
  async createAgentTeamDefinition(
    @Arg("input", () => CreateAgentTeamDefinitionInput) input: CreateAgentTeamDefinitionInput,
  ): Promise<AgentTeamDefinition> {
    try {
      const service = getStudioAgentTeamDefinitionService();
      const domainNodes = input.nodes.map(
        (node) =>
          new DomainTeamMember({
            memberName: node.memberName,
            ref: node.ref,
            refScope: toDomainRefScope(node.refScope)!,
          }),
      );

      const domainDefinition = new DomainAgentTeamDefinition({
        name: input.name,
        description: input.description,
        instructions: input.instructions,
        category: input.category ?? undefined,
        avatarUrl: input.avatarUrl ?? null,
        nodes: domainNodes,
        coordinatorMemberName: input.coordinatorMemberName,
        handoffs: input.handoffs ?? [],
        toolNames: input.toolNames ?? [],
        defaultLaunchConfig: toDomainDefaultLaunchConfig(input.defaultLaunchConfig),
      });

      const created = await service.createDefinition(domainDefinition);
      return AgentTeamDefinitionConverter.toGraphql(created);
    } catch (error) {
      logger.error(`Error creating agent team definition: ${String(error)}`);
      throw toGraphqlDefinitionError(error, "Failed to create agent team definition");
    }
  }

  @Mutation(() => AgentTeamDefinition)
  async updateAgentTeamDefinition(
    @Arg("input", () => UpdateAgentTeamDefinitionInput) input: UpdateAgentTeamDefinitionInput,
  ): Promise<AgentTeamDefinition> {
    try {
      const service = getStudioAgentTeamDefinitionService();
      const nodesUpdate =
        input.nodes === undefined || input.nodes === null
          ? null
          : input.nodes.map(
              (node) =>
                new DomainTeamMember({
                  memberName: node.memberName,
                  ref: node.ref,
                        refScope: toDomainRefScope(node.refScope)!,
                }),
            );

      const update = new AgentTeamDefinitionUpdate({
        name: input.name ?? null,
        description: input.description ?? null,
        instructions: input.instructions ?? null,
        category: input.category ?? null,
        nodes: nodesUpdate,
        coordinatorMemberName: input.coordinatorMemberName ?? null,
        handoffs: input.handoffs ?? null,
        toolNames: input.toolNames ?? null,
        // Absent stays absent: null clears the user's picture (autobyteus-669 S-2).
        avatarUrl: input.avatarUrl,
        defaultLaunchConfig: toDomainDefaultLaunchConfig(input.defaultLaunchConfig),
        expectedRevision: input.expectedRevision,
      });

      const updated = await service.updateDefinition(input.id, update);
      return AgentTeamDefinitionConverter.toGraphql(updated, [], await service.getPersonalSettingsView(input.id));
    } catch (error) {
      logger.error(`Error updating agent team definition: ${String(error)}`);
      throw toGraphqlDefinitionError(error, "Failed to update agent team definition");
    }
  }

  /** "Reset to the package's setting": removes one personal setting (tools, avatar or runtime/model). */
  @Mutation(() => AgentTeamDefinition)
  async resetAgentTeamPersonalSetting(
    @Arg("definitionId", () => String) definitionId: string,
    @Arg("setting", () => PersonalSetting) setting: PersonalSetting,
  ): Promise<AgentTeamDefinition> {
    try {
      const service = getStudioAgentTeamDefinitionService();
      const definition = await service.resetPersonalSetting(definitionId, toDomainPersonalSetting(setting));
      return AgentTeamDefinitionConverter.toGraphql(definition, [], await service.getPersonalSettingsView(definitionId));
    } catch (error) {
      logger.error(`Error resetting a personal setting of agent team definition ${definitionId}: ${String(error)}`);
      throw toGraphqlDefinitionError(error, "Failed to reset the personal setting");
    }
  }

  @Mutation(() => DeleteAgentTeamDefinitionResult)
  async deleteAgentTeamDefinition(
    @Arg("id", () => String) id: string,
  ): Promise<DeleteAgentTeamDefinitionResult> {
    try {
      const service = getStudioAgentTeamDefinitionService();
      const success = await service.deleteDefinition(id);
      const message = success
        ? "Agent team definition deleted successfully."
        : "Failed to delete agent team definition.";
      return { success, message };
    } catch (error) {
      logger.error(`Error deleting agent team definition with ID ${id}: ${String(error)}`);
      return { success: false, message: String(error) };
    }
  }
}

const toGraphqlDefinitionError = (error: unknown, prefix: string): GraphQLError => {
  const code = typeof error === "object" && error !== null && typeof (error as { code?: unknown }).code === "string"
    ? String((error as { code: string }).code)
    : "AGENT_TEAM_DEFINITION_INVALID";
  const message = error instanceof Error ? error.message : String(error);
  return new GraphQLError(`${prefix}: ${message}`, { extensions: { code } });
};
