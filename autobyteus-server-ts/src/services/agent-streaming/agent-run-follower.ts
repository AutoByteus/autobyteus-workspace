import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import { getActiveCollaborationRootDirectory, type ActiveCollaborationRootDirectory } from "../../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { AgentRunEventType } from "../../agent-execution/domain/agent-run-event.js";
import { getAgentRunService } from "../../agent-execution/services/agent-run-service.js";
import { getAgentTeamRunManager } from "../../agent-team-execution/services/agent-team-run-manager.js";
import { getStandaloneAgentRunRootManager } from "../../standalone-agent-run-root/services/standalone-agent-run-root-manager.js";
import { getAgentRunEventMessageMapper } from "./agent-run-event-message-mapper.js";
import type { AgentStreamMemberHost } from "./agent-stream-members.js";
import { ServerMessageType, type ServerMessage } from "./models.js";
import { createAgentRootExecutionIdentity, createTeamRootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { StandaloneAgentRunRoot } from "../../standalone-agent-run-root/domain/standalone-agent-run-root.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../../agent-team-execution/domain/team-run-event.js";
import type { AgentStreamSequence, AgentStreamSequences } from "./agent-stream-sequence.js";

/**
 * Where an agent run's readiness is followed: its root's registration; a standalone root's agent-ready hook; a Team
 * root's events for one of its members, and the node's active runs, where a member's run is published.
 */
export type AgentRunFollowSources = Readonly<{
  registrations: Pick<ActiveCollaborationRootDirectory, "onRegistrationChanged">;
  roots: Readonly<{ getActive(agentRunId: string): Pick<StandaloneAgentRunRoot, "activeAgentRun" | "onAgentReady"> | null }>;
  teams: Readonly<{ getActive(teamRunId: string): Readonly<{ subscribeToEvents(listener: (event: TeamRunEvent) => void): () => void }> | null }>;
  runs: Readonly<{ getActive(agentRunId: string): AgentRun | null }>;
}>;

/** A member's failed start, as its Team root published it: the member's conversation error card (DEC-018). */
export type MemberStartFailure = Readonly<{ code: string; message: string; occurredAt: number }>;

/**
 * Follows one agent run by its run ID for an open stream session (autobyteus-461 SR-064): the rule the team and org view
 * sessions follow (SR-046). Whoever makes the run ready (a delegator's Task message, a peer, a restart resume, another
 * session), `ready` gets its `AgentRun` from the root's agent-ready hook, which runs in the root's gate before anything
 * is posted to it; an idle shutdown and a later restore give the new `AgentRun`. `ended` is told when the run's root
 * ends. An application's run has no standalone root: its read-only session follows `followApplicationRun`. Returns the
 * unsubscribe.
 */
export const followAgentRun = (
  sources: AgentRunFollowSources,
  agentRunId: string,
  listener: Readonly<{ ready(run: AgentRun): void; ended(): void }>,
): (() => void) => {
  let offAgentReady: (() => void) | null = null;
  const attach = (): void => {
    offAgentReady?.();
    offAgentReady = null;
    const root = sources.roots.getActive(agentRunId);
    if (!root) return;
    offAgentReady = root.onAgentReady((run) => listener.ready(run));
    const live = root.activeAgentRun();
    if (live) listener.ready(live);
  };
  const offRegistration = sources.registrations.onRegistrationChanged(createAgentRootExecutionIdentity(agentRunId), (registered) => {
    if (registered) { attach(); return; }
    offAgentReady?.();
    offAgentReady = null;
    listener.ended();
  });
  attach();
  return () => {
    offRegistration();
    offAgentReady?.();
    offAgentReady = null;
  };
};

/**
 * Follows a Team member's run for its own stream session (autobyteus-688 C-6, UC-3; F-API-3): through its Team root,
 * since a member has no standalone root. While the Team runs, each of the root's events for the member looks for the
 * member's published `AgentRun` and `ready` binds it (once per run); an idle shutdown and a restore follow the root's
 * registration, and `ended` is told when it ends. While no run of the member is published, its failed start's error
 * card (the root's member `ERROR`: `readiness_failure`) goes to `failedStart` (DEC-018): no run carries it. Returns the
 * unsubscribe.
 */
export const followTeamMember = (
  sources: AgentRunFollowSources,
  teamRunId: string,
  agentRunId: string,
  listener: Readonly<{ ready(run: AgentRun): void; ended(): void; failedStart(failure: MemberStartFailure): void }>,
): (() => void) => {
  let offRoot: (() => void) | null = null;
  let bound: AgentRun | null = null;
  /** Binds the member's published run, if any: answers whether one is published. */
  const bindPublished = (): boolean => {
    const run = sources.runs.getActive(agentRunId);
    if (run && run !== bound) { bound = run; listener.ready(run); }
    return run !== null;
  };
  const attach = (): void => {
    offRoot?.();
    offRoot = null;
    const root = sources.teams.getActive(teamRunId);
    if (!root) return;
    offRoot = root.subscribeToEvents((event) => {
      if (event.eventSourceType !== TeamRunEventSourceType.AGENT || event.execution.agentRunId !== agentRunId) return;
      if (bindPublished() || event.payload.eventType !== "ERROR") return;
      const details = event.payload.details as Readonly<{ code?: unknown; message?: unknown }>;
      listener.failedStart(Object.freeze({ code: String(details.code ?? "COLLABORATION_AGENT_ACTIVATION_FAILED"),
        message: String(details.message ?? ""), occurredAt: event.payload.occurredAt }));
    });
    bindPublished();
  };
  const offRegistration = sources.registrations.onRegistrationChanged(createTeamRootExecutionIdentity(teamRunId), (registered) => {
    if (registered) { attach(); return; }
    offRoot?.();
    offRoot = null;
    bound = null;
    listener.ended();
  });
  attach();
  return () => {
    offRegistration();
    offRoot?.();
    offRoot = null;
  };
};

/**
 * Follows an application's run for its read-only session (autobyteus-80 UC-004, DS-001) by its own stream sequences: the
 * run has no root a session could follow. `ready` gets each new sequence as the run activates (a binding's restore, or
 * binding recovery after a restart, while the view is open); `ended` when it stops, after its last frame. Returns the
 * unsubscribe.
 */
export const followApplicationRun = (
  sequences: Pick<AgentStreamSequences, "follow">,
  agentRunId: string,
  listener: Readonly<{ ready(sequence: AgentStreamSequence): void; ended(): void }>,
): (() => void) => {
  let bound: AgentStreamSequence | null = null;
  return sequences.follow(agentRunId, (sequence) => {
    if (sequence === bound) return;
    const previous = bound;
    bound = sequence;
    if (sequence) listener.ready(sequence);
    else if (previous) listener.ended();
  });
};

/**
 * An application's agent run's statuses for the run status feed (autobyteus-80 UC-020): its live status each time it
 * activates, then each `AGENT_STATUS` of its frames; `null` once it stops. Returns the unsubscribe.
 */
export const followApplicationRunStatus = (
  sources: Readonly<{ sequences: Pick<AgentStreamSequences, "follow">; liveStatus(agentRunId: string): Readonly<Record<string, unknown>> | null }>,
  agentRunId: string,
  listener: (status: Readonly<Record<string, unknown>> | null) => void,
): (() => void) => {
  let offFrames: (() => void) | null = null;
  const unfollow = followApplicationRun(sources.sequences, agentRunId, {
    ready: (sequence) => {
      offFrames?.();
      listener(sources.liveStatus(agentRunId));
      offFrames = sequence.subscribe((frame) => {
        if (frame.message.type === ServerMessageType.AGENT_STATUS) listener(frame.message.payload as Readonly<Record<string, unknown>>);
      });
    },
    ended: () => { offFrames?.(); offFrames = null; listener(null); },
  });
  return () => { unfollow(); offFrames?.(); offFrames = null; };
};

/**
 * A stream session's follow of its run: a Team-hosted member through its Team root (F-API-3), where its failed start
 * reaches it too (DEC-018); any other run (a standalone or delegated run, an Org agent unit) through its own root.
 */
export const followSessionRun = (
  sources: AgentRunFollowSources,
  host: AgentStreamMemberHost | null,
  agentRunId: string,
  listener: Readonly<{ ready(run: AgentRun): void; ended(): void; failedStart(failure: MemberStartFailure): void }>,
): (() => void) => host?.kind === "team"
  ? followTeamMember(sources, host.teamRunId, agentRunId, listener)
  : followAgentRun(sources, agentRunId, listener);

/** A member's failed start as its own stream's frame: the run's `ERROR` card, runtime-wide and terminal, at the root's time. */
export const memberStartFailureMessage = (agentRunId: string, failure: MemberStartFailure): ServerMessage =>
  getAgentRunEventMessageMapper().map({ eventType: AgentRunEventType.ERROR, runId: agentRunId, statusHint: null, occurredAt: failure.occurredAt,
    payload: { code: failure.code, message: failure.message, error_scope: "runtime", error_effect: "terminal" } });

/** The node's follow sources: its root directory, its standalone roots, its active Team roots and its published runs. */
export const nodeAgentRunFollowSources = (): AgentRunFollowSources => Object.freeze({
  registrations: getActiveCollaborationRootDirectory(),
  roots: { getActive: (agentRunId: string) => getStandaloneAgentRunRootManager().getActive(agentRunId) },
  teams: { getActive: (teamRunId: string) => {
    const root = getAgentTeamRunManager().getManagedTeamRun(teamRunId);
    return root?.isActive() ? root : null;
  } },
  runs: { getActive: (agentRunId: string) => getAgentRunService().getAgentRun(agentRunId) },
});
