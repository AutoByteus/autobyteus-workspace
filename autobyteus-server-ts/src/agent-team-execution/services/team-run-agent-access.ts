import type { AgentPresentationMessage } from "@autobyteus/agent-presentation-contracts";
import type { AgentOperationResult } from "../../agent-execution/domain/agent-operation-result.js";
import type { AgentPresentationEvent } from "../../agent-collaboration/execution/events/agent-presentation-event.js";
import { projectAgentPresentationMessage } from "../../agent-collaboration/execution/events/agent-presentation-message-projector.js";
import {
  notLiveRefusal,
  runAgentStatusFrame,
  remoteOwnerUserMessage,
  type RunAgentAccess,
  type RunAgentObservation,
  type RunAgentPresentationListener,
  type RunAgentStatusEntry,
  type RemoteOwner,
} from "../../agent-collaboration/execution/remote/run-agent-access.js";
import type { RemoteOwnerCommand } from "../../agent-collaboration/execution/remote/remote-run-channel.js";
import type { RootTeamRun } from "../domain/root-team-run.js";
import type { TeamAgentEvent } from "../domain/team-agent-event.js";
import { isTeamRunViewEvent, TeamRunEventSourceType, type TeamRunEvent } from "../domain/team-run-event.js";
import type { TeamRunLifecycleListener, TeamRunLifecycleUnsubscribe } from "../domain/team-run-lifecycle.js";
import { peerStartedTeamMembers } from "../domain/team-run-remote-links.js";
import { turnFailedOf } from "../../agent-execution/turn-failures/turn-failure-records.js";

type TeamRuns = Readonly<{
  getManagedTeamRun(teamRunId: string): RootTeamRun | null;
  resolveManagedTeamRun(teamRunId: string): Promise<RootTeamRun | null>;
  subscribeToLifecycle(teamRunId: string, listener: TeamRunLifecycleListener): TeamRunLifecycleUnsubscribe;
  terminateTeamRun(teamRunId: string): Promise<boolean>;
}>;

/** A Team member's presentation event, as every root kind presents it (the Team stream adds its root to usage summaries). */
const presentationEventOf = (event: TeamAgentEvent): AgentPresentationEvent => {
  if (event.eventType !== "TOKEN_USAGE_UPDATED" || !event.details.runSummaryAfterEvent) return event as AgentPresentationEvent;
  const { root_team_run_id: _root, ...summary } = event.details.runSummaryAfterEvent;
  return { ...event, details: { ...event.details, runSummaryAfterEvent: summary } } as AgentPresentationEvent;
};

/**
 * One root event as a member's presentation message, for the readers of a Team's members outside it (its run status, the
 * peer that started it, an Org holding it): a member's status and token usage, as its view shows them (autobyteus-688
 * C-6); `null` for any other event.
 */
export const teamMemberPresentationOf = (event: TeamRunEvent): Readonly<{ agentRunId: string; message: AgentPresentationMessage }> | null =>
  event.eventSourceType === TeamRunEventSourceType.AGENT && isTeamRunViewEvent(event)
    ? { agentRunId: event.execution.agentRunId, message: projectAgentPresentationMessage(presentationEventOf(event.payload)) }
    : null;

/**
 * autobyteus-278 (AR-401): a remote Team, as its node serves the peer's owner. Its own agents are the root's members:
 * their output is on the root publisher, filtered to the members (a run a member delegated to is a run of its own
 * and is not sent). A quiet idle shutdown unregisters the root and a restore creates a new one, so the observation follows
 * the root through the manager's lifecycle notifications (published at the directory's commit and unregister). A
 * quiet idle shutdown reports each member `offline`, as a read of the ended Team does: a member whose start failed has
 * no runtime to report it, and its follower would keep showing `error` (CR-461-061, DTL-005). A stop of any kind (the
 * lifecycle's `ending: "stopped"`) ends the observation.
 */
export class TeamRunAgentAccess implements RunAgentAccess {
  constructor(private readonly teamRuns: TeamRuns) {}

  async observeRunAgents(teamRunId: string, onPresentation: RunAgentPresentationListener, onEnded: () => void): Promise<RunAgentObservation> {
    let unsubscribe: (() => void) | null = null;
    let closed = false;
    let members: ReadonlySet<string> = new Set();
    // Each member's folder, taken while the root is here: its idle shutdown frame says whether its failure is open.
    let memberDirs: ReadonlyMap<string, string | null> = new Map();
    const attach = (root: RootTeamRun | null): void => {
      unsubscribe?.();
      unsubscribe = null;
      if (closed || !root) return;
      members = new Set(peerStartedTeamMembers(root.getExecutionTreeSnapshot()).map((member) => member.agentRunId));
      memberDirs = new Map([...members].map((agentRunId) => [agentRunId, root.memberMemoryDirOf(agentRunId)]));
      unsubscribe = root.subscribeToEvents((event) => {
        try {
          const frame = teamMemberPresentationOf(event);
          if (frame && members.has(frame.agentRunId)) onPresentation(frame.agentRunId, frame.message);
        } catch (error) {
          console.warn(`Team run '${teamRunId}': an event was not sent to the peer that started it: ${String(error)}`);
        }
      });
    };
    const close = (): void => {
      if (closed) return;
      closed = true;
      offLifecycle();
      unsubscribe?.();
      unsubscribe = null;
    };
    attach(this.teamRuns.getManagedTeamRun(teamRunId));
    // A restore after idle shutdown is a new root: follow it. A stop ends the observation (DS-006).
    const offLifecycle = this.teamRuns.subscribeToLifecycle(teamRunId, (snapshot) => {
      if (snapshot.ending === "stopped") { close(); onEnded(); return; }
      if (snapshot.ending === "idle_shutdown" && !closed) for (const agentRunId of members) onPresentation(agentRunId, runAgentStatusFrame("offline", 0, turnFailedOf("offline", memberDirs.get(agentRunId))));
      attach(snapshot.isActive ? this.teamRuns.getManagedTeamRun(teamRunId) : null);
    });
    return Object.freeze({ close });
  }

  async executeOwnerCommand(teamRunId: string, agentRunId: string, command: RemoteOwnerCommand, owner: RemoteOwner): Promise<AgentOperationResult> {
    if (command.kind === "terminate") {
      return await this.teamRuns.terminateTeamRun(teamRunId)
        ? { accepted: true }
        : { accepted: false, code: "TEAM_RUN_STOP_REJECTED", message: `Team run '${teamRunId}' did not stop.` };
    }
    if (command.kind === "interrupt") {
      const root = this.teamRuns.getManagedTeamRun(teamRunId);
      return root ? root.executeAgentCommand(agentRunId, { kind: "interrupt" }) : notLiveRefusal(agentRunId);
    }
    // A message restores a Team that went quiet and wakes the member, as any input does.
    const root = await this.teamRuns.resolveManagedTeamRun(teamRunId);
    if (!root) return { accepted: false, code: "RUN_NOT_FOUND", message: `Team run '${teamRunId}' was not found.` };
    return root.executeAgentCommand(agentRunId, { kind: "post_message", message: remoteOwnerUserMessage(command, owner) });
  }

  runAgentStatuses(teamRunId: string): readonly RunAgentStatusEntry[] {
    const root = this.teamRuns.getManagedTeamRun(teamRunId);
    if (!root?.isActive()) return [];
    const members = new Set(peerStartedTeamMembers(root.getExecutionTreeSnapshot()).map((member) => member.agentRunId));
    return root.getLeafAgentStatusSnapshots()
      .filter((snapshot) => members.has(snapshot.execution.agentRunId))
      .map((snapshot) => ({ agentRunId: snapshot.execution.agentRunId, status: snapshot.details.status,
        backgroundTasksRunning: snapshot.details.backgroundTasksRunning, lastTurnFailed: snapshot.details.lastTurnFailed }));
  }
}
