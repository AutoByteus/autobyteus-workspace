import type { PeerRunOf } from "../../agent-collaboration/execution/remote/peer-runs.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import type { HistoryPageAt, HistoryRead } from "../projection/history-window.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";
import { AgentRunViewProjectionService } from "./agent-run-view-projection-service.js";
import { TeamRunExecutionTreeLocationService } from "./team-run-execution-tree-location-service.js";
import {
  RunFileChangeProjectionService,
  getRunFileChangeProjectionService,
  type ResolvedRunFileChangeEntry,
} from "./run-file-change-projection-service.js";
import type { RunFileChangeEntry } from "../../services/run-file-changes/run-file-change-types.js";
import {
  tagTeamAgentExecution,
  type LocatedTeamCollaborationAgentExecution,
} from "../../agent-collaboration/execution/services/collaboration-execution-location-service.js";
import { CollaborationMemberNotFoundError } from "../../agent-collaboration/execution/domain/collaboration-member-not-found-error.js";

const required = (value: string, field: string): string => {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${field} is required.`);
  return normalized;
};

export class TeamMemberRunViewProjectionService {
  private readonly peerRunOf: PeerRunOf;
  private readonly agentViews: AgentRunViewProjectionService;
  private readonly locations: TeamRunExecutionTreeLocationService;
  private readonly injectedFileChanges: RunFileChangeProjectionService | null;

  constructor(options: {
    /** A run on a peer node, by its own identity (SR-066), from the composition. */
    peerRunOf: PeerRunOf;
    memoryDir?: string;
    agentRunViewProjectionService?: AgentRunViewProjectionService;
    locations?: TeamRunExecutionTreeLocationService;
    runFileChangeProjectionService?: RunFileChangeProjectionService;
  }) {
    const memoryDir = options.memoryDir ?? appConfigProvider.config.getMemoryDir();
    this.peerRunOf = options.peerRunOf;
    this.agentViews = options.agentRunViewProjectionService ?? new AgentRunViewProjectionService(memoryDir);
    this.locations = options.locations ?? new TeamRunExecutionTreeLocationService({ memoryDir });
    this.injectedFileChanges = options.runFileChangeProjectionService ?? null;
  }

  /** Whether the root TeamRun holds this local member (its own stream's admission, autobyteus-688 C-6). */
  async hasMember(rootTeamRunId: string, agentRunId: string): Promise<boolean> {
    if (this.peerRunOf(agentRunId.trim())) return false;
    return this.requireLocation(rootTeamRunId, agentRunId).then(() => true, (error: unknown) => {
      if (error instanceof CollaborationMemberNotFoundError) return false;
      throw error;
    });
  }

  /**
   * A local member's history, read at its location and named with its Team (autobyteus-688 C-4, C-6): its window (no
   * `page`), or the whole turns before the page's turn.
   */
  async getHistory(rootTeamRunId: string, agentRunId: string, page: HistoryPageAt | null = null): Promise<HistoryRead> {
    const location = await this.requireLocation(rootTeamRunId, agentRunId);
    return this.agentViews.getHistoryFromMetadata({ runId: location.agentRunId, metadata: metadataFor(location), page,
      subject: { agentRunId: location.agentRunId, root: { kind: "agent_team", runId: location.rootTeamRunId } } });
  }

  /** The member's artifacts: live while the team runs, else its stored file changes. */
  async getFileChanges(rootTeamRunId: string, agentRunId: string): Promise<RunFileChangeEntry[]> {
    const location = await this.requireLocation(rootTeamRunId, agentRunId);
    return this.fileChanges().getLocatedCollaborationMemberProjection(location);
  }

  /** One recorded file change of the member, resolved against its own launch workspace. */
  async resolveFileChangeEntry(rootTeamRunId: string, agentRunId: string, filePath: string): Promise<ResolvedRunFileChangeEntry | null> {
    const location = await this.requireLocation(rootTeamRunId, agentRunId);
    return this.fileChanges().resolveLocatedCollaborationMemberEntry(location, filePath);
  }

  private fileChanges(): RunFileChangeProjectionService {
    return this.injectedFileChanges ?? getRunFileChangeProjectionService();
  }

  private async requireLocation(rootTeamRunId: string, agentRunId: string): Promise<LocatedTeamCollaborationAgentExecution> {
    const root = required(rootTeamRunId, "rootTeamRunId");
    const run = required(agentRunId, "agentRunId");
    const found = await this.locations.findAgent({ rootTeamRunId: root, agentRunId: run });
    if (!found || found.rootTeamRunId !== root) {
      throw new CollaborationMemberNotFoundError(`AgentRun '${run}' was not found in root TeamRun '${root}'.`);
    }
    return tagTeamAgentExecution(found);
  }
}

const metadataFor = (location: LocatedTeamCollaborationAgentExecution): AgentRunMetadata => {
  // The member's own stored node (a former member's too): its launch and its own runtime session.
  const source = location.configuredPlacement;
  const launch = source.launchConfiguration;
  return {
    runId: location.agentRunId,
    agentDefinitionId: source.agentDefinitionId,
    workspaceRootPath: launch.workspaceRootPath ?? process.cwd(),
    memoryDir: location.memoryDir,
    llmModelIdentifier: launch.llmModelIdentifier,
    llmConfig: launch.llmConfig as Record<string, unknown> | null,
    autoExecuteTools: launch.autoExecuteTools,
    runtimeKind: launch.runtimeKind as AgentRunMetadata["runtimeKind"],
    platformAgentRunId: source.platformAgentRunId ?? null,
  };
};

let processService: TeamMemberRunViewProjectionService | null = null;
/** The composition root sets the process service it created with the tree (SR-047 step 8); the returned function releases it. */
export const setProcessTeamMemberRunViewProjectionService = (service: TeamMemberRunViewProjectionService): (() => void) => {
  processService = service;
  return () => { if (processService === service) processService = null; };
};
/** The process service; its callers are older lookups (FU-011). */
export const getTeamMemberRunViewProjectionService = (): TeamMemberRunViewProjectionService => {
  if (!processService) throw new Error("TeamMemberRunViewProjectionService is created by the composition root.");
  return processService;
};
