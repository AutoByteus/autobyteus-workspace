import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import { delegatedRunStatusOf } from "../../running/running-agent-entry.js";
import { openTurnFailureOf } from "../../../agent-execution/turn-failures/turn-failure-records.js";
import type { AgentMemoryLocationService } from "../../../agent-memory/services/agent-memory-location-service.js";
import type { StudioRunModelConfigService } from "../../../run-history/services/studio-run-model-config-service.js";
import type { DelegatedRunResolver, DelegatedTarget } from "./delegated-run-resolver.js";
import { runOwnActivity, type RunActivityReaders } from "./task-run-control.js";

type Liveness = ReturnType<typeof delegatedRunStatusOf>;

/** An open failure reads `error` until the agent works again; `stopped` beside it says that a message would start it. */
const errorOf = (liveness: Liveness) => ({ status: "error" as const, ...(liveness === "stopped" ? { stopped: true as const } : {}) });

export class DelegatedAgentStatus {
  constructor(private readonly delegatedRuns: Pick<DelegatedRunResolver, "ownRun">, private readonly runs: RunActivityReaders,
    private readonly configs: Pick<StudioRunModelConfigService, "getAgentRunResumeConfig" | "getTeamRunResumeConfig">,
    private readonly agentFolders: Pick<AgentMemoryLocationService, "listRootAgentMemoryDirs">) {}

  async read(target: DelegatedTarget) {
    const name = await this.delegatedRuns.ownRun(target);
    const { execution } = target;
    const activity = runOwnActivity(this.runs, execution);
    const liveness = delegatedRunStatusOf(activity);
    if ("agentRunId" in execution) {
      const saved = activity ? null : await this.configs.getAgentRunResumeConfig(execution.agentRunId);
      const [agent] = await this.withOpenFailures({ kind: "agent", runId: execution.agentRunId },
        [{ target_agent_run_id: execution.agentRunId, name: saved?.displayName ?? name, status: liveness }]);
      return agent!;
    }
    const saved = activity ? null : await this.configs.getTeamRunResumeConfig(execution.teamRunId);
    const members = await this.withOpenFailures({ kind: "agent_team", runId: execution.teamRunId }, activity ? activity.members.map(member => ({
      name: getAgentTeamAddressBasename(member.memberAddress), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(member),
    })) : saved!.executionTree.rootTeam.members.map(member => ({
      name: getAgentTeamAddressBasename(member.address), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(null),
    })));
    const failed = liveness !== "running" && members.some(member => member.status === "error");
    return { target_team_run_id: execution.teamRunId, name: saved?.displayName ?? name, ...(failed ? errorOf(liveness) : { status: liveness }), members };
  }

  /** Adds the open failure of each agent that is in error or not live. A running or idle agent has none to read. */
  private async withOpenFailures<Agent extends Readonly<{ target_agent_run_id: string; status: Liveness }>>(
    run: Readonly<{ kind: "agent" | "agent_team"; runId: string }>, agents: readonly Agent[]) {
    const mayHaveFailed = ({ status }: Agent) => status === "error" || status === "stopped";
    const folders = agents.some(mayHaveFailed) ? await this.agentFolders.listRootAgentMemoryDirs(run) : null;
    return agents.map(agent => {
      const folder = mayHaveFailed(agent) ? folders?.get(agent.target_agent_run_id) : undefined;
      const failure = folder ? openTurnFailureOf(folder) : null;
      return failure ? { ...agent, ...errorOf(agent.status), failure: {
        ...(failure.errorKind ? { error_kind: failure.errorKind } : {}),
        message: failure.message, failed_at: new Date(failure.ts * 1000).toISOString(),
      } } : agent;
    });
  }
}
