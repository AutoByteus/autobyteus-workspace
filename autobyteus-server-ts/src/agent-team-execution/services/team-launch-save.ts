import { isDeepStrictEqual } from "node:util";
import { memberSelectionOf } from "../../agent-collaboration/execution/domain/configured-agent-execution.js";
import type { PreparedLocalExecutionTermination } from "../../agent-collaboration/execution/domain/prepared-local-execution-termination.js";
import type { RunModelSelectionValidator } from "../../llm-management/services/run-model-selection-service.js";
import type { TeamMemberControl } from "../backends/team-run-backend.js";
import type { ConfiguredAgentExecutionNode, TeamRunExecutionTreeSnapshot } from "../domain/team-run-execution-tree.js";
import { teamModelConfigUpdateResult, type TeamModelConfigUpdateResult } from "./team-model-config-update-result.js";
import { delegatedRunStatusOf } from "../../agent-collaboration/running/running-agent-entry.js";
import type { TeamAgentStatusSnapshot } from "../domain/team-agent-status.js";
import { planTeamLaunchSave, type TeamLaunchSaveRequest } from "./team-launch-save-plan.js";
import type { TeamRunPersistenceCoordinator } from "./team-run-persistence-coordinator.js";
import { applyTeamRunSelectionPatches, type TeamRunSelectionTarget } from "./team-run-selection-mutator.js";

type ChangedMember = Readonly<{ node: ConfiguredAgentExecutionNode; control: TeamMemberControl }>;

const nameOf = (address: string): string => address.split("/").filter(Boolean).at(-1) ?? address;
export const runningMemberAddresses = (statuses: readonly TeamAgentStatusSnapshot[]) =>
  statuses.filter(({ details }) => delegatedRunStatusOf(details) === "running").map(({ execution }) => execution.memberAddress);

export const activeMembers = (tree: TeamRunExecutionTreeSnapshot, addresses: readonly string[], mayStop: TeamLaunchSaveRequest["mayStop"]) => {
  const subject = addresses.map(nameOf).join(", ");
  const reason = subject ? subject + (addresses.length === 1 ? " is" : " are") + " running." : "The team is receiving work. Try again.";
  return teamModelConfigUpdateResult(mayStop === "none" ? "RUN_ACTIVE" : "MEMBERS_RUNNING",
    reason + (subject && mayStop === "none" ? (addresses.length === 1 ? " Stop it" : " Stop them") + " to change settings." : "") + " Nothing was saved.", tree, true, false, [], addresses);
};

/** Holds every control's activation fence, in the given order, around `operation` (the A-49 shape). */
const withFences = <T>(controls: readonly TeamMemberControl[], operation: () => Promise<T>): Promise<T> =>
  controls.length === 0 ? operation() : controls[0]!.withActivationFence(() => withFences(controls.slice(1), operation));

/**
 * A live Team's member edits. The root gate drains operations but does not serialize them.
 * Hold activation fences in address order before the root lock and until every swap finishes.
 * A message waiting for a stopped member then activates it with the committed selection.
 */
export class TeamLaunchSave {
  constructor(private readonly dependencies: Readonly<{
    statuses(): readonly TeamAgentStatusSnapshot[];
    getTree(): TeamRunExecutionTreeSnapshot;
    validator: RunModelSelectionValidator;
    persistence: Pick<TeamRunPersistenceCoordinator, "commitExecutionTreeMutation">;
    assertAdmitting(): void;
    replaceTree(tree: TeamRunExecutionTreeSnapshot): void;
    enterLifecycleFailStop(): void;
    memberControl(agentRunId: string): Promise<TeamMemberControl | null>;
  }>) {}

  async run(request: TeamLaunchSaveRequest): Promise<TeamModelConfigUpdateResult> {
    const tree = this.dependencies.getTree();
    const plan = await planTeamLaunchSave({ tree, configuredPatches: request.selectionPatches, validator: this.dependencies.validator });
    if (plan.kind === "refused") return teamModelConfigUpdateResult(plan.outcome, plan.message, tree, true, false, plan.fieldErrors);
    const next = applyTeamRunSelectionPatches(tree, plan.targets, request.launchSource);
    const changed = tree.rootTeam.members.filter((node, i) => !isDeepStrictEqual(node, next.rootTeam.members[i]))
      .sort((a, b) => a.address.localeCompare(b.address));
    if (!changed.length) return teamModelConfigUpdateResult("UNCHANGED", "Team model settings are already up to date.", tree, true);
    const members: ChangedMember[] = [];
    for (const node of changed) {
      const control = await this.dependencies.memberControl(node.agentRunId);
      if (!control) return teamModelConfigUpdateResult("INTERNAL_ERROR", nameOf(node.address) + " is no longer available.", tree, true);
      members.push({ node, control });
    }
    const targets = plan.targets.filter(({ patch }) => changed.some(node => node.address === patch.scopeAddress));
    return withFences(members.map(({ control }) => control), async () => {
      this.dependencies.assertAdmitting();
      const interruptedAddresses: string[] = [];
      const result = await this.saveFenced(members, request, targets, interruptedAddresses);
      return { ...result, stopped: { team: false, interruptedAddresses } };
    });
  }

  private async saveFenced(members: ChangedMember[], request: TeamLaunchSaveRequest, targets: readonly TeamRunSelectionTarget[],
    interrupted: string[]): Promise<TeamModelConfigUpdateResult> {
    const tree = this.dependencies.getTree();
    // A concurrent Save may already have applied this exact edit while the fences were being acquired.
    if (members.some(({ node }) => !tree.rootTeam.members.includes(node))
        && isDeepStrictEqual(tree, applyTeamRunSelectionPatches(tree, targets, request.launchSource))) {
      return teamModelConfigUpdateResult("UNCHANGED", "Team model settings are already up to date.", tree, true);
    }
    const live = members.filter(({ control }) => !control.isStopped());
    if (live.length && request.mayStop === "none") return activeMembers(tree, live.map(m => m.node.address), "none");
    const prepared: PreparedLocalExecutionTermination[] = [];
    try {
      if (request.mayStop === "idle") {
        const busy: string[] = [];
        for (const { control, node } of live) {
          const quiet = await control.tryPrepareTerminationIfQuiescent();
          if (quiet) prepared.push(quiet);
          else busy.push(node.address);
        }
        if (busy.length) return activeMembers(tree, busy, "idle");
      }
      for (const { node, control } of live) {
        const running = request.mayStop === "all" && runningMemberAddresses(this.dependencies.statuses()).includes(node.address);
        // The user stop interrupts first. A subsequent release refusal or throw cannot undo it.
        if (running) interrupted.push(node.address);
        const stop = request.mayStop === "idle" ? await prepared.shift()!.commit().finish() : await control.releaseRuntimeForUserStop();
        if (!stop.accepted) throw new Error(nameOf(node.address) + ": " + (stop.message ?? stop.code ?? "stop refused"));
      }
    } catch (error) {
      return teamModelConfigUpdateResult("STOP_FAILED", "Could not stop a member: " + errorMessage(error) + ". Nothing was saved.", tree, true);
    } finally {
      // A refusal (or failure mid-batch) must not leave the remaining agents reserved for termination.
      for (const quiet of prepared) quiet.cancel();
    }
    const restarted = members.filter(({ control }) => !control.isStopped());
    if (restarted.length) return activeMembers(tree, restarted.map(m => m.node.address), request.mayStop);
    const committed = await this.commit(targets, request.launchSource, members);
    if (committed.kind !== "committed") return teamModelConfigUpdateResult(committed.outcome, committed.message, tree, true);
    try {
      for (const { node, control } of members) {
        const saved = committed.tree.rootTeam.members.find(member => member.agentRunId === node.agentRunId);
        if (!saved) throw new Error("Member missing from committed tree: " + node.address);
        control.replaceSelection(memberSelectionOf(saved));
      }
    } catch (error) {
      this.dependencies.enterLifecycleFailStop();
      return teamModelConfigUpdateResult("INTERNAL_ERROR", "Saved but not applied; team stopped: " + errorMessage(error), committed.tree, false);
    }
    return teamModelConfigUpdateResult("UPDATED", "Team model settings updated. Changed members use them from their next message.", committed.tree, true);
  }

  /** One write of the planned targets over the current tree, through the root's commit (as the member switch). */
  private async commit(targets: readonly TeamRunSelectionTarget[], source: TeamLaunchSaveRequest["launchSource"], members: ChangedMember[]): Promise<
    | Readonly<{ kind: "committed"; tree: TeamRunExecutionTreeSnapshot }>
    | Readonly<{ kind: "failed"; outcome: "PERSISTENCE_FAILED" | "PERSISTENCE_INDETERMINATE" | "INTERNAL_ERROR"; message: string }>> {
    let committedTree: TeamRunExecutionTreeSnapshot | null = null;
    let liveCommitStarted = false;
    try {
      const outcome = await this.dependencies.persistence.commitExecutionTreeMutation({
        prepareAgainstCurrent: () => {
          this.dependencies.assertAdmitting();
          const current = this.dependencies.getTree();
          for (const { node } of members) {
            const member = current.rootTeam.members.find(m => m.address === node.address);
            if (member?.agentRunId !== node.agentRunId || !isDeepStrictEqual(member.launchConfiguration, node.launchConfiguration)) {
              throw new Error(nameOf(node.address) + " changed. Refresh and retry");
            }
          }
          const nextTree = applyTeamRunSelectionPatches(current, targets, source);
          return { nextTree, requiresWrite: true, cancelBeforeDurability: () => undefined,
            commitAfterDurability: () => { liveCommitStarted = true; this.dependencies.replaceTree(nextTree); committedTree = nextTree; } };
        },
      });
      if (outcome.outcome === "committed" && committedTree) return { kind: "committed", tree: committedTree };
      return outcome.outcome === "finalization_indeterminate"
        ? { kind: "failed", outcome: "PERSISTENCE_INDETERMINATE", message: "Update outcome is being verified. Refresh the Team configuration before saving again." }
        : { kind: "failed", outcome: "PERSISTENCE_FAILED", message: "Team model settings were not saved." };
    } catch (error) {
      if (liveCommitStarted) this.dependencies.enterLifecycleFailStop();
      return { kind: "failed", outcome: "INTERNAL_ERROR", message: liveCommitStarted ? "Saved but the team could not apply the change." : `Team model settings were not saved (${errorMessage(error)}).` };
    }
  }
}

const errorMessage = (error: unknown): string => error instanceof Error ? error.message : String(error);
