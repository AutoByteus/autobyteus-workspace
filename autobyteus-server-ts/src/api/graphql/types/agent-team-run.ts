import { SETTINGS_LAUNCH_SOURCE } from "../../../agent-collaboration/domain/launch-configuration-source.js";
import { requiredRuntimeKind, TeamScopeModelOptionsObject } from "./run-model-config.js";
import {
  Arg,
  Field,
  InputType,
  Mutation,
  Query,
  ObjectType,
  Resolver,
} from "type-graphql";
import { GraphQLJSON } from "graphql-scalars";
import { RunOwnedByApplicationError } from "../../../runtime-management/domain/application-owned-run.js";
import {
  getStudioRunModelConfigService,
  getStudioTeamRunService,
} from "../studio-application-api-services.js";
import {
  RunModelConfigEditabilityObject,
  RunModelConfigFieldErrorObject,
} from "./run-model-config.js";
import { projectExecutionTree } from "../../../services/agent-streaming/team-execution-view-projector.js";

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
};

@ObjectType()
export class CreateAgentTeamRunResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;

  @Field(() => String, { nullable: true })
  teamRunId?: string | null;
}

@ObjectType()
export class TerminateAgentTeamRunResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;

  /** A refusal's code: `RUN_OWNED_BY_APPLICATION` for a member run of an application's team (autobyteus-732). */
  @Field(() => String, { nullable: true })
  code?: string | null;
}

/** autobyteus-729: the stop of one member of a live Team run; `message` is the node's reason when it did not stop. */
@ObjectType()
export class StopTeamRunMemberResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;

  /** `RUN_NOT_FOUND`, `RUN_NOT_ACTIVE`, `RUN_OWNED_BY_APPLICATION`, or the member's release code. */
  @Field(() => String, { nullable: true })
  code?: string | null;
}

@InputType()
export class TeamMemberConfigInput {
  @Field(() => String)
  memberAddress!: string;

  @Field(() => String)
  agentDefinitionId!: string;

  @Field(() => String)
  llmModelIdentifier!: string;

  @Field(() => Boolean)
  autoExecuteTools!: boolean;

  @Field(() => String, { nullable: true })
  workspaceRootPath?: string | null;

  @Field(() => GraphQLJSON, { nullable: true })
  llmConfig?: Record<string, unknown> | null;

  @Field(() => String)
  runtimeKind!: string;
}

@InputType()
export class TeamScopeLaunchConfigInput {
  @Field(() => String)
  teamAddress!: string;

  @Field(() => String)
  llmModelIdentifier!: string;

  @Field(() => Boolean)
  autoExecuteTools!: boolean;

  @Field(() => String, { nullable: true })
  workspaceRootPath?: string | null;

  @Field(() => GraphQLJSON, { nullable: true })
  llmConfig?: Record<string, unknown> | null;

  @Field(() => String)
  runtimeKind!: string;
}

@InputType()
export class CreateAgentTeamRunInput {
  @Field(() => String)
  teamDefinitionId!: string;

  @Field(() => [TeamScopeLaunchConfigInput])
  teamConfigs!: TeamScopeLaunchConfigInput[];

  @Field(() => [TeamMemberConfigInput])
  memberConfigs!: TeamMemberConfigInput[];

  @Field(() => String, { nullable: true, description: "The Project the Team run is started under; omitted for a plain run." })
  projectId?: string | null;

  @Field(() => Boolean, { nullable: true, description: "The run is started on the Agent Builder page; omitted for any other run." })
  startedInAgentBuilder?: boolean | null;

  @Field(() => String, { nullable: true, description: "The run's title; omitted, its first message is the title." })
  initialSummary?: string | null;
}

@InputType()
export class TeamRunSelectionPatchInput {
  @Field(() => String)
  scopeKind!: "CONFIGURED_TEAM" | "CONFIGURED_AGENT";

  @Field(() => String)
  scopeAddress!: string;

  /** The agent runtime to save the scope with: its own (a model edit), the previous one (undo) or another (a switch). */
  @Field(() => String)
  runtimeKind!: string;

  @Field(() => String)
  llmModelIdentifier!: string;

  @Field(() => GraphQLJSON, { nullable: true })
  llmConfig!: Record<string, unknown> | null;
}

@InputType()
export class UpdateTeamRunSelectionsInput {
  @Field(() => String)
  teamRunId!: string;

  @Field(() => [TeamRunSelectionPatchInput])
  selectionPatches!: TeamRunSelectionPatchInput[];

}

@ObjectType()
export class UpdateTeamRunSelectionsResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  outcome!: string;

  @Field(() => String)
  message!: string;

  @Field(() => Boolean)
  isActive!: boolean;

  @Field(() => RunModelConfigEditabilityObject)
  editability!: RunModelConfigEditabilityObject;

  @Field(() => GraphQLJSON, { nullable: true })
  canonicalExecutionTree?: unknown | null;

  @Field(() => [RunModelConfigFieldErrorObject])
  fieldErrors!: RunModelConfigFieldErrorObject[];

}

@Resolver()
export class AgentTeamRunResolver {
  private readonly teamRunService = getStudioTeamRunService();
  private readonly runModelConfigService = getStudioRunModelConfigService();

  @Mutation(() => CreateAgentTeamRunResult)
  async createAgentTeamRun(
    @Arg("input", () => CreateAgentTeamRunInput)
    input: CreateAgentTeamRunInput,
  ): Promise<CreateAgentTeamRunResult> {
    try {
      const run = await this.teamRunService.createTeamRun({
        teamDefinitionId: input.teamDefinitionId,
        teamConfigs: input.teamConfigs,
        memberConfigs: input.memberConfigs,
        projectId: input.projectId ?? null,
        startedInAgentBuilder: input.startedInAgentBuilder ?? false,
        initialSummary: input.initialSummary ?? null,
      });
      return {
        success: true,
        message: "Agent team run created successfully.",
        teamRunId: run.teamRunId,
      };
    } catch (error) {
      logger.error(`Error creating agent team run: ${String(error)}`);
      return { success: false, message: String(error) };
    }
  }

  @Mutation(() => TerminateAgentTeamRunResult)
  async terminateAgentTeamRun(
    @Arg("teamRunId", () => String) teamRunId: string,
  ): Promise<TerminateAgentTeamRunResult> {
    try {
      const success = await this.teamRunService.terminateTeamRun(teamRunId);
      return {
        success,
        message: success
          ? "Agent team run terminated successfully."
          : "Agent team run not found.",
      };
    } catch (error) {
      // `terminateTeamRun` answers a boolean; its refusal comes as an error and goes out with its message and code.
      if (error instanceof RunOwnedByApplicationError) return { success: false, message: error.message, code: error.code };
      logger.error(`Error terminating agent team run with ID ${teamRunId}: ${String(error)}`);
      return { success: false, message: String(error) };
    }
  }

  /** autobyteus-729 (REQ-002): stops one member of a live Team run; the Team and its other members keep running. */
  @Mutation(() => StopTeamRunMemberResult)
  async stopTeamRunMember(
    @Arg("teamRunId", () => String) teamRunId: string,
    @Arg("memberRunId", () => String) memberRunId: string,
  ): Promise<StopTeamRunMemberResult> {
    try {
      const result = await this.teamRunService.stopTeamRunMember(teamRunId, memberRunId);
      return result.accepted
        ? { success: true, message: "Stopped.", code: null }
        : { success: false, message: result.message ?? "the node did not stop it", code: result.code ?? null };
    } catch (error) {
      if (error instanceof RunOwnedByApplicationError) return { success: false, message: error.message, code: error.code };
      logger.error(`Error stopping member ${memberRunId} of team run ${teamRunId}: ${String(error)}`);
      return { success: false, message: error instanceof Error ? error.message : String(error), code: null };
    }
  }

  @Query(() => [TeamScopeModelOptionsObject])
  teamRunModelOptions(@Arg("teamRunId", () => String) teamRunId: string): Promise<TeamScopeModelOptionsObject[]> {
    return this.runModelConfigService.teamRunModelOptions(teamRunId);
  }

  /** A Team run's model-settings Save, live or stopped (autobyteus-729). */
  @Mutation(() => UpdateTeamRunSelectionsResult)
  async updateTeamRunSelections(
    @Arg("input", () => UpdateTeamRunSelectionsInput)
    input: UpdateTeamRunSelectionsInput,
  ): Promise<UpdateTeamRunSelectionsResult> {
    try {
      if (input.selectionPatches.some((patch) => !Object.hasOwn(patch, "llmConfig"))) {
        throw new Error("Every Team patch must contain llmConfig and it may be null.");
      }
      const result = await this.runModelConfigService.updateTeamRunSelections({
        teamRunId: input.teamRunId,
        selectionPatches: input.selectionPatches.map((patch) => ({ ...patch, runtimeKind: requiredRuntimeKind(patch.runtimeKind, patch.scopeAddress) })),
        mayStop: "none", launchSource: SETTINGS_LAUNCH_SOURCE,
      });
      return {
        success: result.success,
        outcome: result.outcome,
        message: result.message,
        isActive: result.isActive,
        editability: result.editability,
        canonicalExecutionTree: result.canonical ? projectExecutionTree(result.canonical) : null,
        fieldErrors: [...result.fieldErrors],
      };
    } catch (error) {
      console.error("Team model-config update failed unexpectedly.", error);
      return {
        success: false,
        outcome: "INTERNAL_ERROR",
        message: "Team model settings could not be updated.",
        isActive: false,
        editability: { editable: false, reason: "INTERNAL_ERROR" },
        canonicalExecutionTree: null,
        fieldErrors: [],
      };
    }
  }
}
