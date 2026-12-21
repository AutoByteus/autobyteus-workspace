import type { DelegationIndex } from "../../delegation/delegation-index.js";
import { getAgentTeamAddressBasename } from "../../domain/agent-team-address.js";
import { sameRootExecutionIdentity, type CollaborationMemberExecutionIdentity, type RootExecutionIdentity } from "../domain/root-execution-identity.js";
import { TaskDelegationError } from "./task-delegation-command.js";
import { runIdentityOf } from "./task-execution-resource-port.js";
import type { TaskExecutionReference } from "./task-execution-reference.js";
import type { RunOwnDelegation, RunOwnDelegations } from "./run-own-delegation.js";

export type DelegatedTarget = Readonly<{
  sender: CollaborationMemberExecutionIdentity;
  senderRun: RootExecutionIdentity;
  execution: TaskExecutionReference;
}>;

/** The refusal for an ID that is not a run this sender's run delegated to (unknown, or another run's). */
const notADelegatedRunOfThisRun = (run: TaskExecutionReference): TaskDelegationError => new TaskDelegationError("TASK_DELEGATED_RUN_NOT_ASSIGNABLE",
  `${"agentRunId" in run ? run.agentRunId : run.teamRunId} is not one of your task agents. Use a run id that delegate_task returned to you, `
  + "or delegate to a new task agent with recipient_address.");

/** The last assignment within this tree, falling back to the run's own origin only after its Tasks are gone. */
export class DelegatedRunResolver {
  constructor(private readonly tree: Pick<DelegationIndex, "tasksOf" | "topOf" | "runOfAgent" | "agentsOf">,
    private readonly ownDelegations: Pick<RunOwnDelegations, "of">) {}

  async resolve({ sender, senderRun, execution }: DelegatedTarget) {
    const current = [...this.tree.tasksOf(execution)].sort((a, b) => a.linkedAt.localeCompare(b.linkedAt)).at(-1);
    const own = current ? null : await this.ownDelegationFor(execution, sender.agentRunId);
    if (current && !sameRootExecutionIdentity(this.tree.topOf(runIdentityOf(execution)), this.tree.topOf(senderRun))) {
      throw notADelegatedRunOfThisRun(execution);
    }
    return { current, own, last: current ?? own! };
  }

  /** A tool can only inspect or change a run this exact agent delegated locally, not its teammates' runs. */
  async ownRun(target: DelegatedTarget): Promise<string> {
    const { execution, sender, senderRun } = target;
    if ("agentRunId" in execution && execution.agentRunId === sender.agentRunId) throw new Error("You cannot target yourself.");
    if (sameRootExecutionIdentity(runIdentityOf(execution), senderRun)) throw new Error("You cannot target your own team.");
    if ("agentRunId" in execution) {
      const team = await this.tree.runOfAgent(execution.agentRunId);
      if (team?.rootSubjectKind === "agent_team") {
        if (sameRootExecutionIdentity(team, senderRun)) throw new Error("You cannot target a teammate.");
        // Check ownership before disclosing the team id or member name.
        await this.ownRun({ ...target, execution: { teamRunId: team.rootRunId } });
        const member = (await this.tree.agentsOf(team)).find(a => a.agentRunId === execution.agentRunId);
        if (!member?.address) throw notADelegatedRunOfThisRun(execution);
        throw new Error(`${execution.agentRunId} is a team member. Use target_team_run_id "${team.rootRunId}" with members [{name: "${getAgentTeamAddressBasename(member.address)}", ...}].`);
      }
    }
    const { current, last } = await this.resolve(target);
    if (last.delegatedFrom.delegatorAgentRunId !== sender.agentRunId ||
        !sameRootExecutionIdentity(last.delegatedFrom.delegatingRun, senderRun)) {
      throw new Error("Only the agent that last delegated this run can access it.");
    }
    if (current?.nodeId) throw new Error("This run is on another node. Only local delegated runs are supported.");
    return getAgentTeamAddressBasename(last.recipientAddress) ?? last.recipientAddress;
  }

  /**
   * An ID of the other kind names the field to use, and a team run's coordinator names the team's run ID (base's
   * refusals, REQ-009); `null` otherwise, a team's member included, which gets base's "not one of your task agents" (SR-071).
   */
  private async wrongRunId(execution: TaskExecutionReference): Promise<TaskDelegationError | null> {
    const tree = this.tree;
    const refuse = (text: string) => new TaskDelegationError("TASK_DELEGATED_RUN_NOT_ASSIGNABLE", text);
    if ("teamRunId" in execution) {
      const id = execution.teamRunId;
      return tree.tasksOf({ agentRunId: id }).length ? refuse(`${id} is a task agent's run id; use target_agent_run_id "${id}".`) : null;
    }
    const id = execution.agentRunId;
    if (tree.tasksOf({ teamRunId: id }).length) return refuse(`${id} is a task agent team's run id; use target_team_run_id "${id}".`);
    const run = await tree.runOfAgent(id);
    if (run?.rootSubjectKind !== "agent_team") return null;
    const entries = tree.tasksOf({ teamRunId: run.rootRunId });
    if (!entries.length) return null;
    return entries.some((entry) => entry.entryAgentRunId === id)
      ? refuse(`${id} is the coordinator of task agent team ${run.rootRunId}; use target_team_run_id "${run.rootRunId}".`)
      : null;
  }

  /**
   * A run no Task names, given a new Task by run ID (SR-072 F-24): the delegation its own file records, when the sender
   * is that delegator; base's refusals otherwise (an ID of the other kind, or "not one of your task agents").
   */
  private async ownDelegationFor(execution: TaskExecutionReference, senderAgentRunId: string): Promise<RunOwnDelegation> {
    const wrong = await this.wrongRunId(execution);
    if (wrong) throw wrong;
    const own = await this.ownDelegations.of(execution);
    if (!own || own.delegatedFrom.delegatorAgentRunId !== senderAgentRunId) throw notADelegatedRunOfThisRun(execution);
    return own;
  }
}
