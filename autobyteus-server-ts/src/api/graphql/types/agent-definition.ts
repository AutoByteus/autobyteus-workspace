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
import { AgentDefinitionConverter } from "../converters/agent-definition-converter.js";
import { DefinitionLoadIssue } from "./definition-problems.js";
import { getStudioAgentDefinitionService } from "../studio-application-api-services.js";
import {
  GraphqlDefaultLaunchConfig,
  GraphqlDefaultLaunchConfigInput,
  toDomainDefaultLaunchConfig,
} from "./default-launch-config.js";
import { PersonalSetting, PersonalSettingsBase, toDomainPersonalSetting } from "./personal-settings.js";

export enum AgentDefinitionOwnershipScope {
  SHARED = "SHARED",
  TEAM_LOCAL = "TEAM_LOCAL",
  AGENT_ORG_OWNED = "AGENT_ORG_OWNED",
  APPLICATION_OWNED = "APPLICATION_OWNED",
}

registerEnumType(AgentDefinitionOwnershipScope, { name: "AgentDefinitionOwnershipScope" });

export enum AgentSkillScope {
  CONFIGURED = "CONFIGURED",
  ALL_INSTALLED = "ALL_INSTALLED",
}

registerEnumType(AgentSkillScope, { name: "AgentSkillScope" });

const logger = {
  error: (...args: unknown[]) => console.error(...args),
};


@ObjectType()
export class AgentDefinition {
  @Field(() => String)
  id!: string;

  @Field(() => String)
  name!: string;

  @Field(() => String, { nullable: true })
  role?: string | null;

  @Field(() => String)
  description!: string;

  @Field(() => String)
  instructions!: string;

  @Field(() => String, { nullable: true })
  category?: string | null;

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;

  /** The user's own picture (autobyteus-669): the one the forms edit; `avatarUrl` is what is shown. */
  @Field(() => String, { nullable: true })
  userAvatarUrl?: string | null;

  @Field(() => [String])
  toolNames!: string[];

  @Field(() => [String])
  inputProcessorNames!: string[];

  @Field(() => [String])
  llmResponseProcessorNames!: string[];

  @Field(() => [String])
  toolExecutionResultProcessorNames!: string[];

  @Field(() => [String])
  toolInvocationPreprocessorNames!: string[];

  @Field(() => [String])
  lifecycleProcessorNames!: string[];

  @Field(() => [String])
  skillNames!: string[];

  @Field(() => AgentSkillScope)
  skillScope!: AgentSkillScope;

  /** The extensions ticked for this agent, in the order ticked; it gets their tools and skills. */
  @Field(() => [String])
  extensionIds!: string[];

  @Field(() => AgentDefinitionOwnershipScope)
  ownershipScope!: AgentDefinitionOwnershipScope;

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

  /** An internal agent (the system's own helper); listed only while "Show internal agents" is on. */
  @Field(() => Boolean)
  internal!: boolean;

  /** The agent's absolute semantic memory folder on this node (its own reusable knowledge, shared by all its runs). */
  @Field(() => String)
  semanticMemoryPath!: string;

  /** Set when the definition is served from its last working version; names the file and reason. */
  @Field(() => DefinitionLoadIssue, { nullable: true })
  loadIssue?: DefinitionLoadIssue | null;

  /** The settings that hold the user's personal value on this node (tools, skills, extensions, avatar, runtime/model). */
  @Field(() => [PersonalSetting])
  personalSettings!: PersonalSetting[];

  /** The base of the personal settings (a package or a built-in agent); null when they do not apply. */
  @Field(() => PersonalSettingsBase, { nullable: true })
  personalSettingsBase!: PersonalSettingsBase | null;
}

@InputType()
export class CreateAgentDefinitionInput {
  @Field(() => String)
  name!: string;

  @Field(() => String, { nullable: true })
  role?: string | null;

  @Field(() => String)
  description!: string;

  @Field(() => String)
  instructions!: string;

  @Field(() => String, { nullable: true })
  category?: string | null;

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;

  @Field(() => [String], { nullable: true })
  toolNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  inputProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  llmResponseProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  toolExecutionResultProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  toolInvocationPreprocessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  lifecycleProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  skillNames?: string[] | null;

  @Field(() => AgentSkillScope, { nullable: true })
  skillScope?: AgentSkillScope | null;

  @Field(() => [String], { nullable: true })
  extensionIds?: string[] | null;

  @Field(() => GraphqlDefaultLaunchConfigInput, { nullable: true })
  defaultLaunchConfig?: GraphqlDefaultLaunchConfigInput | null;
}

@InputType()
export class UpdateAgentDefinitionInput {
  @Field(() => String)
  id!: string;

  @Field(() => String, { nullable: true })
  name?: string | null;

  @Field(() => String, { nullable: true })
  role?: string | null;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => String, { nullable: true })
  instructions?: string | null;

  @Field(() => String, { nullable: true })
  category?: string | null;

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;

  @Field(() => [String], { nullable: true })
  toolNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  inputProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  llmResponseProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  toolExecutionResultProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  toolInvocationPreprocessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  lifecycleProcessorNames?: string[] | null;

  @Field(() => [String], { nullable: true })
  skillNames?: string[] | null;

  @Field(() => AgentSkillScope, { nullable: true })
  skillScope?: AgentSkillScope | null;

  @Field(() => [String], { nullable: true })
  extensionIds?: string[] | null;

  @Field(() => GraphqlDefaultLaunchConfigInput, { nullable: true })
  defaultLaunchConfig?: GraphqlDefaultLaunchConfigInput | null;
}

@ObjectType()
export class DeleteAgentDefinitionResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;
}

@Resolver()
export class AgentDefinitionResolver {
  @Query(() => AgentDefinition, { nullable: true })
  async agentDefinition(@Arg("id", () => String) id: string): Promise<AgentDefinition | null> {
    try {
      const service = getStudioAgentDefinitionService();
      const domainDefinition = await service.getAgentDefinitionById(id);
      if (!domainDefinition) {
        return null;
      }
      return await AgentDefinitionConverter.toGraphql(
        domainDefinition, await service.getLoadIssue(id), await service.getPersonalSettingsView(id),
      );
    } catch (error) {
      logger.error(`Error fetching agent definition by ID ${id}: ${String(error)}`);
      throw new Error("Unable to fetch agent definition at this time.");
    }
  }

  @Query(() => [AgentDefinition])
  async agentDefinitions(): Promise<AgentDefinition[]> {
    try {
      const service = getStudioAgentDefinitionService();
      const definitions = await service.getVisibleAgentDefinitions();
      const issues = new Map((await service.listLoadIssues()).map((entry) => [entry.definitionId, entry.issue]));
      return await Promise.all(
        definitions.map(async (definition) => AgentDefinitionConverter.toGraphql(
          definition,
          issues.get(String(definition.id ?? "")) ?? null,
          await service.getPersonalSettingsView(String(definition.id ?? "")),
        )),
      );
    } catch (error) {
      logger.error(`Error fetching all agent definitions: ${String(error)}`);
      throw new Error("Unable to fetch agent definitions at this time.");
    }
  }

  @Query(() => [AgentDefinition])
  async agentTemplates(): Promise<AgentDefinition[]> {
    try {
      const service = getStudioAgentDefinitionService();
      const templates = await service.getAgentTemplates();
      return await Promise.all(
        templates.map(async (definition) => AgentDefinitionConverter.toGraphql(definition)),
      );
    } catch (error) {
      logger.error(`Error fetching agent templates: ${String(error)}`);
      throw new Error("Unable to fetch agent templates at this time.");
    }
  }

  @Mutation(() => AgentDefinition)
  async createAgentDefinition(
    @Arg("input", () => CreateAgentDefinitionInput) input: CreateAgentDefinitionInput,
  ): Promise<AgentDefinition> {
    try {
      const service = getStudioAgentDefinitionService();
      const domainDefinition = await service.createAgentDefinition({
        name: input.name,
        role: input.role ?? undefined,
        description: input.description,
        instructions: input.instructions,
        category: input.category ?? undefined,
        avatarUrl: input.avatarUrl ?? undefined,
        toolNames: input.toolNames ?? undefined,
        inputProcessorNames: input.inputProcessorNames ?? undefined,
        llmResponseProcessorNames: input.llmResponseProcessorNames ?? undefined,
        toolExecutionResultProcessorNames: input.toolExecutionResultProcessorNames ?? undefined,
        toolInvocationPreprocessorNames: input.toolInvocationPreprocessorNames ?? undefined,
        lifecycleProcessorNames: input.lifecycleProcessorNames ?? undefined,
        skillNames: input.skillNames ?? undefined,
        skillScope: input.skillScope ?? undefined,
        extensionIds: input.extensionIds ?? undefined,
        defaultLaunchConfig: toDomainDefaultLaunchConfig(input.defaultLaunchConfig),
      });
      return await AgentDefinitionConverter.toGraphql(domainDefinition);
    } catch (error) {
      logger.error(`Error creating agent definition: ${String(error)}`);
      throw new Error(`Failed to create agent definition: ${String(error)}`);
    }
  }

  @Mutation(() => AgentDefinition)
  async updateAgentDefinition(
    @Arg("input", () => UpdateAgentDefinitionInput) input: UpdateAgentDefinitionInput,
  ): Promise<AgentDefinition> {
    try {
      const service = getStudioAgentDefinitionService();
      const { id, ...rest } = input;
      const updatePayload: Record<string, unknown> = {};
      const nullableKeys = new Set(["avatarUrl", "defaultLaunchConfig"]);
      for (const [key, value] of Object.entries(rest)) {
        if (value === undefined) {
          continue;
        }
        if (value === null && !nullableKeys.has(key)) {
          continue;
        }
        updatePayload[key] = key === "defaultLaunchConfig"
          ? toDomainDefaultLaunchConfig(value as GraphqlDefaultLaunchConfigInput | null | undefined)
          : value;
      }
      const domainDefinition = await service.updateAgentDefinition(
        id,
        updatePayload as unknown as Parameters<typeof service.updateAgentDefinition>[1],
      );
      return await AgentDefinitionConverter.toGraphql(domainDefinition, null, await service.getPersonalSettingsView(id));
    } catch (error) {
      logger.error(`Error updating agent definition: ${String(error)}`);
      throw new Error(`Failed to update agent definition: ${String(error)}`);
    }
  }

  /** "Reset to the package's setting" / "Reset to the built-in setting": removes one personal setting. */
  @Mutation(() => AgentDefinition)
  async resetAgentPersonalSetting(
    @Arg("definitionId", () => String) definitionId: string,
    @Arg("setting", () => PersonalSetting) setting: PersonalSetting,
  ): Promise<AgentDefinition> {
    try {
      const service = getStudioAgentDefinitionService();
      const definition = await service.resetPersonalSetting(definitionId, toDomainPersonalSetting(setting));
      return await AgentDefinitionConverter.toGraphql(definition, null, await service.getPersonalSettingsView(definitionId));
    } catch (error) {
      logger.error(`Error resetting a personal setting of agent definition ${definitionId}: ${String(error)}`);
      throw new Error(`Failed to reset the personal setting: ${String(error)}`);
    }
  }

  @Mutation(() => DeleteAgentDefinitionResult)
  async deleteAgentDefinition(
    @Arg("id", () => String) id: string,
  ): Promise<DeleteAgentDefinitionResult> {
    try {
      const service = getStudioAgentDefinitionService();
      const success = await service.deleteAgentDefinition(id);
      const message = success
        ? "Agent definition deleted successfully."
        : "Failed to delete agent definition.";
      return { success, message };
    } catch (error) {
      logger.error(`Error deleting agent definition with ID ${id}: ${String(error)}`);
      return { success: false, message: String(error) };
    }
  }
}
