import { getAgentTeamAddressBasename as basename } from "../../domain/agent-team-address.js";
import { delegatorSource } from "../../runtime-choice/chosen-launch-records.js";
import type { RuntimeChoice } from "../../runtime-choice/runtime-choice.js";
import type { RuntimeChoiceCheck } from "../../runtime-choice/runtime-choice-check.js";
import { choiceTargetOfTeamTree, matchRuntimeChoice } from "../../runtime-choice/runtime-choice-matching.js";
import type { AgentLaunchConfiguration } from "../../../agent-team-execution/domain/team-run-config.js";
import type { TeamRunSelectionPatch } from "../../../agent-team-execution/services/team-run-selection-mutator.js";
import type { StudioRunModelConfigService } from "../../../run-history/services/studio-run-model-config-service.js";
import type { DelegatedRunResolver, DelegatedTarget } from "./delegated-run-resolver.js";

type Configs = Pick<StudioRunModelConfigService, "getAgentRunResumeConfig" | "getTeamRunResumeConfig" |
  "updateAgentRunSelection" | "updateTeamRunSelections">;
const fields = ({ runtimeKind, llmModelIdentifier, llmConfig }: AgentLaunchConfiguration) => ({
  runtime: runtimeKind, model: llmModelIdentifier, ...(llmConfig && Object.keys(llmConfig).length ? { settings: llmConfig } : {}),
});
const selection = ({ runtimeKind, llmModelIdentifier, llmConfig }: AgentLaunchConfiguration) => ({ runtimeKind, llmModelIdentifier, llmConfig });

const busy = (running: string[]) => ({
  updated: false, running,
  message: running.length ? "Not changed: " + running.join(", ") + (running.length === 1 ? " is" : " are") +
    " running. Wait until idle, or call again with stop_if_running true to cut off current work. Nothing was stopped or saved."
    : "Work is arriving. Try again. Nothing was stopped or saved.",
});

/** Maps a checked delegation choice to the same Save as Settings. No activation or direct write. */
export class DelegatedRuntimeModel {
  constructor(private readonly delegatedRuns: Pick<DelegatedRunResolver, "ownRun">, private readonly configs: Configs,
    private readonly choices: Pick<RuntimeChoiceCheck, "check">) {}

  async read(target: DelegatedTarget) {
    const name = await this.delegatedRuns.ownRun(target);
    const { execution } = target;
    if ("agentRunId" in execution) {
      const saved = await this.configs.getAgentRunResumeConfig(execution.agentRunId);
      return { target_agent_run_id: execution.agentRunId, name: saved.displayName ?? name, ...fields(saved.metadataConfig) };
    }
    const saved = await this.configs.getTeamRunResumeConfig(execution.teamRunId);
    const { rootTeam } = saved.executionTree;
    return { target_team_run_id: execution.teamRunId, name: saved.displayName ?? name, ...fields(rootTeam.defaultLaunchConfiguration),
      members: rootTeam.members.map(member => ({ name: basename(member.address), target_agent_run_id: member.agentRunId, ...fields(member.launchConfiguration) })) };
  }

  async change(target: DelegatedTarget, input: Omit<RuntimeChoice, "chooser">, stopIfRunning: boolean) {
    const name = await this.delegatedRuns.ownRun(target);
    const { execution } = target;
    const chooser = basename(target.sender.memberAddress)!;
    const choice = { ...input, chooser };
    const mayStop = stopIfRunning ? "all" : "idle";
    const launchSource = delegatorSource(chooser);
    let interrupted: string[];
    let unchanged: boolean;
    if ("agentRunId" in execution) {
      const { metadataConfig } = await this.configs.getAgentRunResumeConfig(execution.agentRunId);
      const matches = matchRuntimeChoice({ key: metadataConfig, kind: "agent", name, members: [] }, choice);
      const { launches } = await this.choices.check({ chooser, requests: matches.map(match => ({ ...match, context: metadataConfig })) });
      const result = await this.configs.updateAgentRunSelection({ agentRunId: execution.agentRunId, mayStop, launchSource,
        ...selection(launches.get(metadataConfig)!.launch) });
      interrupted = result.interrupted ? [name] : [];
      if (result.outcome === "RUN_ACTIVE") return busy([name]);
      unchanged = result.outcome === "UNCHANGED";
      if (!result.success) return { updated: false, message: result.message, ...(interrupted.length ? { interrupted } : {}) };
    } else {
      const { executionTree } = await this.configs.getTeamRunResumeConfig(execution.teamRunId);
      const { rootTeam } = executionTree;
      const matches = matchRuntimeChoice(choiceTargetOfTeamTree(executionTree, name), choice);
      const contexts = new Map<object, AgentLaunchConfiguration>([[rootTeam, rootTeam.defaultLaunchConfiguration]]);
      for (const member of rootTeam.members) contexts.set(member, member.launchConfiguration);
      const { launches } = await this.choices.check({ chooser, requests: matches.map(match => ({ ...match, context: contexts.get(match.key)! })) });
      const selectionPatches: TeamRunSelectionPatch[] = [];
      const whole = launches.get(rootTeam);
      if (whole) selectionPatches.push({ scopeKind: "CONFIGURED_TEAM", scopeAddress: "/", ...selection(whole.launch) });
      for (const member of rootTeam.members) {
        const chosen = launches.get(member);
        if (chosen) selectionPatches.push({ scopeKind: "CONFIGURED_AGENT", scopeAddress: member.address, ...selection(chosen.launch) });
      }
      const result = await this.configs.updateTeamRunSelections({ teamRunId: execution.teamRunId, selectionPatches, mayStop, launchSource });
      interrupted = result.stopped.interruptedAddresses.map(address => basename(address)!);
      if (result.outcome === "MEMBERS_RUNNING") return busy(result.runningMemberAddresses.map(address => basename(address)!));
      unchanged = result.outcome === "UNCHANGED";
      if (!result.success) return { updated: false, message: (result.stopped.team ? "Team stopped. " : "") + result.message,
        ...(interrupted.length ? { interrupted } : {}) };
    }
    const changed = { updated: true, ...(unchanged ? { message: "Already set. Nothing changed." } : {}), ...(interrupted.length ? { interrupted } : {}) };
    try { return { ...changed, ...await this.read(target) }; }
    catch { return { ...changed, message: "Saved. The new settings could not be read back; call get_agent_runtime_model again." }; }
  }
}
