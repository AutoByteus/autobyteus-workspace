import type { ApplicationRunListView, ApplicationRunVisibility } from "./application-run-visibility.js";
import type { RunOwnerApplication } from "../../runtime-management/domain/application-owned-run.js";
import type { DelegatedWorkGuard } from "./delegated-work-guard.js";
import type { EpisodicCatalog } from "../../agent-episodic-catalog/services/episodic-catalog.js";
import { runDisplayNameOf } from "../../agent-collaboration/delegation/collaboration-tree.js";
import { createAgentRootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import { AgentRunManager } from "../../agent-execution/services/agent-run-manager.js";
import {
  AgentRunStatusProjectionService,
} from "../../agent-execution/services/agent-run-status-projection-service.js";
import {
  RunHistoryAgentGroup,
  RunHistoryIndexRow,
  RunHistoryItem,
  RunHistoryWorkspaceGroup,
} from "../domain/agent-run-history-index-types.js";
import {
  canonicalizeWorkspaceRootPath,
  workspaceDisplayNameFromRootPath,
} from "../utils/workspace-path-normalizer.js";
import { AgentRunMetadataStore } from "../store/agent-run-metadata-store.js";
import { isAgentBuilderRun } from "../domain/agent-builder-runs.js";
import {
  AgentRunHistoryCatalogService,
} from "./agent-run-history-catalog-service.js";
import { RunLastActivityReader } from "./run-last-activity-reader.js";
import {
  getInternalAgentVisibility,
  type InternalAgentVisibility,
} from "../../agent-definition/services/internal-agent-visibility.js";

export interface DeleteStoredRunResult {
  success: boolean;
  message: string;
}

export interface ArchiveStoredRunResult {
  success: boolean;
  message: string;
}

export interface ArchiveStoredAgentRunGroupResult {
  archivedRunIds: string[];
  /** Non-empty means the group had running runs and nothing was archived. */
  activeRunIds: string[];
  failedRunIds: string[];
  /** One refusal message per failed run, in the same order. */
  failureReasons: string[];
}

/** The runs an agent waits for the user in: their rows are listed however old they are (autobyteus-1016). */
export type WaitingRuns = Readonly<{ has(runId: string): boolean }>;
/** A host whose run list marks no waiting run (the application host). */
export const NO_WAITING_RUNS: WaitingRuns = Object.freeze({ has: () => false });

export class AgentRunHistoryService {
  private readonly catalogService: AgentRunHistoryCatalogService;
  private readonly agentRunManager: AgentRunManager;
  private readonly metadataStore: AgentRunMetadataStore;
  private readonly statusProjectionService: AgentRunStatusProjectionService;
  private readonly visibility: Pick<InternalAgentVisibility, "hiddenDefinitionIds">;
  private readonly lastActivity: Pick<RunLastActivityReader, "forAgentRun">;
  private readonly workGuard: Pick<DelegatedWorkGuard, "guard">;
  private readonly names: Pick<DelegationIndex, "currentTaskOf" | "agentsOf">;
  private readonly episodicCatalog: Pick<EpisodicCatalog, "runDeleted">;
  private readonly applicationRuns: ApplicationRunVisibility;
  private readonly waitingRuns: WaitingRuns;

  constructor(
    memoryDir: string,
    dependencies: {
      /** The relationships between runs, from the Task entries (SR-047), and a delegated run's name (SR-091). */
      tree: Pick<DelegationIndex, "subtreeOf" | "currentTaskOf" | "agentsOf">;
      /** Archive and delete wait for the runs it delegated to (REQ-007). */
      workGuard: Pick<DelegatedWorkGuard, "guard">;
      /** Told after a committed delete, so the run leaves the episodic catalogs. */
      episodicCatalog: Pick<EpisodicCatalog, "runDeleted">;
      catalogService?: AgentRunHistoryCatalogService;
      metadataStore?: AgentRunMetadataStore;
      statusProjectionService?: AgentRunStatusProjectionService;
      agentRunManager?: AgentRunManager;
      /** The internal-agent rule; the process rule by default. */
      visibility?: Pick<InternalAgentVisibility, "hiddenDefinitionIds">;
      /** A run's last activity, its delegated copies included. */
      lastActivity?: Pick<RunLastActivityReader, "forAgentRun">;
      /** Installed applications' runs: hidden or labelled, and not deleted by the user (autobyteus-732, autobyteus-80 AR-010). */
      applicationRunVisibility: ApplicationRunVisibility;
      /** The runs that wait for the user, which the limit keeps (autobyteus-1016). */
      waitingRuns: WaitingRuns;
    },
  ) {
    if (!dependencies.applicationRunVisibility) throw new Error("AgentRunHistoryService requires applicationRunVisibility.");
    this.applicationRuns = dependencies.applicationRunVisibility;
    if (!dependencies.waitingRuns) throw new Error("AgentRunHistoryService requires waitingRuns.");
    this.waitingRuns = dependencies.waitingRuns;
    this.workGuard = dependencies.workGuard;
    this.episodicCatalog = dependencies.episodicCatalog;
    this.names = dependencies.tree;
    this.lastActivity = dependencies.lastActivity ?? new RunLastActivityReader({ memoryDir, tree: dependencies.tree });
    this.visibility = dependencies.visibility ?? getInternalAgentVisibility();
    this.catalogService =
      dependencies.catalogService ?? new AgentRunHistoryCatalogService(memoryDir);
    this.agentRunManager = dependencies.agentRunManager ?? AgentRunManager.getInstance();
    this.metadataStore =
      dependencies.metadataStore ?? new AgentRunMetadataStore(memoryDir);
    this.statusProjectionService =
      dependencies.statusProjectionService ??
      new AgentRunStatusProjectionService({
        agentRunManager: this.agentRunManager,
        metadataService: {
          readMetadata: (runId: string) => this.metadataStore.readMetadata(runId),
        },
      });
  }

  /**
   * The run history the user browses; runs of internal agents are left out while they are hidden (autobyteus-308).
   * `limitPerAgent` keeps the newest runs of each agent in each folder, and every run that waits for the user;
   * `null` keeps every run (the Runs view).
   */
  async listRunHistory(limitPerAgent: number | null = 6, include: (row: RunHistoryIndexRow) => boolean = () => true): Promise<RunHistoryWorkspaceGroup[]> {
    const [rows, hidden] = await Promise.all([this.catalogService.listCatalogRows(), this.visibility.hiddenDefinitionIds()]);
    const applications = await this.applicationRunsOf(rows.map((row) => row.runId));
    const workspaceMap = new Map<string, Map<string, {
      agentDefinitionId: string;
      agentName: string;
      rows: RunHistoryIndexRow[];
    }>>();
    for (const row of rows) {
      if (row.archivedAt || hidden.has(row.agentDefinitionId) || !applications.isListed(row.runId) || !include(row)) {
        continue;
      }
      const workspaceRootPath = canonicalizeWorkspaceRootPath(row.workspaceRootPath);
      let agentMap = workspaceMap.get(workspaceRootPath);
      if (!agentMap) {
        agentMap = new Map();
        workspaceMap.set(workspaceRootPath, agentMap);
      }
      let agentGroup = agentMap.get(row.agentDefinitionId);
      if (!agentGroup) {
        agentGroup = {
          agentDefinitionId: row.agentDefinitionId,
          agentName: row.agentName,
          rows: [],
        };
        agentMap.set(row.agentDefinitionId, agentGroup);
      }
      agentGroup.rows.push({
        ...row,
        workspaceRootPath,
      });
    }

    const limit = limitPerAgent === null ? null : Math.max(limitPerAgent, 1);
    const workspaceGroups: RunHistoryWorkspaceGroup[] = [];
    for (const [workspaceRootPath, agentMap] of workspaceMap.entries()) {
      const agents: RunHistoryAgentGroup[] = [];
      for (const group of agentMap.values()) {
        const limitedRows = this.newestAndWaiting(group.rows, limit);
        agents.push({
          agentDefinitionId: group.agentDefinitionId,
          agentName: group.agentName,
          runs: await Promise.all(limitedRows.map((row) => this.toHistoryItem(row, applications.ownerOf(row.runId)))),
        });
      }
      agents.sort((a, b) => a.agentName.localeCompare(b.agentName));
      workspaceGroups.push({
        workspaceRootPath,
        workspaceName: workspaceDisplayNameFromRootPath(workspaceRootPath),
        agents,
      });
    }

    workspaceGroups.sort((a, b) => a.workspaceName.localeCompare(b.workspaceName));
    return workspaceGroups;
  }

  /**
   * The runs one selection lists (a Project's runs), grouped by agent definition like a workspace's: archived and
   * hidden-definition runs are left out; each group keeps its `limitPerAgent` newest runs and every run that waits for
   * the user, newest first.
   */
  async listAgentGroupsOf(
    select: Readonly<{ includes(row: RunHistoryIndexRow): boolean }>,
    limitPerAgent = 6,
  ): Promise<RunHistoryAgentGroup[]> {
    const [rows, hidden] = await Promise.all([this.catalogService.listCatalogRows(), this.visibility.hiddenDefinitionIds()]);
    const groups = new Map<string, { agentDefinitionId: string; agentName: string; rows: RunHistoryIndexRow[] }>();
    for (const row of rows) {
      if (row.archivedAt || hidden.has(row.agentDefinitionId) || !select.includes(row)) continue;
      const group = groups.get(row.agentDefinitionId)
        ?? { agentDefinitionId: row.agentDefinitionId, agentName: row.agentName, rows: [] };
      group.rows.push(row);
      groups.set(row.agentDefinitionId, group);
    }
    const limit = Math.max(limitPerAgent, 1);
    const agents: RunHistoryAgentGroup[] = [];
    for (const group of groups.values()) {
      const listed = this.newestAndWaiting(group.rows, limit);
      agents.push({
        agentDefinitionId: group.agentDefinitionId,
        agentName: group.agentName,
        runs: await Promise.all(listed.map((row) => this.toHistoryItem(row, null))),
      });
    }
    return agents.sort((a, b) => a.agentName.localeCompare(b.agentName));
  }

  /**
   * One agent's listed rows, newest first: its `limit` newest, and every older one that waits for the user. A run of the
   * Agent Builder is listed on its own page: it is always kept and takes none of the `limit` places (autobyteus-927).
   */
  private newestAndWaiting(rows: RunHistoryIndexRow[], limit: number | null): RunHistoryIndexRow[] {
    const newestFirst = rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (limit === null) return newestFirst;
    let ordinary = 0;
    return newestFirst.filter((row) => {
      if (isAgentBuilderRun(row.runId)) return true;
      ordinary += 1;
      return ordinary <= limit || this.waitingRuns.has(row.runId);
    });
  }

  /** The installed application that started this run (record G, the run view), or null. */
  async applicationOwnerOf(runId: string): Promise<RunOwnerApplication | null> {
    return this.applicationRuns.ownerOfRun(runId.trim());
  }

  private async applicationRunsOf(runIds: readonly string[]): Promise<ApplicationRunListView> {
    return this.applicationRuns.viewOfRuns(runIds);
  }

  private async toHistoryItem(row: RunHistoryIndexRow, application: RunOwnerApplication | null): Promise<RunHistoryItem> {
    const projection = await Promise.resolve(
      this.statusProjectionService.getCatalogListStatusProjection(row.runId),
    );
    const terminatedInactive = Boolean(row.terminatedAt) && !projection.isActive;
    return {
      runId: row.runId,
      displayName: await runDisplayNameOf(this.names, createAgentRootExecutionIdentity(row.runId)),
      summary: row.summary,
      status: terminatedInactive ? "offline" : projection.status,
      lastTurnFailed: projection.statusPayload.last_turn_failed,
      isActive: projection.isActive,
      shouldConnectStream: projection.shouldConnectStream,
      statusSource: terminatedInactive ? "TERMINATED_METADATA" : projection.statusSource,
      createdAt: row.createdAt,
      lastActivityAt: await this.lastActivity.forAgentRun({ runId: row.runId, createdAt: row.createdAt, hasCollaboration: row.hasCollaboration === true }),
      archivedAt: row.archivedAt ?? null,
      terminatedAt: row.terminatedAt ?? null,
      hasCollaboration: row.hasCollaboration === true,
      startedInAgentBuilder: isAgentBuilderRun(row.runId),
      application,
    };
  }

  async archiveStoredRun(runId: string): Promise<ArchiveStoredRunResult> {
    return this.workGuard.guard({ rootSubjectKind: "agent", rootRunId: runId.trim() }, "archived", () => this.catalogService.archiveRun(runId));
  }

  /**
   * Archives every unarchived stored run of one agent in one workspace, including runs
   * beyond the history listing cap; runs of the Agent Builder don't stand in that group and are left.
   * An active run blocks the group. Otherwise each archive passes its own delegated-work guard;
   * a refusal leaves the others alone.
   */
  async archiveStoredAgentRunGroup(input: {
    workspaceRootPath: string;
    agentDefinitionId: string;
  }): Promise<ArchiveStoredAgentRunGroupResult> {
    const agentDefinitionId = input.agentDefinitionId.trim();
    if (!input.workspaceRootPath.trim() || !agentDefinitionId) {
      throw new Error("workspaceRootPath and agentDefinitionId are required.");
    }
    const workspaceRootPath = canonicalizeWorkspaceRootPath(input.workspaceRootPath);
    const groupRunIds = (await this.catalogService.listCatalogRows())
      .filter((row) => !row.archivedAt && !isAgentBuilderRun(row.runId)
        && row.agentDefinitionId === agentDefinitionId
        && canonicalizeWorkspaceRootPath(row.workspaceRootPath) === workspaceRootPath)
      .map((row) => row.runId);

    const activeRunIds = groupRunIds.filter(
      (runId) => this.statusProjectionService.getCatalogListStatusProjection(runId).isActive,
    );
    if (activeRunIds.length > 0) {
      return { archivedRunIds: [], activeRunIds, failedRunIds: [], failureReasons: [] };
    }

    const result: ArchiveStoredAgentRunGroupResult = { archivedRunIds: [], activeRunIds: [], failedRunIds: [], failureReasons: [] };
    for (const runId of groupRunIds) {
      const archived = await this.archiveStoredRun(runId);
      if (archived.success) result.archivedRunIds.push(runId);
      else {
        result.failedRunIds.push(runId);
        result.failureReasons.push(archived.message);
      }
    }
    return result;
  }

  /** The user's delete: refused for a run an installed application owns (it deletes its runs itself). */
  async deleteStoredRun(runId: string): Promise<DeleteStoredRunResult> {
    await this.applicationRuns.requireDeletable(runId.trim());
    return this.removeRun(runId);
  }

  /**
   * An application's delete of its own binding's run (autobyteus-80 UC-002), through its orchestration host: the same
   * removal as the user's. A run with no history row answers success, so a repeated delete completes.
   */
  deleteApplicationRun(runId: string): Promise<DeleteStoredRunResult> {
    return this.removeRun(runId);
  }

  private async removeRun(runId: string): Promise<DeleteStoredRunResult> {
    const root = createAgentRootExecutionIdentity(runId.trim());
    const result = await this.workGuard.guard(root, "deleted", () => this.catalogService.deleteRun(runId));
    if (result.success) this.episodicCatalog.runDeleted(root);
    return result;
  }
}

let processService: AgentRunHistoryService | null = null;
/** The composition root sets the process service it created (SR-047 step 8); the returned function releases it. */
export const setProcessAgentRunHistoryService = (service: AgentRunHistoryService): (() => void) => {
  processService = service;
  return () => { if (processService === service) processService = null; };
};
/** The process service; its callers are older lookups (FU-011). */
export const getAgentRunHistoryService = (): AgentRunHistoryService => {
  if (!processService) throw new Error("AgentRunHistoryService is created by the composition root.");
  return processService;
};
