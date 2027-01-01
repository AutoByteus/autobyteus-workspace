import type { UserActionRequest } from "@autobyteus/agent-presentation-contracts";
import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import { delegatedRunStatusOf } from "../../running/running-agent-entry.js";
import { openTurnFailureOf } from "../../../agent-execution/turn-failures/turn-failure-records.js";
import type { AgentMemoryLocationService } from "../../../agent-memory/services/agent-memory-location-service.js";
import type { StudioRunModelConfigService } from "../../../run-history/services/studio-run-model-config-service.js";
import type { DelegatedRunResolver, DelegatedTarget } from "./delegated-run-resolver.js";
import { runOwnActivity, type RunActivityReaders } from "./task-run-control.js";

/** Whose run it is and where that run keeps its memory; null where the run does not record it. */
type AgentRunMemory = Readonly<{ agentDefinitionId: string | null; memoryDir: string | null }>;

/** What an agent's answer holds besides its name, run ID and status; a field without a value is left out. */
type AgentDetails = Readonly<{
  reason?: string; waiting_for_user?: UserActionRequest;
  episodic_catalog?: string; semantic_memory_folder?: string; work_journal_folder?: string;
}>;

export class DelegatedAgentStatus {
  constructor(private readonly delegatedRuns: Pick<DelegatedRunResolver, "ownRun">, private readonly runs: RunActivityReaders,
    private readonly configs: Pick<StudioRunModelConfigService, "getAgentRunResumeConfig" | "getTeamRunResumeConfig">,
    private readonly agentMemory: Pick<AgentMemoryLocationService, "listTeamMemberLocations" | "memoryPathsOf">,
    private readonly requests: { openRequestOf(agentRunId: string): UserActionRequest | null }) {}

  async read(target: DelegatedTarget) {
    const name = await this.delegatedRuns.ownRun(target);
    const { execution } = target;
    const activity = runOwnActivity(this.runs, execution);
    const status = delegatedRunStatusOf(activity);
    if ("agentRunId" in execution) {
      const saved = activity ? null : await this.configs.getAgentRunResumeConfig(execution.agentRunId);
      const run = saved?.metadataConfig ?? this.runs.agentRuns.getAgentRun(execution.agentRunId)?.config;
      const [agent] = await this.withDetails([{ target_agent_run_id: execution.agentRunId, name: saved?.displayName ?? name, status }],
        new Map<string, AgentRunMemory>(run ? [[execution.agentRunId, run]] : []));
      return agent!;
    }
    const saved = activity ? null : await this.configs.getTeamRunResumeConfig(execution.teamRunId);
    const located = await this.agentMemory.listTeamMemberLocations(execution.teamRunId);
    const members = await this.withDetails(activity ? activity.members.map(member => ({
      name: getAgentTeamAddressBasename(member.memberAddress), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(member),
    })) : saved!.executionTree.rootTeam.members.map(member => ({
      name: getAgentTeamAddressBasename(member.address), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(null),
    })), new Map<string, AgentRunMemory>(located.map(({ agentRunId, memoryDir, configuredPlacement }) =>
      [agentRunId, { agentDefinitionId: configuredPlacement?.agentDefinitionId ?? null, memoryDir }])));
    return { target_team_run_id: execution.teamRunId, name: saved?.displayName ?? name, status, members };
  }

  /**
   * `reason`: the message of the open failure of an agent that is stopped or in error (a running or idle agent has none to
   * read). The three paths: the memory places of the agent's run that are there (autobyteus-379).
   */
  private withDetails<Agent extends Readonly<{ target_agent_run_id: string; status: ReturnType<typeof delegatedRunStatusOf> }>>(
    agents: readonly Agent[], memoryOf: ReadonlyMap<string, AgentRunMemory>): Promise<(Agent & AgentDetails)[]> {
    return Promise.all(agents.map(async agent => {
      const { agentDefinitionId = null, memoryDir = null } = memoryOf.get(agent.target_agent_run_id) ?? {};
      const mayHaveFailed = agent.status === "error" || agent.status === "stopped";
      const failure = mayHaveFailed && memoryDir ? openTurnFailureOf(memoryDir) : null;
      const waiting = this.requests.openRequestOf(agent.target_agent_run_id);
      const paths = agentDefinitionId && memoryDir ? await this.agentMemory.memoryPathsOf({ agentDefinitionId, memoryDir }) : null;
      return { ...agent, ...(failure && { reason: failure.message }), ...(waiting && { waiting_for_user: waiting }),
        ...(paths?.episodicCatalog && { episodic_catalog: paths.episodicCatalog }),
        ...(paths?.semanticMemoryFolder && { semantic_memory_folder: paths.semanticMemoryFolder }),
        ...(paths?.workJournalFolder && { work_journal_folder: paths.workJournalFolder }) };
    }));
  }
}
