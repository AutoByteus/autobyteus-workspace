import type { UserActionRequest } from "@autobyteus/agent-presentation-contracts";
import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import { delegatedRunStatusOf } from "../../running/running-agent-entry.js";
import { openTurnFailureOf } from "../../../agent-execution/turn-failures/turn-failure-records.js";
import type { AgentMemoryLocationService } from "../../../agent-memory/services/agent-memory-location-service.js";
import type { StudioRunModelConfigService } from "../../../run-history/services/studio-run-model-config-service.js";
import type { DelegatedRunResolver, DelegatedTarget } from "./delegated-run-resolver.js";
import { runOwnActivity, type RunActivityReaders } from "./task-run-control.js";

export class DelegatedAgentStatus {
  constructor(private readonly delegatedRuns: Pick<DelegatedRunResolver, "ownRun">, private readonly runs: RunActivityReaders,
    private readonly configs: Pick<StudioRunModelConfigService, "getAgentRunResumeConfig" | "getTeamRunResumeConfig">,
    private readonly agentFolders: Pick<AgentMemoryLocationService, "listRootAgentMemoryDirs">,
    private readonly requests: { openRequestOf(agentRunId: string): UserActionRequest | null }) {}

  async read(target: DelegatedTarget) {
    const name = await this.delegatedRuns.ownRun(target);
    const { execution } = target;
    const activity = runOwnActivity(this.runs, execution);
    const status = delegatedRunStatusOf(activity);
    if ("agentRunId" in execution) {
      const saved = activity ? null : await this.configs.getAgentRunResumeConfig(execution.agentRunId);
      const [agent] = await this.withStatusDetails({ kind: "agent", runId: execution.agentRunId },
        [{ target_agent_run_id: execution.agentRunId, name: saved?.displayName ?? name, status }]);
      return agent!;
    }
    const saved = activity ? null : await this.configs.getTeamRunResumeConfig(execution.teamRunId);
    const members = await this.withStatusDetails({ kind: "agent_team", runId: execution.teamRunId }, activity ? activity.members.map(member => ({
      name: getAgentTeamAddressBasename(member.memberAddress), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(member),
    })) : saved!.executionTree.rootTeam.members.map(member => ({
      name: getAgentTeamAddressBasename(member.address), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(null),
    })));
    return { target_team_run_id: execution.teamRunId, name: saved?.displayName ?? name, status, members };
  }

  /** `reason`: the message of the open failure of an agent that is stopped or in error. A running or idle agent has none to read. */
  private async withStatusDetails<Agent extends Readonly<{ target_agent_run_id: string; status: ReturnType<typeof delegatedRunStatusOf> }>>(
    run: Readonly<{ kind: "agent" | "agent_team"; runId: string }>, agents: readonly Agent[]): Promise<(Agent & { reason?: string; waiting_for_user?: UserActionRequest })[]> {
    const mayHaveFailed = ({ status }: Agent) => status === "error" || status === "stopped";
    const folders = agents.some(mayHaveFailed) ? await this.agentFolders.listRootAgentMemoryDirs(run) : null;
    return agents.map(agent => {
      const folder = mayHaveFailed(agent) ? folders?.get(agent.target_agent_run_id) : undefined;
      const failure = folder ? openTurnFailureOf(folder) : null;
      const waiting = this.requests.openRequestOf(agent.target_agent_run_id);
      return { ...agent, ...(failure && { reason: failure.message }), ...(waiting && { waiting_for_user: waiting }) };
    });
  }
}
