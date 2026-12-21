import { createAgentRootExecutionIdentity, createTeamRootExecutionIdentity, type RootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { RunModelSelectionService } from "../../llm-management/services/run-model-selection-service.js";
import type { RunModelOptions } from "../../llm-management/domain/run-model-selection.js";
import type { AgentLaunchConfiguration } from "../../agent-team-execution/domain/team-run-config.js";
import type { LiveApplicationRunOwnershipReader } from "../../runtime-management/domain/application-owned-run.js";
import type { AgentRunService } from "../../agent-execution/services/agent-run-service.js";
import type { TeamLaunchSaveRequest } from "../../agent-team-execution/services/team-launch-save-plan.js";
import type { TeamRunService } from "../../agent-team-execution/services/team-run-service.js";
import { NO_TEAM_STOPS, type TeamModelConfigUpdateResult } from "../../agent-team-execution/services/team-model-config-update-result.js";
import type { RunModelConfigUpdateResult } from "../domain/run-model-config.js";
import type { StoppedRunSelectionInput, AgentSelectionChange, AgentSelectionChangeResult } from "../../agent-execution/services/standalone-stopped-run-selection-updater.js";
import { stoppedRunHandOver } from "../../agent-execution/services/standalone-agent-run-eligibility.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";
import type {
  AgentRunResumeConfig,
  AgentRunResumeConfigService,
} from "./agent-run-resume-config-service.js";
import type {
  TeamRunHistoryService,
  TeamRunResumeConfig,
} from "./team-run-history-service.js";

const ACTIVE_EDITABILITY = Object.freeze({ editable: false, reason: "RUN_ACTIVE" });
const INTERNAL_ERROR_EDITABILITY = Object.freeze({ editable: false, reason: "INTERNAL_ERROR" });

const agentMetadata = (config: AgentRunResumeConfig): AgentRunMetadata => {
  const { runtimeReference: _runtimeReference, ...metadata } = config.metadataConfig;
  return metadata;
};

export class StudioRunModelConfigService {
  constructor(private readonly dependencies: Readonly<{
    modelSelectionService: Pick<RunModelSelectionService, "listOptions" | "listOptionsMany">;
    applicationRunOwnership: LiveApplicationRunOwnershipReader;
    agentResumeConfigService: Pick<AgentRunResumeConfigService, "getAgentRunResumeConfig">;
    teamResumeConfigService: Pick<TeamRunHistoryService, "getTeamRunResumeConfig">;
    agentRunService: Pick<AgentRunService, "updateStoppedSelection" | "updateSelection">;
    teamRunService: Pick<TeamRunService, "updateSelections">;
    /** A saved launch (SR-086 G-B1): the trees that hold the run's row show it at once (`ChildRowsFeed.rowChanged`). */
    launchSaved(run: RootExecutionIdentity): void;
  }>) {}

  async getAgentRunResumeConfig(runId: string): Promise<AgentRunResumeConfig> {
    const canonical = await this.dependencies.agentResumeConfigService
      .getAgentRunResumeConfig(runId);
    const applicationOwned = await this.dependencies.applicationRunOwnership
      .hasLiveRunOwnership({
        runId: canonical.runId,
        applicationBinding: canonical.metadataConfig.applicationExecutionContext ?? null,
      });
    return applicationOwned
      ? { ...canonical, isActive: true, modelConfigEditability: ACTIVE_EDITABILITY }
      : canonical;
  }

  async getTeamRunResumeConfig(teamRunId: string): Promise<TeamRunResumeConfig> {
    const canonical = await this.dependencies.teamResumeConfigService
      .getTeamRunResumeConfig(teamRunId);
    const applicationOwned = await this.dependencies.applicationRunOwnership
      .hasLiveRunOwnership({
        runId: canonical.teamRunId,
        applicationBinding: canonical.executionTree.applicationBinding,
      });
    return applicationOwned
      ? { ...canonical, isActive: true, modelConfigEditability: ACTIVE_EDITABILITY }
      : canonical;
  }

  async agentRunModelOptions(agentRunId: string): Promise<RunModelOptions> {
    const canonical = await this.getAgentRunResumeConfig(agentRunId);
    const { metadataConfig: config } = canonical;
    return this.dependencies.modelSelectionService.listOptions({ runtimeKind: config.runtimeKind,
      currentModelIdentifier: config.llmModelIdentifier, workspaceRootPath: config.workspaceRootPath,
      handOver: stoppedRunHandOver(agentMetadata(canonical)) });
  }

  async teamRunModelOptions(teamRunId: string): Promise<Array<RunModelOptions & {
    scopeKind: "CONFIGURED_TEAM" | "CONFIGURED_AGENT"; scopeAddress: string;
  }>> {
    const { executionTree: tree } = await this.getTeamRunResumeConfig(teamRunId);
    const scopes: Array<{ scopeKind: "CONFIGURED_TEAM" | "CONFIGURED_AGENT";
      scopeAddress: string; config: AgentLaunchConfiguration }> = [
      { scopeKind: "CONFIGURED_TEAM", scopeAddress: "/", config: tree.rootTeam.defaultLaunchConfiguration }];
    for (const member of tree.rootTeam.members) {
      scopes.push({ scopeKind: "CONFIGURED_AGENT", scopeAddress: member.address, config: member.launchConfiguration });
    }
    const options = await this.dependencies.modelSelectionService.listOptionsMany(scopes.map(({ scopeKind, config }) => ({
      runtimeKind: config.runtimeKind, currentModelIdentifier: config.llmModelIdentifier,
      workspaceRootPath: config.workspaceRootPath ?? process.cwd(),
      // A configured Agent can hand over; the Team's own default scope has no session to continue (DEC-007).
      handOver: scopeKind === "CONFIGURED_AGENT" ? "available" : "no_session",
    })));
    return scopes.map(({ scopeKind, scopeAddress }, index) => ({ scopeKind, scopeAddress, ...options[index]! }));
  }

  private async agentRefusal(input: StoppedRunSelectionInput): Promise<RunModelConfigUpdateResult<AgentRunMetadata | null> | null> {
    let canonical: AgentRunResumeConfig | null = null;
    try {
      canonical = await this.dependencies.agentResumeConfigService
        .getAgentRunResumeConfig(input.agentRunId);
      const applicationOwned = await this.dependencies.applicationRunOwnership
        .hasLiveRunOwnership({
          runId: canonical.runId,
          applicationBinding: canonical.metadataConfig.applicationExecutionContext ?? null,
        });
      if (applicationOwned) {
        return Object.freeze({
          success: false,
          outcome: "RUN_ACTIVE",
          message: "This run became active through another connected workflow. Stop it, reopen Settings, and try again.",
          isActive: true,
          editability: ACTIVE_EDITABILITY,
          canonical: agentMetadata(canonical),
          fieldErrors: Object.freeze([]),
        });
      }
    } catch {
      return Object.freeze({
        success: false,
        outcome: "INTERNAL_ERROR",
        message: "Run ownership could not be verified; saved settings were not changed.",
        isActive: false,
        editability: INTERNAL_ERROR_EDITABILITY,
        canonical: canonical ? agentMetadata(canonical) : null,
        fieldErrors: Object.freeze([]),
      });
    }
    return null;
  }

  async updateAgentRunSelection(input: AgentSelectionChange): Promise<AgentSelectionChangeResult> {
    const refusal = await this.agentRefusal(input);
    if (refusal) return { ...refusal, interrupted: false };
    const result = await this.dependencies.agentRunService.updateSelection(input);
    if (result.success) this.dependencies.launchSaved(createAgentRootExecutionIdentity(input.agentRunId));
    return result;
  }

  async updateStoppedAgentRunSelection(input: StoppedRunSelectionInput): Promise<RunModelConfigUpdateResult<AgentRunMetadata | null>> {
    const refusal = await this.agentRefusal(input);
    if (refusal) return refusal;
    const result = await this.dependencies.agentRunService.updateStoppedSelection(input);
    if (result.success) this.dependencies.launchSaved(createAgentRootExecutionIdentity(input.agentRunId));
    return result;
  }

  /** A Team run's model-settings Save, live or stopped (autobyteus-729); a live application's Team is refused here. */
  async updateTeamRunSelections(input: TeamLaunchSaveRequest): Promise<TeamModelConfigUpdateResult> {
    let canonical: TeamRunResumeConfig | null = null;
    try {
      canonical = await this.dependencies.teamResumeConfigService
        .getTeamRunResumeConfig(input.teamRunId);
      const applicationOwned = await this.dependencies.applicationRunOwnership
        .hasLiveRunOwnership({
          runId: canonical.teamRunId,
          applicationBinding: canonical.executionTree.applicationBinding,
        });
      if (applicationOwned) {
        return Object.freeze({
          success: false,
          outcome: "RUN_ACTIVE",
          message: "This team became active through another connected workflow. Stop it, reopen Settings, and try again.",
          isActive: true,
          editability: ACTIVE_EDITABILITY,
          canonical: canonical.executionTree,
          fieldErrors: Object.freeze([]),
          runningMemberAddresses: Object.freeze([]), stopped: NO_TEAM_STOPS,
        });
      }
    } catch {
      return Object.freeze({
        success: false,
        outcome: "INTERNAL_ERROR",
        message: "Team ownership could not be verified; saved settings were not changed.",
        isActive: false,
        editability: INTERNAL_ERROR_EDITABILITY,
        canonical: canonical?.executionTree ?? null,
        fieldErrors: Object.freeze([]),
        runningMemberAddresses: Object.freeze([]), stopped: NO_TEAM_STOPS,
      });
    }
    const result = await this.dependencies.teamRunService.updateSelections(input);
    if (result.success) this.dependencies.launchSaved(createTeamRootExecutionIdentity(input.teamRunId));
    return result;
  }
}
