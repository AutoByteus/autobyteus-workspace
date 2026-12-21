import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import { delegatedRunStatusOf } from "../../running/running-agent-entry.js";
import type { StudioRunModelConfigService } from "../../../run-history/services/studio-run-model-config-service.js";
import type { DelegatedRunResolver, DelegatedTarget } from "./delegated-run-resolver.js";
import { runOwnActivity, type RunActivityReaders } from "./task-run-control.js";

export class DelegatedAgentStatus {
  constructor(private readonly delegatedRuns: Pick<DelegatedRunResolver, "ownRun">, private readonly runs: RunActivityReaders,
    private readonly configs: Pick<StudioRunModelConfigService, "getAgentRunResumeConfig" | "getTeamRunResumeConfig">) {}

  async read(target: DelegatedTarget) {
    const name = await this.delegatedRuns.ownRun(target);
    const { execution } = target;
    const activity = runOwnActivity(this.runs, execution);
    const status = delegatedRunStatusOf(activity);
    if ("agentRunId" in execution) {
      const saved = activity ? null : await this.configs.getAgentRunResumeConfig(execution.agentRunId);
      return { target_agent_run_id: execution.agentRunId, name: saved?.displayName ?? name, status };
    }
    const saved = activity ? null : await this.configs.getTeamRunResumeConfig(execution.teamRunId);
    const members = activity ? activity.members.map(member => ({
      name: getAgentTeamAddressBasename(member.memberAddress), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(member),
    })) : saved!.executionTree.rootTeam.members.map(member => ({
      name: getAgentTeamAddressBasename(member.address), target_agent_run_id: member.agentRunId, status: delegatedRunStatusOf(null),
    }));
    return { target_team_run_id: execution.teamRunId, name: saved?.displayName ?? name, status, members };
  }
}
