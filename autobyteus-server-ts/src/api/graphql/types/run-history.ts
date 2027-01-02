import { registerEnumType } from "type-graphql";
import { BuilderPage } from "../../../run-history/domain/builder-page-runs.js";
import {
  Arg,
  Field,
  Int,
  Mutation,
  ObjectType,
  Query,
  Resolver,
} from "type-graphql";
import { GraphQLJSON } from "graphql-scalars";
import { getAgentRunHistoryService } from "../../../run-history/services/agent-run-history-service.js";
import { getStudioRunModelConfigService } from "../studio-application-api-services.js";
import { getWorkspaceRunHistoryService } from "../../../run-history/services/workspace-run-history-service.js";
import { getWorkspaceManager } from "../../../workspaces/workspace-manager.js";
import { RunOwnerApplication } from "./run-owner-application.js";
import { RunOwnedByApplicationError } from "../../../runtime-management/domain/application-owned-run.js";
import { RunModelConfigEditabilityObject } from "./run-model-config.js";

registerEnumType(BuilderPage, { name: "BuilderPage" });

@ObjectType()
class RunHistoryItemObject {
  @Field(() => String)
  runId!: string;

  /** The run's name (SR-091): a delegated run's slot; null for a run nobody delegated, which its definition names. */
  @Field(() => String, { nullable: true })
  displayName!: string | null;

  @Field(() => String)
  summary!: string;

  @Field(() => String)
  createdAt!: string;

  /** When the run was last active, its delegated work included; `createdAt` before any (workspace-tree-vs-chooser DS-005). */
  @Field(() => String)
  lastActivityAt!: string;

  @Field(() => String, { nullable: true })
  archivedAt?: string | null;

  @Field(() => String, { nullable: true })
  terminatedAt?: string | null;

  /** Base's flag (SR-068): the run delegated at least once; its row's stored flag (contract §3.5). */
  @Field(() => Boolean)
  hasCollaboration!: boolean;

  /** Started on a builder page (autobyteus-927): the run is listed there, not with the other runs. */
  @Field(() => BuilderPage, { nullable: true })
  builderPage!: BuilderPage | null;

  @Field(() => String)
  status!: string;

  /** The run's latest turn failed and the failure is still open; read only when `status` is `offline` (autobyteus-83). */
  @Field(() => Boolean)
  lastTurnFailed!: boolean;

  @Field(() => Boolean)
  isActive!: boolean;

  @Field(() => Boolean)
  shouldConnectStream!: boolean;

  @Field(() => String)
  statusSource!: string;

  /** The installed application that started the run (record G, autobyteus-732); null for the user's own run. */
  @Field(() => RunOwnerApplication, { nullable: true })
  application!: RunOwnerApplication | null;
}

@ObjectType()
export class RunHistoryAgentGroupObject {
  @Field(() => String)
  agentDefinitionId!: string;

  @Field(() => String)
  agentName!: string;

  @Field(() => [RunHistoryItemObject])
  runs!: RunHistoryItemObject[];
}

@ObjectType("WorkspaceHistoryTeamRunMemberObject")
class WorkspaceHistoryTeamRunMemberObject {
  @Field(() => String)
  memberAddress!: string;

  @Field(() => String)
  displayName!: string;

  @Field(() => String)
  agentRunId!: string;

  @Field(() => String)
  status!: string;

  /** The member's latest turn failed and the failure is still open; read only when `status` is `offline` (autobyteus-83). */
  @Field(() => Boolean)
  lastTurnFailed!: boolean;

  @Field(() => String)
  runtimeKind!: string;

  @Field(() => String, { nullable: true })
  workspaceRootPath?: string | null;
}

@ObjectType("WorkspaceHistoryTeamRunItemObject")
class WorkspaceHistoryTeamRunItemObject {
  @Field(() => String)
  teamRunId!: string;

  /** The run's name (SR-091): a delegated run's slot; null for a run nobody delegated, which its definition names. */
  @Field(() => String, { nullable: true })
  displayName!: string | null;

  @Field(() => String)
  teamDefinitionId!: string;

  @Field(() => String)
  teamDefinitionName!: string;

  @Field(() => String)
  coordinatorAddress!: string;

  @Field(() => String, { nullable: true })
  workspaceRootPath?: string | null;

  @Field(() => String)
  summary!: string;

  @Field(() => String)
  createdAt!: string;

  /** When the run was last active, its delegated work included; `createdAt` before any (workspace-tree-vs-chooser DS-005). */
  @Field(() => String)
  lastActivityAt!: string;

  @Field(() => String, { nullable: true })
  archivedAt?: string | null;

  @Field(() => String, { nullable: true })
  terminatedAt?: string | null;

  @Field(() => Boolean)
  isActive!: boolean;

  /** Started on a builder page (autobyteus-927): the run is listed there, not with the other runs. */
  @Field(() => BuilderPage, { nullable: true })
  builderPage!: BuilderPage | null;

  @Field(() => [WorkspaceHistoryTeamRunMemberObject])
  members!: WorkspaceHistoryTeamRunMemberObject[];

  @Field(() => GraphQLJSON)
  rootTeam!: unknown;

  /** The installed application that started the run (record G, autobyteus-732); null for the user's own run. */
  @Field(() => RunOwnerApplication, { nullable: true })
  application!: RunOwnerApplication | null;
}

@ObjectType("WorkspaceHistoryTeamDefinitionObject")
export class WorkspaceHistoryTeamDefinitionObject {
  @Field(() => String)
  teamDefinitionId!: string;

  @Field(() => String)
  teamDefinitionName!: string;

  @Field(() => [WorkspaceHistoryTeamRunItemObject])
  runs!: WorkspaceHistoryTeamRunItemObject[];
}

@ObjectType()
class WorkspaceRunHistoryGroupObject {
  @Field(() => String)
  workspaceRootPath!: string;

  @Field(() => String)
  workspaceName!: string;

  @Field(() => [RunHistoryAgentGroupObject])
  agentDefinitions!: RunHistoryAgentGroupObject[];

  @Field(() => [WorkspaceHistoryTeamDefinitionObject])
  teamDefinitions!: WorkspaceHistoryTeamDefinitionObject[];

  /** The installed application whose folder this is (record H, autobyteus-732); null for the user's own folder. */
  @Field(() => RunOwnerApplication, { nullable: true })
  application!: RunOwnerApplication | null;
}

@ObjectType()
class RunRuntimeReferenceObject {
  @Field(() => String)
  runtimeKind!: string;

  @Field(() => String, { nullable: true })
  sessionId?: string | null;

  @Field(() => String, { nullable: true })
  threadId?: string | null;

  @Field(() => GraphQLJSON, { nullable: true })
  metadata?: Record<string, unknown> | null;
}

@ObjectType()
class RunMetadataConfigObject {
  @Field(() => String)
  agentDefinitionId!: string;

  @Field(() => String)
  workspaceRootPath!: string;

  @Field(() => String)
  llmModelIdentifier!: string;

  @Field(() => GraphQLJSON, { nullable: true })
  llmConfig?: Record<string, unknown> | null;

  @Field(() => Boolean)
  autoExecuteTools!: boolean;

  @Field(() => String)
  runtimeKind!: string;

  @Field(() => RunRuntimeReferenceObject)
  runtimeReference!: RunRuntimeReferenceObject;
}

@ObjectType()
class RunResumeConfigPayload {
  @Field(() => String)
  runId!: string;

  /** The run's name (SR-091): a delegated run's slot; null for a run nobody delegated, which its definition names. */
  @Field(() => String, { nullable: true })
  displayName!: string | null;

  @Field(() => Boolean)
  isActive!: boolean;

  @Field(() => RunMetadataConfigObject)
  metadataConfig!: RunMetadataConfigObject;

  @Field(() => RunModelConfigEditabilityObject)
  modelConfigEditability!: RunModelConfigEditabilityObject;

  /** The installed application that started the run (record G, autobyteus-732); its run view is read-only. */
  @Field(() => RunOwnerApplication, { nullable: true })
  application!: RunOwnerApplication | null;
}

@ObjectType()
class DeleteStoredRunMutationResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;

  /** `RUN_OWNED_BY_APPLICATION` when an installed application owns the run (autobyteus-732). */
  @Field(() => String, { nullable: true })
  code?: string | null;
}

@ObjectType()
class ArchiveStoredRunMutationResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;
}

@ObjectType()
class ArchiveStoredAgentRunGroupMutationResult {
  @Field(() => [String])
  archivedRunIds!: string[];

  @Field(() => [String], { description: "Non-empty means the group had running runs and nothing was archived." })
  activeRunIds!: string[];

  @Field(() => [String])
  failedRunIds!: string[];

  @Field(() => [String], { description: "One message per failed run, in failedRunIds order." })
  failureReasons!: string[];
}

@Resolver()
export class RunHistoryResolver {
  private agentRunHistoryService = getAgentRunHistoryService();
  private workspaceRunHistoryService = getWorkspaceRunHistoryService();
  private workspaceManager = getWorkspaceManager();
  private runModelConfigService = getStudioRunModelConfigService();

  /** Omitted: the newest 6 runs per agent and folder; an explicit `null`: every run (the Runs view's window). */
  @Query(() => [WorkspaceRunHistoryGroupObject])
  async listWorkspaceRunHistory(
    @Arg("limitPerAgent", () => Int, { nullable: true, defaultValue: 6 }) limitPerAgent: number | null,
  ): Promise<WorkspaceRunHistoryGroupObject[]> {
    return this.workspaceRunHistoryService.listWorkspaceRunHistory(limitPerAgent);
  }

  @Query(() => WorkspaceRunHistoryGroupObject)
  async workspaceRunHistory(
    @Arg("workspaceId", () => String) workspaceId: string,
    /** As `listWorkspaceRunHistory`: an explicit `null` keeps every run. */
    @Arg("limitPerAgent", () => Int, { nullable: true, defaultValue: 6 }) limitPerAgent: number | null,
  ): Promise<WorkspaceRunHistoryGroupObject> {
    const workspaceRootPath = await this.workspaceManager.getWorkspaceRootPathForHistory(workspaceId);
    if (!workspaceRootPath) {
      throw new Error(`Workspace '${workspaceId}' was not found or is not visible for run history.`);
    }
    return this.workspaceRunHistoryService.getWorkspaceRunHistory(workspaceRootPath, limitPerAgent);
  }

  @Query(() => RunResumeConfigPayload)
  async getAgentRunResumeConfig(
    @Arg("runId", () => String) runId: string,
  ): Promise<RunResumeConfigPayload> {
    const [config, application] = await Promise.all([
      this.runModelConfigService.getAgentRunResumeConfig(runId),
      this.agentRunHistoryService.applicationOwnerOf(runId),
    ]);
    return { ...config, application };
  }

  @Mutation(() => DeleteStoredRunMutationResult)
  async deleteStoredRun(
    @Arg("runId", () => String) runId: string,
  ): Promise<DeleteStoredRunMutationResult> {
    try {
      return await this.agentRunHistoryService.deleteStoredRun(runId);
    } catch (error) {
      if (error instanceof RunOwnedByApplicationError) return { success: false, message: error.message, code: error.code };
      return {
        success: false,
        message: String(error),
      };
    }
  }

  @Mutation(() => ArchiveStoredAgentRunGroupMutationResult)
  async archiveStoredAgentRunGroup(
    @Arg("workspaceRootPath", () => String) workspaceRootPath: string,
    @Arg("agentDefinitionId", () => String) agentDefinitionId: string,
  ): Promise<ArchiveStoredAgentRunGroupMutationResult> {
    return this.agentRunHistoryService.archiveStoredAgentRunGroup({ workspaceRootPath, agentDefinitionId });
  }

  @Mutation(() => ArchiveStoredRunMutationResult)
  async archiveStoredRun(
    @Arg("runId", () => String) runId: string,
  ): Promise<ArchiveStoredRunMutationResult> {
    try {
      return await this.agentRunHistoryService.archiveStoredRun(runId);
    } catch (error) {
      return {
        success: false,
        message: String(error),
      };
    }
  }
}
