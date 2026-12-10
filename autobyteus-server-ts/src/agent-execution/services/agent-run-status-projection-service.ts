import { appConfigProvider } from "../../config/app-config-provider.js";
import { AgentMemoryLayout } from "../../agent-memory/store/agent-memory-layout.js";
import { turnFailedOf } from "../turn-failures/turn-failure-records.js";
import { AgentRunManager } from "./agent-run-manager.js";
import {
  buildAgentStatusPayload,
  type AgentApiStatus,
  type AgentStatusPayload,
} from "../domain/agent-status-payload.js";
import type { RunKnownStatus } from "../../run-history/domain/agent-run-history-index-types.js";
import {
  AgentRunMetadataService,
  getAgentRunMetadataService,
} from "../../run-history/services/agent-run-metadata-service.js";
import {
  AgentRunCommandStatusOverlayStore,
  getAgentRunCommandStatusOverlayStore,
} from "./agent-run-command-status-overlay-store.js";
import {
  AgentRunCommandRegistry,
  getAgentRunCommandRegistry,
} from "./agent-run-command-registry.js";

export type AgentRunStatusSource =
  | "COMMAND_OVERLAY"
  | "ACTIVE_RUNTIME"
  | "PREPARED_IDENTITY"
  | "HISTORICAL_METADATA"
  | "TERMINATED_METADATA"
  | "MISSING";

export type AgentRunStatusProjection = {
  runId: string;
  status: AgentApiStatus;
  isActive: boolean;
  shouldConnectStream: boolean;
  lastKnownStatus: RunKnownStatus;
  statusSource: AgentRunStatusSource;
  statusPayload: AgentStatusPayload;
  command?: {
    messageId: string;
    state: "STARTING" | "ADMITTED" | "HELD" | "FORWARDED" | "FAILED";
    updatedAt: string;
  } | null;
};

export class AgentRunStatusProjectionService {
  constructor(private readonly deps: {
    agentRunManager?: AgentRunManager;
    metadataService?: Pick<AgentRunMetadataService, "readMetadata">;
    overlayStore?: AgentRunCommandStatusOverlayStore;
    commandRegistry?: AgentRunCommandRegistry;
    /** A standalone run's memory directory: its stored one, else the layout's (autobyteus-83: its failed turns are kept there). */
    memoryDirOf?: (runId: string, storedMemoryDir: string | null) => string;
  } = {}) {}

  /** The run's memory directory, or null for a run whose id forms no safe folder (that run alone reads no failure). */
  private memoryDirOfRun(runId: string, storedMemoryDir: string | null): string | null {
    if (!runId) return null;
    try {
      return (this.deps.memoryDirOf
        ?? ((id, stored) => stored?.trim() || new AgentMemoryLayout(appConfigProvider.config.getMemoryDir()).getStandaloneRunDirPath(id)))(runId, storedMemoryDir);
    } catch (error) {
      console.warn(`[agent-run-status] run '${runId}' has no readable memory folder: ${String(error)}`);
      return null;
    }
  }

  getCatalogListStatusProjection(runId: string): AgentRunStatusProjection {
    const normalizedRunId = runId.trim();
    const liveProjection = this.getOverlayOrActiveProjection(normalizedRunId);
    if (liveProjection) {
      return liveProjection;
    }
    return this.fromMetadataFallback({
      runId: normalizedRunId,
      status: "offline",
      lastKnownStatus: "IDLE",
      statusSource: "HISTORICAL_METADATA",
      memoryDir: this.memoryDirOfRun(normalizedRunId, null),
    });
  }

  async getRunStatusProjection(runId: string): Promise<AgentRunStatusProjection> {
    const normalizedRunId = runId.trim();
    const metadataService = this.deps.metadataService ?? getAgentRunMetadataService();
    const liveProjection = this.getOverlayOrActiveProjection(normalizedRunId);
    if (liveProjection) {
      return liveProjection;
    }

    const metadata = normalizedRunId ? await metadataService.readMetadata(normalizedRunId) : null;
    if (!metadata) {
      return this.fromMetadataFallback({
        runId: normalizedRunId,
        status: "offline",
        lastKnownStatus: "TERMINATED",
        statusSource: "MISSING",
        memoryDir: null,
      });
    }

    if (metadata.preparedAt && !metadata.startedAt) {
      return this.fromMetadataFallback({
        runId: normalizedRunId,
        status: "offline",
        lastKnownStatus: "IDLE",
        statusSource: "PREPARED_IDENTITY",
        memoryDir: null,
      });
    }

    return this.fromMetadataFallback({
      runId: normalizedRunId,
      status: "offline",
      lastKnownStatus: "IDLE",
      statusSource: "HISTORICAL_METADATA",
      memoryDir: this.memoryDirOfRun(normalizedRunId, metadata.memoryDir ?? null),
    });
  }

  private getOverlayOrActiveProjection(normalizedRunId: string): AgentRunStatusProjection | null {
    if (!normalizedRunId) {
      return null;
    }
    const agentRunManager = this.deps.agentRunManager ?? AgentRunManager.getInstance();
    const overlayStore = this.deps.overlayStore ?? getAgentRunCommandStatusOverlayStore();
    const commandRegistry = this.deps.commandRegistry ?? getAgentRunCommandRegistry();

    const activeRun = agentRunManager.getActiveRun(normalizedRunId);
    const outstanding = commandRegistry.getPresentedOutstandingRecord(normalizedRunId);

    if (activeRun) {
      const snapshot = activeRun.getStatusSnapshot();
      return this.buildProjection({
        runId: normalizedRunId,
        status: snapshot.status,
        isActive: true,
        shouldConnectStream: true,
        lastKnownStatus: snapshot.status === "error" ? "ERROR" : "ACTIVE",
        statusSource: "ACTIVE_RUNTIME",
        statusPayload: snapshot,
        command: outstanding ? {
          messageId: outstanding.messageId,
          state: this.toProjectedCommandState(outstanding.state),
          updatedAt: outstanding.updatedAt,
        } : null,
      });
    }

    const overlay = overlayStore.getOverlay(normalizedRunId);
    if (overlay) {
      const overlayRecord = overlay.messageId
        ? commandRegistry.getRecord(normalizedRunId, overlay.messageId)
        : outstanding;
      return this.buildProjection({
        runId: normalizedRunId,
        status: overlay.status,
        isActive: overlay.status === "initializing",
        shouldConnectStream: overlay.status === "initializing",
        lastKnownStatus: overlay.status === "error" ? "ERROR" : "ACTIVE",
        statusSource: "COMMAND_OVERLAY",
        statusPayload: overlay.statusPayload,
        command: overlayRecord ? {
          messageId: overlayRecord.messageId,
          state: this.toProjectedCommandState(overlayRecord.state),
          updatedAt: overlayRecord.updatedAt,
        } : null,
      });
    }

    return null;
  }


  private toProjectedCommandState(
    state: "STARTING" | "ADMITTED" | "HELD" | "FORWARDED" | "COMPLETED" | "FAILED" | "REJECTED" | "CANCELLED",
  ): "STARTING" | "ADMITTED" | "HELD" | "FORWARDED" | "FAILED" {
    if (state === "HELD") return "HELD";
    if (state === "FORWARDED") {
      return "FORWARDED";
    }
    if (state === "ADMITTED") {
      return "ADMITTED";
    }
    if (state === "FAILED" || state === "REJECTED" || state === "CANCELLED") {
      return "FAILED";
    }
    return "STARTING";
  }

  private fromMetadataFallback(input: {
    runId: string;
    status: AgentApiStatus;
    lastKnownStatus: RunKnownStatus;
    statusSource: AgentRunStatusSource;
    /** The run's folder, where its latest failure may still be open; null for a run that has none to read. */
    memoryDir: string | null;
  }): AgentRunStatusProjection {
    const { memoryDir, ...projection } = input;
    return this.buildProjection({
      ...projection,
      isActive: false,
      shouldConnectStream: false,
      statusPayload: buildAgentStatusPayload({
        status: input.status,
        // A run that is not live has no background tasks running.
        backgroundTasksRunning: 0,
        lastTurnFailed: turnFailedOf(input.status, memoryDir),
        agentId: input.runId,
      }),
      command: null,
    });
  }

  private buildProjection(input: AgentRunStatusProjection): AgentRunStatusProjection {
    return input;
  }
}

let cachedAgentRunStatusProjectionService: AgentRunStatusProjectionService | null = null;
let cachedProjectionMemoryDir: string | null = null;

export const getAgentRunStatusProjectionService = (): AgentRunStatusProjectionService => {
  const memoryDir = appConfigProvider.config.getMemoryDir();
  if (!cachedAgentRunStatusProjectionService || cachedProjectionMemoryDir !== memoryDir) {
    cachedAgentRunStatusProjectionService = new AgentRunStatusProjectionService();
    cachedProjectionMemoryDir = memoryDir;
  }
  return cachedAgentRunStatusProjectionService;
};
