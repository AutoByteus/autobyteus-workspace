import { RunOwnerApplication } from "./run-owner-application.js";
import { RunOwnedByApplicationError } from "../../../runtime-management/domain/application-owned-run.js";
import { createTeamRootExecutionIdentity } from "../../../agent-collaboration/execution/domain/root-execution-identity.js";
import { getStudioRunViewStreams } from "../studio-application-api-services.js";
import { Arg, Field, Int, Mutation, ObjectType, Query, Resolver } from "type-graphql";
import { GraphQLJSON } from "graphql-scalars";
import { getTeamRunHistoryService } from "../../../run-history/services/team-run-history-service.js";
import { getTeamMemberRunViewProjectionService } from "../../../run-history/services/team-member-run-view-projection-service.js";
import { RunFileChangeEntryObject } from "./run-file-changes.js";
import { projectExecutionTree } from "../../../services/agent-streaming/team-execution-view-projector.js";
import { getAgentTeamRunManager } from "../../../agent-team-execution/services/agent-team-run-manager.js";
import { RunModelConfigEditabilityObject } from "./run-model-config.js";
import { getStudioRunModelConfigService } from "../studio-application-api-services.js";

@ObjectType()
class TeamRunResumeConfigPayload {
  @Field(() => String)
  teamRunId!: string;

  /** The run's name (SR-091): a delegated run's slot; null for a run nobody delegated, which its definition names. */
  @Field(() => String, { nullable: true })
  displayName!: string | null;

  @Field(() => Boolean)
  isActive!: boolean;

  @Field(() => GraphQLJSON)
  executionTree!: unknown;

  @Field(() => RunModelConfigEditabilityObject)
  modelConfigEditability!: RunModelConfigEditabilityObject;

  /** The running Team's live sequence, as its stream snapshot names it; null when the Team is not running (autobyteus-358). */
  @Field(() => String, { nullable: true })
  liveSequenceId!: string | null;

  /** The change sequence this read is consistent with, in `liveSequenceId`; 0 when the Team is not running. */
  @Field(() => Int)
  baseChangeSequence!: number;

  /** The sequence of the running Team's latest message through `baseChangeSequence`; null when not running (SR-007). */
  @Field(() => Int, { nullable: true })
  lastMessageChangeSequence!: number | null;

  /** The installed application that started the run (record G, autobyteus-732); its run view is read-only. */
  @Field(() => RunOwnerApplication, { nullable: true })
  application!: RunOwnerApplication | null;
}

@ObjectType()
class TeamRunExecutionCheckpointPayload {
  @Field(() => String)
  rootTeamRunId!: string;

  @Field(() => Int)
  changeSequence!: number;

  @Field(() => Boolean)
  hasOpenExecutionWork!: boolean;
}

@ObjectType()
class DeleteStoredTeamRunMutationResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;

  /** `RUN_OWNED_BY_APPLICATION` when an installed application owns the run (autobyteus-732). */
  @Field(() => String, { nullable: true })
  code?: string | null;
}

@ObjectType()
class ArchiveStoredTeamRunMutationResult {
  @Field(() => Boolean)
  success!: boolean;

  @Field(() => String)
  message!: string;
}

@Resolver()
export class TeamRunHistoryResolver {
  private teamRunHistoryService = getTeamRunHistoryService();
  private teamMemberRunProjectionService = getTeamMemberRunViewProjectionService();
  private runModelConfigService = getStudioRunModelConfigService();

  @Query(() => TeamRunResumeConfigPayload)
  async getTeamRunResumeConfig(
    @Arg("teamRunId", () => String) teamRunId: string,
  ): Promise<TeamRunResumeConfigPayload> {
    const [config, application] = await Promise.all([
      this.runModelConfigService.getTeamRunResumeConfig(teamRunId),
      this.teamRunHistoryService.applicationOwnerOf(teamRunId),
    ]);
    return {
      teamRunId: config.teamRunId,
      displayName: config.displayName,
      isActive: config.isActive,
      // Its own members; the runs it delegated are its tree's rows (`runTree`, SR-084).
      executionTree: projectExecutionTree(config.executionTree),
      modelConfigEditability: config.modelConfigEditability,
      liveSequenceId: config.liveSequenceId,
      baseChangeSequence: config.baseChangeSequence,
      lastMessageChangeSequence: config.lastMessageChangeSequence,
      application,
    };
  }

  /** One team member's artifact list, located inside the named team run only (live while it runs). */
  @Query(() => [RunFileChangeEntryObject])
  async getTeamMemberFileChanges(
    @Arg("teamRunId", () => String) teamRunId: string,
    @Arg("agentRunId", () => String) agentRunId: string,
  ): Promise<RunFileChangeEntryObject[]> {
    return this.teamMemberRunProjectionService.getFileChanges(teamRunId, agentRunId);
  }

  @Query(() => TeamRunExecutionCheckpointPayload)
  getTeamRunExecutionCheckpoint(
    @Arg("teamRunId", () => String) teamRunId: string,
  ): TeamRunExecutionCheckpointPayload {
    const root = getAgentTeamRunManager().getActiveTeamRun(teamRunId);
    if (root) return root.getExecutionCheckpoint();
    // A stopped run's open view streams too (SR-045): its view's sequence, and no open work of its own (SR-062).
    const stream = getStudioRunViewStreams().streamOf(createTeamRootExecutionIdentity(teamRunId.trim()));
    return { rootTeamRunId: teamRunId.trim(), changeSequence: stream.getCurrentChangeSequence(), hasOpenExecutionWork: false };
  }

  @Mutation(() => DeleteStoredTeamRunMutationResult)
  async deleteStoredTeamRun(
    @Arg("teamRunId", () => String) teamRunId: string,
  ): Promise<DeleteStoredTeamRunMutationResult> {
    try {
      return await this.teamRunHistoryService.deleteStoredTeamRun(teamRunId);
    } catch (error) {
      if (error instanceof RunOwnedByApplicationError) return { success: false, message: error.message, code: error.code };
      return {
        success: false,
        message: String(error),
      };
    }
  }

  @Mutation(() => ArchiveStoredTeamRunMutationResult)
  async archiveStoredTeamRun(
    @Arg("teamRunId", () => String) teamRunId: string,
  ): Promise<ArchiveStoredTeamRunMutationResult> {
    try {
      return await this.teamRunHistoryService.archiveStoredTeamRun(teamRunId);
    } catch (error) {
      return {
        success: false,
        message: String(error),
      };
    }
  }
}
