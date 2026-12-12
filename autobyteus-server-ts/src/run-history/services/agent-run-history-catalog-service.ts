import { RootRunPackageReadinessIndex } from "./root-run-package-readiness-index.js";
import type { LaunchConfigurationSource } from "../../agent-collaboration/domain/launch-configuration-source.js";
import fs from "node:fs/promises";
import path from "node:path";
import { appConfigProvider } from "../../config/app-config-provider.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { RunHistoryIndexRow } from "../domain/agent-run-history-index-types.js";
import type { AgentRunHistoryIndexRowRecord } from "../store/agent-run-history-index-record-types.js";
import { AgentRunHistoryIndexStore } from "../store/agent-run-history-index-store.js";
import { AgentRunMetadataStore } from "../store/agent-run-metadata-store.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";
import { AgentRunHistoryIdentityResolver } from "./agent-run-history-identity.js";
import { createRootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { getProjectTaskService, type ProjectTaskService } from "../../projects/services/project-task-service.js";
import { compactSummary } from "./run-history-service-helpers.js";
import {
  normalizeAgentRunHistoryIndexRow as normalizeRow,
  projectAgentRunHistoryIndexRow,
} from "./agent-run-history-row-projector.js";
import {
  createStandaloneRunLiveness,
  type AgentRunActivityLookup,
  type StandaloneRunCollaborationRoots,
  type StandaloneRunLiveness,
} from "./standalone-run-liveness.js";
import { cloneRows, getState, type CatalogState } from "./agent-run-history-catalog-state.js";
import {
  commitAgentRunRuntimeSwitch,
  type AgentRunModelConfigCommitResult,
  type RunSelectionToCommit,
} from "./agent-run-runtime-switch-commit.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

type CatalogMutationResult<T> = {
  value: T;
  shouldFlush: boolean;
};

type AgentDefinitionLookup = {
  getAgentDefinitionById(
    agentDefinitionId: string,
  ): Promise<{ name?: string | null } | null>;
};

/** The Org container's history row, which a unit run of that Org is listed, archived and deleted with. */
type OrgRowLookup = Readonly<{
  getCatalogRow(orgRunId: string): Promise<{ archivedAt: string | null } | null>;
}>;

/** Whether a run exists to act on, and whether it was archived: its own row, or its Org's row for a unit of an Org container. */
export type RunStanding = "absent" | "present" | "archived";

const isPreparedIdentity = (metadata: AgentRunMetadata): boolean =>
  Boolean(metadata.preparedAt) && !metadata.startedAt;

export interface CatalogMutationResultMessage {
  success: boolean;
  message: string;
}

export class AgentRunHistoryCatalogService {
  private readonly readiness: RootRunPackageReadinessIndex;
  private readonly indexStore: AgentRunHistoryIndexStore;
  private readonly metadataStore: AgentRunMetadataStore;
  private readonly identityResolver: AgentRunHistoryIdentityResolver;
  private readonly agentDefinitionService: AgentDefinitionLookup;
  private readonly liveness: StandaloneRunLiveness;
  private readonly state: CatalogState;
  private readonly definitionNameCache = new Map<string, string>();
  private readonly adHocTasks?: Pick<ProjectTaskService, "deleteAdHocTasksDelegatedFrom">;
  private readonly orgCatalog?: () => OrgRowLookup;

  constructor(
    private readonly memoryDir: string,
    dependencies: {
      indexStore?: AgentRunHistoryIndexStore;
      metadataStore?: AgentRunMetadataStore;
      identityResolver?: AgentRunHistoryIdentityResolver;
      agentDefinitionService?: AgentDefinitionLookup;
      agentRunManager?: AgentRunActivityLookup;
      collaborationRoots?: StandaloneRunCollaborationRoots;
      adHocTasks?: Pick<ProjectTaskService, "deleteAdHocTasksDelegatedFrom">; // default: the process Task service
      /** The Org history, built after this catalog (so a function): a unit run of an Org container has no row of its own. */
      orgCatalog?: () => OrgRowLookup;
    } = {},
  ) {
    this.adHocTasks = dependencies.adHocTasks;
    this.orgCatalog = dependencies.orgCatalog;
    this.indexStore =
      dependencies.indexStore ?? new AgentRunHistoryIndexStore(memoryDir);
    this.metadataStore =
      dependencies.metadataStore ?? new AgentRunMetadataStore(memoryDir);
    this.identityResolver =
      dependencies.identityResolver ?? new AgentRunHistoryIdentityResolver(memoryDir);
    this.agentDefinitionService =
      dependencies.agentDefinitionService ?? {
        getAgentDefinitionById: async (agentDefinitionId: string) => {
          const { AgentDefinitionService } = await import(
            "../../agent-definition/services/agent-definition-service.js"
          );
          return AgentDefinitionService.getInstance().getAgentDefinitionById(agentDefinitionId);
        },
      };
    this.liveness = createStandaloneRunLiveness(dependencies);
    this.state = getState(memoryDir);
    this.readiness = new RootRunPackageReadinessIndex(memoryDir);
  }

  async listCatalogRows(): Promise<RunHistoryIndexRow[]> {
    await this.ensureInitialized();
    await this.readiness.awaitReady();
    return this.getSortedRows().filter((row) => this.readiness.isAdmitted("agent", row.runId));
  }

  async getCatalogRow(runId: string): Promise<RunHistoryIndexRow | null> {
    await this.ensureInitialized();
    await this.readiness.awaitReady();
    return this.readiness.isAdmitted("agent", runId) ? this.state.rows.get(runId.trim()) ?? null : null;
  }

  /**
   * The one answer to "this run exists and is not archived": its own row; a unit run of an Org container (no row of its
   * own, `recordPreparedUnit`) has its Org's row; else absent. Reads only (it never enters the write queue).
   */
  async standingOf(runId: string): Promise<RunStanding> {
    const own = await this.getCatalogRow(runId);
    const containedIn = own ? null : (await this.metadataStore.readMetadata(runId.trim()))?.containedIn;
    const row = own ?? (containedIn ? await this.orgCatalog?.().getCatalogRow(containedIn.orgRunId) : null);
    return !row ? "absent" : row.archivedAt ? "archived" : "present";
  }

  async recordPreparedRun(input: {
    runId: string;
    metadata: AgentRunMetadata;
    summary?: string | null;
    createdAt?: string;
  }): Promise<void> {
    const createdAt = input.createdAt ?? input.metadata.preparedAt ?? new Date().toISOString();
    await this.enqueue(async () => {
      const row = projectAgentRunHistoryIndexRow({
        runId: input.runId,
        metadata: input.metadata,
        agentName: await this.resolveAgentName(input.metadata.agentDefinitionId),
        summary: input.summary ?? "",
        createdAt,
      });
      if (this.state.rows.has(row.runId) || await this.metadataStore.readMetadata(row.runId)) {
        throw new Error(`Run '${row.runId}' already exists in standalone history.`);
      }

      await this.metadataStore.writeMetadata(row.runId, {
        ...input.metadata,
        runId: row.runId,
      });
      const stagedRows = cloneRows(this.state.rows);
      stagedRows.set(row.runId, row);
      try {
        await this.flushRows(stagedRows);
        this.state.rows = stagedRows;
      } catch (error) {
        await fs.rm(path.dirname(this.metadataStore.getMetadataPath(row.runId)), {
          recursive: true,
          force: true,
        }).catch(() => undefined);
        throw error;
      }
    });
    await this.readiness.admitCurrent("agent", input.runId);
  }

  /**
   * A unit of an Org container (org-teams-follow-definition, contract §8): its own file and its package admission, and no
   * history row (it is listed under its Org, never as a top-level run).
   */
  async recordPreparedUnit(input: { runId: string; metadata: AgentRunMetadata }): Promise<void> {
    await this.enqueue(async () => {
      if (this.state.rows.has(input.runId) || await this.metadataStore.readMetadata(input.runId)) {
        throw new Error(`Run '${input.runId}' already exists.`);
      }
      await this.metadataStore.writeMetadata(input.runId, { ...input.metadata, runId: input.runId });
    });
    await this.readiness.admitCurrent("agent", input.runId);
  }

  async recordRunStarted(input: {
    runId: string;
    platformAgentRunId?: string | null;
    runtimeKind?: RuntimeKind;
    startedAt?: string;
    /** The activation commit of an agent runtime switch removes the pending switch in the same write. */
    clearPendingRuntimeSwitch?: boolean;
  }): Promise<AgentRunMetadata | null> {
    return this.mutate(async (rows) => {
      const metadata = await this.metadataStore.readMetadata(input.runId);
      if (!metadata) {
        return { value: null, shouldFlush: false };
      }
      const startedAt = input.startedAt ?? metadata.startedAt ?? new Date().toISOString();
      const { pendingRuntimeSwitch, ...withoutPending } = metadata;
      const nextMetadata: AgentRunMetadata = {
        ...(input.clearPendingRuntimeSwitch ? withoutPending : metadata),
        runtimeKind: input.runtimeKind ?? metadata.runtimeKind,
        platformAgentRunId:
          input.platformAgentRunId === undefined
            ? metadata.platformAgentRunId
            : input.platformAgentRunId,
        startedAt,
      };
      await this.metadataStore.writeMetadata(input.runId, nextMetadata);

      const row = rows.get(input.runId);
      const shouldFlush = Boolean(row?.terminatedAt);
      if (row?.terminatedAt) {
        rows.set(input.runId, normalizeRow({ ...row, terminatedAt: null }));
      }
      return { value: nextMetadata, shouldFlush };
    });
  }

  /** A stopped run's settings save with an agent runtime and model: model-only edit, switch or undo (see the commit function). */
  async commitRunRuntimeSwitch(input: {
    runId: string;
    selection: RunSelectionToCommit;
    switchId: string;
    /** autobyteus-646 R-19: who chose an automatic switch's launch; a person's Save records `settings`. */
    launchSource?: LaunchConfigurationSource;
  }): Promise<AgentRunModelConfigCommitResult> {
    return this.enqueueValue(async () => {
      const runId = input.runId.trim();
      // The same answer as `standingOf`, read inside this queue (it does not enter the queue again).
      const standing = await this.standingOf(runId);
      return commitAgentRunRuntimeSwitch({
        metadataStore: this.metadataStore,
        runId,
        cataloged: standing !== "absent",
        archived: standing === "archived",
        selection: input.selection,
        switchId: input.switchId,
        ...(input.launchSource ? { launchSource: input.launchSource } : {}),
      });
    });
  }

  async recordRunSummary(input: { runId: string; summary?: string | null }): Promise<void> {
    const summary = compactSummary(input.summary ?? null);
    if (!summary) {
      return;
    }
    await this.mutate(async (rows) => {
      const row = rows.get(input.runId);
      if (!row || row.summary) {
        return { value: undefined, shouldFlush: false };
      }
      rows.set(input.runId, normalizeRow({ ...row, summary }));
      return { value: undefined, shouldFlush: true };
    });
  }

  async recordRunTerminated(input: { runId: string; terminatedAt?: string }): Promise<void> {
    const terminatedAt = input.terminatedAt ?? new Date().toISOString();
    await this.mutate(async (rows) => {
      const row = rows.get(input.runId);
      if (!row || row.terminatedAt === terminatedAt) {
        return { value: undefined, shouldFlush: false };
      }
      rows.set(input.runId, normalizeRow({ ...row, terminatedAt }));
      return { value: undefined, shouldFlush: true };
    });
  }

  /** The run's collaboration package now exists; history can show its children without reading it. */
  async recordCollaborationPackageCreated(input: { runId: string }): Promise<void> {
    await this.mutate(async (rows) => {
      const row = rows.get(input.runId);
      if (!row || row.hasCollaboration) {
        return { value: undefined, shouldFlush: false };
      }
      rows.set(input.runId, normalizeRow({ ...row, hasCollaboration: true }));
      return { value: undefined, shouldFlush: true };
    });
  }

  async archiveRun(rawRunId: string): Promise<CatalogMutationResultMessage> {
    return this.setArchiveState(rawRunId, true);
  }

  async unarchiveRun(rawRunId: string): Promise<CatalogMutationResultMessage> {
    return this.setArchiveState(rawRunId, false);
  }

  async deleteRun(rawRunId: string): Promise<CatalogMutationResultMessage> {
    const identity = this.identityResolver.resolve(rawRunId, { rejectDraftIds: true });
    if (!identity) {
      return { success: false, message: "Invalid run ID path." };
    }
    if (!(await this.liveness.releaseForHistory(identity.runId))) {
      return {
        success: false,
        message: "Run is active. Terminate it before deleting history.",
      };
    }

    const result = await this.removeCatalogRowAndDirectory(identity.runId, identity.runDirPath, "deleted permanently");
    // After the committed delete, the run's ad-hoc Tasks go too (best effort; never throws).
    if (result.success) await (this.adHocTasks ?? getProjectTaskService())
      .deleteAdHocTasksDelegatedFrom(createRootExecutionIdentity({ rootSubjectKind: "agent", rootRunId: identity.runId }));
    return result;
  }

  async cancelPreparedRun(rawRunId: string): Promise<CatalogMutationResultMessage> {
    const identity = this.identityResolver.resolve(rawRunId);
    if (!identity) {
      return { success: false, message: "Invalid run ID path." };
    }
    if (!(await this.liveness.releaseForHistory(identity.runId))) {
      return {
        success: false,
        message: "Prepared run already has an active runtime.",
      };
    }

    return this.enqueueValue<CatalogMutationResultMessage>(async () => {
      const metadata = await this.metadataStore.readMetadata(identity.runId);
      if (!metadata) {
        const stagedRows = cloneRows(this.state.rows);
        const existed = stagedRows.delete(identity.runId);
        if (existed) {
          await this.flushRows(stagedRows);
        }
        this.state.rows = stagedRows;
        return { success: true, message: "Prepared run already removed." };
      }
      if (!isPreparedIdentity(metadata)) {
        return {
          success: false,
          message: "Only unactivated prepared runs can be cancelled.",
        };
      }

      const stagedRows = cloneRows(this.state.rows);
      const result = this.removeCatalogRowAndDirectoryFromRows(
        stagedRows,
        identity.runId,
        "cancelled",
      );
      if (result.shouldFlush) {
        await this.flushRows(stagedRows);
      }
      this.state.rows = stagedRows;
      try {
        await fs.rm(identity.runDirPath, { recursive: true, force: true });
        this.readiness.excludeCurrent("agent", identity.runId, "Prepared run removed.");
      } catch (error) {
        logger.warn(`Run '${identity.runId}' hidden from catalog but filesystem cleanup failed: ${String(error)}`);
        return {
          success: false,
          message: `Run '${identity.runId}' was removed from history, but filesystem cleanup failed. Run the history repair script if cleanup is needed.`,
        };
      }
      return result.value;
    });
  }

  private async setArchiveState(
    rawRunId: string,
    archived: boolean,
  ): Promise<CatalogMutationResultMessage> {
    const identity = this.identityResolver.resolve(rawRunId, { rejectDraftIds: true });
    if (!identity) {
      return { success: false, message: "Invalid run ID path." };
    }
    if (!(await this.liveness.releaseForHistory(identity.runId))) {
      return {
        success: false,
        message: "Run is active. Terminate it before archiving history.",
      };
    }
    const verb = archived ? "archived" : "unarchived";
    return this.mutate<CatalogMutationResultMessage>(async (rows) => {
      const row = rows.get(identity.runId);
      if (!row) {
        return {
          value: { success: false, message: `Run history row not found for '${identity.runId}'.` },
          shouldFlush: false,
        };
      }
      const archivedAt = archived ? row.archivedAt ?? new Date().toISOString() : null;
      rows.set(identity.runId, normalizeRow({ ...row, archivedAt }));
      return {
        value: { success: true, message: `Run '${identity.runId}' ${verb}.` },
        shouldFlush: true,
      };
    });
  }

  private async removeCatalogRowAndDirectory(
    runId: string,
    runDirPath: string,
    resultVerb: string,
  ): Promise<CatalogMutationResultMessage> {
    return this.enqueueValue(async () => {
      const stagedRows = cloneRows(this.state.rows);
      const result = this.removeCatalogRowAndDirectoryFromRows(
        stagedRows,
        runId,
        resultVerb,
      );
      if (result.shouldFlush) {
        await this.flushRows(stagedRows);
      }
      this.state.rows = stagedRows;
      try {
        await fs.rm(runDirPath, { recursive: true, force: true });
        this.readiness.excludeCurrent("agent", runId, "Run removed.");
      } catch (error) {
        logger.warn(`Run '${runId}' hidden from catalog but filesystem cleanup failed: ${String(error)}`);
        return {
          success: false,
          message: `Run '${runId}' was removed from history, but filesystem cleanup failed. Run the history repair script if cleanup is needed.`,
        };
      }
      return result.value;
    });
  }

  private removeCatalogRowAndDirectoryFromRows(
    rows: Map<string, AgentRunHistoryIndexRowRecord>,
    runId: string,
    resultVerb: string,
  ): CatalogMutationResult<CatalogMutationResultMessage> {
    const existed = rows.delete(runId);
    return {
      value: { success: true, message: `Run '${runId}' ${resultVerb}.` },
      shouldFlush: existed,
    };
  }

  private async mutate<T>(
    operation: (
      rows: Map<string, AgentRunHistoryIndexRowRecord>,
    ) => Promise<CatalogMutationResult<T>>,
  ): Promise<T> {
    return this.enqueueValue(async () => {
      const stagedRows = cloneRows(this.state.rows);
      const result = await operation(stagedRows);
      if (result.shouldFlush) {
        await this.flushRows(stagedRows);
        this.state.rows = stagedRows;
      }
      return result.value;
    });
  }

  private async enqueue(operation: () => Promise<void>): Promise<void> {
    await this.ensureInitialized();
    const next = this.state.queue.then(operation, operation);
    this.state.queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  private async enqueueValue<T>(operation: () => Promise<T>): Promise<T> {
    let value!: T;
    await this.enqueue(async () => {
      value = await operation();
    });
    return value;
  }

  private async ensureInitialized(): Promise<void> {
    if (this.state.initialized) {
      return;
    }
    if (!this.state.initPromise) {
      this.state.initPromise = this.indexStore.readIndex()
        .then((rows) => {
          this.state.rows = new Map(rows.map((row) => {
            const normalized = normalizeRow(row);
            return [normalized.runId, normalized];
          }));
          this.state.initialized = true;
        })
        .catch((error) => {
          logger.warn(
            `Failed to initialize run history catalog from index. Run the migration/repair script if history is missing: ${String(error)}`,
          );
          this.state.rows = new Map();
          this.state.initialized = true;
        });
    }
    await this.state.initPromise;
  }

  private getSortedRows(
    rows: Map<string, AgentRunHistoryIndexRowRecord> = this.state.rows,
  ): RunHistoryIndexRow[] {
    return Array.from(rows.values())
      .map(normalizeRow)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private async flushRows(rows: Map<string, AgentRunHistoryIndexRowRecord>): Promise<void> {
    await this.indexStore.writeIndex(this.getSortedRows(rows));
  }

  private async resolveAgentName(agentDefinitionId: string): Promise<string> {
    const cached = this.definitionNameCache.get(agentDefinitionId);
    if (cached) {
      return cached;
    }
    const definition = await this.agentDefinitionService.getAgentDefinitionById(agentDefinitionId);
    const resolvedName = definition?.name?.trim() || agentDefinitionId;
    this.definitionNameCache.set(agentDefinitionId, resolvedName);
    return resolvedName;
  }
}

const cachedCatalogServices = new Map<string, AgentRunHistoryCatalogService>();

export const getAgentRunHistoryCatalogService = (): AgentRunHistoryCatalogService => {
  const memoryDir = appConfigProvider.config.getMemoryDir();
  const key = path.resolve(memoryDir);
  const cached = cachedCatalogServices.get(key);
  if (cached) {
    return cached;
  }
  const created = new AgentRunHistoryCatalogService(memoryDir);
  cachedCatalogServices.set(key, created);
  return created;
};
