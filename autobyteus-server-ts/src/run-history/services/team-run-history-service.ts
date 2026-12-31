import type { ApplicationRunVisibility } from "./application-run-visibility.js";
import type { RunOwnerApplication } from "../../runtime-management/domain/application-owned-run.js";
import type { DelegatedWorkGuard } from "./delegated-work-guard.js";
import type { EpisodicCatalog } from "../../agent-episodic-catalog/services/episodic-catalog.js";
import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import { getAgentTeamAddressBasename } from "../../agent-collaboration/domain/agent-team-address.js";
import type { ConfiguredAgentExecutionNode, ConfiguredExecutionNode, TeamRunExecutionTreeSnapshot } from "../../agent-team-execution/domain/team-run-execution-tree.js";
import { AgentTeamRunManager } from "../../agent-team-execution/services/agent-team-run-manager.js";
import type { AgentApiStatus } from "../../agent-execution/domain/agent-status-payload.js";
import { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { TeamRunHistoryItem, TeamRunIndexRow } from "../domain/team-run-history-index-types.js";
import { TeamRunExecutionTreeStore } from "../store/team-run-execution-tree-store.js";
import { AgentMemoryLayout } from "../../agent-memory/store/agent-memory-layout.js";
import { TeamRunHistoryCatalogService, getTeamRunHistoryCatalogService } from "./team-run-history-catalog-service.js";
import { TeamRunLiveProjectionService, type TeamRunMemberStatusProjection } from "./team-run-live-projection-service.js";
import { projectExecutionTree } from "../../services/agent-streaming/team-execution-view-projector.js";
import { teamRunModelConfigEditability, type RunModelConfigEditability } from "../domain/run-model-config.js";
import { createTeamRootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { runDisplayNameOf } from "../../agent-collaboration/delegation/collaboration-tree.js";
import { getProjectTaskService, type ProjectTaskService } from "../../projects/services/project-task-service.js";
import { RunLastActivityReader } from "./run-last-activity-reader.js";
import { turnFailedOf } from "../../agent-execution/turn-failures/turn-failure-records.js";
import { TeamExecutionIndex } from "../../agent-team-execution/services/team-execution-index.js";
import { isAgentBuilderRun } from "../domain/agent-builder-runs.js";

export interface DeleteStoredTeamRunResult { success: boolean; message: string }
export interface ArchiveStoredTeamRunResult { success: boolean; message: string }
export interface TeamRunResumeConfig {
  teamRunId: string;
  /** The run's name (SR-091): a delegated team run's slot; `null` for one the user started, which its definition names. */
  displayName: string | null;
  isActive: boolean;
  executionTree: TeamRunExecutionTreeSnapshot;
  modelConfigEditability: RunModelConfigEditability;
  /**
   * The live sequence and change sequence of the running Team, as its stream snapshot reports them (read together);
   * null and 0 when the Team is not running (autobyteus-358, SR-006).
   */
  liveSequenceId: string | null;
  baseChangeSequence: number;
  /** The sequence of the running Team's latest message through `baseChangeSequence`; null when not running (SR-007). */
  lastMessageChangeSequence: number | null;
}

export class TeamRunHistoryService {
  private readonly treeStore: TeamRunExecutionTreeStore;
  private readonly catalog: TeamRunHistoryCatalogService;
  private readonly manager: AgentTeamRunManager;
  private readonly live: TeamRunLiveProjectionService;
  private readonly layout: AgentMemoryLayout;
  private readonly adHocTasks?: Pick<ProjectTaskService, "deleteAdHocTasksDelegatedFrom">;
  private readonly lastActivity: Pick<RunLastActivityReader, "forTeamRun">;
  private readonly workGuard: Pick<DelegatedWorkGuard, "guard">;
  private readonly names: Pick<DelegationIndex, "currentTaskOf" | "agentsOf">;
  private readonly episodicCatalog: Pick<EpisodicCatalog, "runDeleted">;
  private readonly applicationRuns: ApplicationRunVisibility;

  constructor(memoryDir: string, options: {
    /** The relationships between runs, from the Task entries (SR-047), and a delegated run's name (SR-091). */
    tree: Pick<DelegationIndex, "subtreeOf" | "currentTaskOf" | "agentsOf">;
    /** Archive and delete wait for the runs it delegated to (REQ-007). */
    workGuard: Pick<DelegatedWorkGuard, "guard">;
    /** Told after a committed delete, so the run's members leave the episodic catalogs. */
    episodicCatalog: Pick<EpisodicCatalog, "runDeleted">;
    executionTreeStore?: TeamRunExecutionTreeStore;
    catalogService?: TeamRunHistoryCatalogService;
    teamRunManager?: AgentTeamRunManager;
    liveProjectionService?: TeamRunLiveProjectionService;
    /** Removes the ad-hoc Tasks of a permanently deleted run; defaults to the process Task service. */
    adHocTasks?: Pick<ProjectTaskService, "deleteAdHocTasksDelegatedFrom">;
    /** A run's last activity over its agents. */
    lastActivity?: Pick<RunLastActivityReader, "forTeamRun">;
    /** Installed applications' runs: hidden or labelled, and not deleted by the user (autobyteus-732, autobyteus-80 AR-010). */
    applicationRunVisibility: ApplicationRunVisibility;
  }) {
    if (!options.applicationRunVisibility) throw new Error("TeamRunHistoryService requires applicationRunVisibility.");
    this.applicationRuns = options.applicationRunVisibility;
    this.workGuard = options.workGuard;
    this.episodicCatalog = options.episodicCatalog;
    this.names = options.tree;
    this.lastActivity = options.lastActivity ?? new RunLastActivityReader({ memoryDir, tree: options.tree });
    this.adHocTasks = options.adHocTasks;
    this.treeStore = options.executionTreeStore ?? new TeamRunExecutionTreeStore();
    this.catalog = options.catalogService ?? getTeamRunHistoryCatalogService();
    this.manager = options.teamRunManager ?? AgentTeamRunManager.getInstance();
    this.live = options.liveProjectionService ?? new TeamRunLiveProjectionService(this.manager);
    this.layout = new AgentMemoryLayout(memoryDir);
  }

  /** The Team runs the user browses, newest first; `include` selects rows before their trees are read (a Project's runs). */
  async listTeamRunHistory(include: (row: TeamRunIndexRow) => boolean = () => true): Promise<TeamRunHistoryItem[]> {
    const items: TeamRunHistoryItem[] = [];
    const rows = await this.catalog.listCatalogRows();
    const applications = await this.applicationRuns.viewOfRuns(rows.map((row) => row.teamRunId));
    for (const row of rows) {
      if (!include(row) || !applications.isListed(row.teamRunId)) continue;
      const projection = this.live.getCatalogListLiveProjection(row.teamRunId);
      if (row.archivedAt && !projection.isActive) continue;
      const tree = await this.readTree(row.teamRunId);
      if (!tree) continue;
      const lastActivityAt = await this.lastActivity.forTeamRun({ teamRunId: row.teamRunId, createdAt: row.createdAt });
      items.push({
        ...this.toHistoryItem(row, tree, projection, lastActivityAt, await this.displayNameOf(row.teamRunId)),
        application: applications.ownerOf(row.teamRunId),
      });
    }
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getTeamRunResumeConfig(teamRunId: string): Promise<TeamRunResumeConfig> {
    const tree = await this.readTree(teamRunId);
    if (!tree) throw new Error(`Team run execution tree not found for '${teamRunId}'.`);
    const row = await this.catalog.getCatalogRow(teamRunId);
    const managed = this.manager.getManagedTeamRun(teamRunId);
    const isActive = managed !== null;
    const live = managed?.getLivePosition() ?? null;
    return {
      teamRunId,
      displayName: await this.displayNameOf(teamRunId),
      isActive,
      liveSequenceId: live?.liveSequenceId ?? null,
      baseChangeSequence: live?.changeSequence ?? 0,
      lastMessageChangeSequence: live?.lastMessageChangeSequence ?? null,
      executionTree: tree,
      modelConfigEditability: teamRunModelConfigEditability({ available: Boolean(row), archived: Boolean(tree.archivedAt) }),
    };
  }

  async archiveStoredTeamRun(teamRunId: string): Promise<ArchiveStoredTeamRunResult> {
    return this.workGuard.guard({ rootSubjectKind: "agent_team", rootRunId: teamRunId.trim() }, "archived", () => this.catalog.archiveTeamRun(teamRunId));
  }

  /** The installed application that started this run (record G, the run view), or null. */
  async applicationOwnerOf(teamRunId: string): Promise<RunOwnerApplication | null> {
    return this.applicationRuns.ownerOfRun(teamRunId.trim());
  }

  /** The user's delete: refused for a run an installed application owns (it deletes its runs itself). */
  async deleteStoredTeamRun(teamRunId: string): Promise<DeleteStoredTeamRunResult> {
    await this.applicationRuns.requireDeletable(teamRunId.trim());
    return this.removeTeamRun(teamRunId);
  }

  /**
   * An application's delete of its own binding's team run (autobyteus-80 UC-002), through its orchestration host: the
   * same removal as the user's (its members' runs are inside its folder). A team run the catalog has no row of is
   * already deleted, so a repeated delete completes.
   */
  async deleteApplicationTeamRun(teamRunId: string): Promise<DeleteStoredTeamRunResult> {
    if (!(await this.catalog.getCatalogRow(teamRunId.trim()))) {
      return { success: true, message: `Team run '${teamRunId.trim()}' is already deleted.` };
    }
    return this.removeTeamRun(teamRunId);
  }

  private async removeTeamRun(teamRunId: string): Promise<DeleteStoredTeamRunResult> {
    const root = createTeamRootExecutionIdentity(teamRunId.trim());
    const result = await this.workGuard.guard(root, "deleted", () => this.catalog.deleteTeamRun(teamRunId));
    if (!result.success) return result;
    this.episodicCatalog.runDeleted(root);
    // After the committed delete, the run's ad-hoc Tasks go too (best effort; never throws).
    await (this.adHocTasks ?? getProjectTaskService()).deleteAdHocTasksDelegatedFrom(root);
    return result;
  }

  private readTree(rootTeamRunId: string): Promise<TeamRunExecutionTreeSnapshot | null> {
    return this.treeStore.read(
      this.layout.getTeamDirPath({ rootTeamRunId, ancestorTeamRunIds: [] }),
      rootTeamRunId,
    );
  }

  /** A delegated team run's slot, as its tree row names it (SR-091); `null` for one the user started. */
  private displayNameOf(teamRunId: string): Promise<string | null> {
    return runDisplayNameOf(this.names, createTeamRootExecutionIdentity(teamRunId));
  }

  private toHistoryItem(
    row: TeamRunIndexRow,
    tree: TeamRunExecutionTreeSnapshot,
    projection: { isActive: boolean; memberStatusSnapshots: TeamRunMemberStatusProjection[] },
    lastActivityAt: string,
    displayName: string | null,
  ): Omit<TeamRunHistoryItem, "application"> {
    const members = collectConfiguredAgents(tree.rootTeam.members);
    const index = new TeamExecutionIndex(tree);
    return {
      teamRunId: row.teamRunId,
      displayName,
      teamDefinitionId: row.teamDefinitionId,
      teamDefinitionName: row.teamDefinitionName,
      coordinatorAddress: tree.rootTeam.coordinatorAddress,
      workspaceRootPath: row.workspaceRootPath ?? members.find((member) => member.launchConfiguration.workspaceRootPath)?.launchConfiguration.workspaceRootPath ?? null,
      summary: row.summary,
      createdAt: row.createdAt,
      lastActivityAt,
      archivedAt: row.archivedAt ?? null,
      terminatedAt: row.terminatedAt ?? null,
      isActive: projection.isActive,
      startedInAgentBuilder: isAgentBuilderRun(row.teamRunId),
      members: members.map((member) => ({
        memberAddress: member.address,
        displayName: getAgentTeamAddressBasename(member.address) ?? member.address,
        agentRunId: member.agentRunId,
        status: statusFor(member.agentRunId, projection.memberStatusSnapshots),
        // A live member answers with its status; one that is not live reads its latest failure from its own folder.
        lastTurnFailed: projection.memberStatusSnapshots.find((snapshot) => snapshot.agentRunId === member.agentRunId)?.lastTurnFailed
          ?? turnFailedOf("offline", this.layout.getAgentRunMemoryDirPath(index.getMemoryPlacementForAgent(member.agentRunId), member.agentRunId)),
        runtimeKind: member.launchConfiguration.runtimeKind as RuntimeKind,
        platformAgentRunId: member.platformAgentRunId,
        agentDefinitionId: member.agentDefinitionId,
        llmModelIdentifier: member.launchConfiguration.llmModelIdentifier,
        autoExecuteTools: member.launchConfiguration.autoExecuteTools,
        llmConfig: member.launchConfiguration.llmConfig as Record<string, unknown> | null,
        workspaceRootPath: member.launchConfiguration.workspaceRootPath,
      })),
      rootTeam: projectExecutionTree(tree).root_team,
    };
  }
}

const collectConfiguredAgents = (members: readonly ConfiguredExecutionNode[]): ConfiguredAgentExecutionNode[] => {
  return [...members];
};

const statusFor = (agentRunId: string, snapshots: TeamRunMemberStatusProjection[]): AgentApiStatus =>
  snapshots.find((snapshot) => snapshot.agentRunId === agentRunId)?.status ?? "offline";

let processService: TeamRunHistoryService | null = null;
/** The composition root sets the process service it created (SR-047 step 8); the returned function releases it. */
export const setProcessTeamRunHistoryService = (service: TeamRunHistoryService): (() => void) => {
  processService = service;
  return () => { if (processService === service) processService = null; };
};
/** The process service; its callers are older lookups (FU-011). */
export const getTeamRunHistoryService = (): TeamRunHistoryService => {
  if (!processService) throw new Error("TeamRunHistoryService is created by the composition root.");
  return processService;
};
