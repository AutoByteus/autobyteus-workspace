import type { PeerRunOf } from "../../agent-collaboration/execution/remote/peer-runs.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import type { HistoryPageAt, HistoryRead } from "../projection/history-window.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";
import { AgentRunViewProjectionService } from "./agent-run-view-projection-service.js";
import {
  AgentOrgExecutionTreeLocationService,
  type LocatedAgentOrgAgentExecution,
} from "../../agent-org-execution/services/agent-org-execution-tree-location-service.js";
import { AgentOrgRunManager } from "../../agent-org-execution/services/agent-org-run-manager.js";
import { TokenUsageRunStore } from "../../token-usage/providers/token-usage-run-store.js";
import type { TokenUsageRunSummaryPayload } from "../../agent-execution/domain/agent-run-token-usage.js";
import { locatedExecutionSource } from "../../agent-collaboration/execution/services/collaboration-execution-location-service.js";
import { CollaborationMemberNotFoundError } from "../../agent-collaboration/execution/domain/collaboration-member-not-found-error.js";
import {
  RunFileChangeProjectionService,
  getRunFileChangeProjectionService,
  type ResolvedRunFileChangeEntry,
} from "./run-file-change-projection-service.js";
import type { RunFileChangeEntry } from "../../services/run-file-changes/run-file-change-types.js";
import type { OrgUnitMemberViews } from "./org-unit-member-views.js";

const required = (value: string, field: string): string => {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${field} is required.`);
  return normalized;
};

export class AgentOrgMemberRunViewProjectionService {
  private readonly peerRunOf: PeerRunOf;
  private readonly agentViews: AgentRunViewProjectionService;
  private readonly locations: AgentOrgExecutionTreeLocationService;
  private readonly tokenUsage: TokenUsageRunStore;
  private readonly injectedFileChanges: RunFileChangeProjectionService | null;
  private readonly units: OrgUnitMemberViews | null;

  constructor(options: {
    /** A run on a peer node, by its own identity (SR-066), from the composition. */
    peerRunOf: PeerRunOf;
    memoryDir?: string;
    agentRunViewProjectionService?: AgentRunViewProjectionService;
    locations?: AgentOrgExecutionTreeLocationService;
    tokenUsage?: TokenUsageRunStore;
    runFileChangeProjectionService?: RunFileChangeProjectionService;
    /** An Org container's members, read from their unit runs (org-teams-follow-definition). */
    units?: OrgUnitMemberViews;
  }) {
    this.units = options.units ?? null;
    const memoryDir = options.memoryDir ?? appConfigProvider.config.getMemoryDir();
    this.peerRunOf = options.peerRunOf;
    this.agentViews = options.agentRunViewProjectionService ?? new AgentRunViewProjectionService(memoryDir);
    this.locations = options.locations ?? new AgentOrgExecutionTreeLocationService({
      memoryDir,
      manager: AgentOrgRunManager.getInstance(),
    });
    this.tokenUsage = options.tokenUsage ?? new TokenUsageRunStore();
    this.injectedFileChanges = options.runFileChangeProjectionService ?? null;
  }

  async getTokenUsageSummary(
    orgRunId: string,
    memberAddress: string,
    agentRunId: string,
  ): Promise<TokenUsageRunSummaryPayload> {
    if (await this.unitOf(orgRunId, memberAddress, agentRunId)) return this.units!.tokenUsage(agentRunId.trim());
    const location = await this.requireLocation(orgRunId, memberAddress, agentRunId);
    const summary = await this.tokenUsage.getAgentRunSummary(location.agentRunId);
    if (summary.run_id !== location.agentRunId || summary.root_team_run_id !== null) {
      throw new Error(`AgentOrg token usage for '${location.agentRunId}' has incompatible root identity.`);
    }
    return summary;
  }

  /** The member's artifacts: live while the org runs, else its stored file changes. */
  async getFileChanges(orgRunId: string, memberAddress: string, agentRunId: string): Promise<RunFileChangeEntry[]> {
    const unit = await this.unitOf(orgRunId, memberAddress, agentRunId);
    if (unit) return this.units!.fileChanges(unit, agentRunId.trim());
    const location = await this.requireLocation(orgRunId, memberAddress, agentRunId);
    return this.fileChanges().getLocatedCollaborationMemberProjection(location);
  }

  /** One recorded file change of the member, resolved against its own launch workspace. */
  async resolveFileChangeEntry(
    orgRunId: string,
    memberAddress: string,
    agentRunId: string,
    filePath: string,
  ): Promise<ResolvedRunFileChangeEntry | null> {
    const unit = await this.unitOf(orgRunId, memberAddress, agentRunId);
    if (unit) return this.units!.resolveFileChange(unit, agentRunId.trim(), filePath);
    const location = await this.requireLocation(orgRunId, memberAddress, agentRunId);
    return this.fileChanges().resolveLocatedCollaborationMemberEntry(location, filePath);
  }

  /** An Org container's member's unit; `null` for a released Org run (its own location answers). */
  private unitOf(orgRunId: string, memberAddress: string, agentRunId: string) {
    return this.units ? this.units.unitOf(required(orgRunId, "orgRunId"), required(memberAddress, "memberAddress"), required(agentRunId, "agentRunId")) : Promise.resolve(null);
  }

  private fileChanges(): RunFileChangeProjectionService {
    return this.injectedFileChanges ?? getRunFileChangeProjectionService();
  }

  /** Whether the Org holds this local member (its own stream's admission, autobyteus-688 C-6). */
  async hasMember(orgRunId: string, agentRunId: string): Promise<boolean> {
    if (this.peerRunOf(agentRunId.trim())) return false;
    return this.memberWindowRead(orgRunId, agentRunId).then(() => true, (error: unknown) => {
      if (error instanceof CollaborationMemberNotFoundError) return false;
      throw error;
    });
  }

  /**
   * Where a member's run lives (autobyteus-688 C-6, F-API-3): a Team unit's member in that Team's root; any other member
   * as an agent run of its own (an Org agent unit's root, or a released Org run's member).
   */
  async memberHost(orgRunId: string, agentRunId: string): Promise<Readonly<{ kind: "team"; teamRunId: string } | { kind: "agent" }>> {
    const unit = this.units ? await this.units.unitOfAgent(required(orgRunId, "orgRunId"), required(agentRunId, "agentRunId")) : null;
    return unit?.unit.kind === "agent_team" ? { kind: "team", teamRunId: unit.unit.teamRunId } : { kind: "agent" };
  }

  /**
   * A local member's history, at its unit or its location (autobyteus-688 C-4, C-6): its window (no `page`), or the
   * whole turns before the page's turn.
   */
  async getHistory(orgRunId: string, agentRunId: string, page: HistoryPageAt | null = null): Promise<HistoryRead> {
    return (await this.memberWindowRead(orgRunId, agentRunId))(page);
  }

  /** The read of a member's history, at its unit or its location; the member is found first (refused when it is not). */
  private async memberWindowRead(orgRunId: string, agentRunId: string): Promise<(page: HistoryPageAt | null) => Promise<HistoryRead>> {
    const root = required(orgRunId, "orgRunId");
    const run = required(agentRunId, "agentRunId");
    const unit = this.units ? await this.units.unitOfAgent(root, run) : null;
    if (unit) return (page) => this.units!.history(unit.unit, run, page);
    const location = await this.locations.findAgent({ rootRunId: root, agentRunId: run });
    if (!location || location.rootRunId !== root || !locatedExecutionSource(location)) {
      throw new CollaborationMemberNotFoundError(`AgentRun '${run}' was not found in AgentOrg '${root}'.`);
    }
    return (page) => this.agentViews.getHistoryFromMetadata({ runId: location.agentRunId, metadata: metadataFor(location), page,
      subject: { agentRunId: location.agentRunId, root: { kind: "agent_org", runId: root } } });
  }

  private async requireLocation(orgRunId: string, memberAddress: string, agentRunId: string): Promise<LocatedAgentOrgAgentExecution> {
    const root = required(orgRunId, "orgRunId");
    const address = required(memberAddress, "memberAddress");
    const run = required(agentRunId, "agentRunId");
    const location = await this.locations.findAgent({
      rootRunId: root,
      memberAddress: address,
      agentRunId: run,
    });
    if (!location || location.rootRunId !== root || location.memberAddress !== address) {
      throw new CollaborationMemberNotFoundError(`AgentRun '${run}' at '${address}' was not found in AgentOrg '${root}'.`);
    }
    if (!locatedExecutionSource(location)) {
      throw new CollaborationMemberNotFoundError(`AgentRun '${run}' has no configured AgentOrg launch placement or recorded source.`);
    }
    return location;
  }
}

const metadataFor = (location: LocatedAgentOrgAgentExecution): AgentRunMetadata => {
  // A configured member's placement, or a delegated copy's own recorded source (by execution kind).
  const source = locatedExecutionSource(location)!;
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
    platformAgentRunId: location.platformAgentRunId,
  };
};

let processService: AgentOrgMemberRunViewProjectionService | null = null;
/** The composition root sets the process service it created with the tree (SR-047 step 8); the returned function releases it. */
export const setProcessAgentOrgMemberRunViewProjectionService = (service: AgentOrgMemberRunViewProjectionService): (() => void) => {
  processService = service;
  return () => { if (processService === service) processService = null; };
};
/** The process service; its callers are older lookups (FU-011). */
export const getAgentOrgMemberRunViewProjectionService = (): AgentOrgMemberRunViewProjectionService => {
  if (!processService) throw new Error("AgentOrgMemberRunViewProjectionService is created by the composition root.");
  return processService;
};
