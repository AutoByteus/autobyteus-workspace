import { switchChoiceOf } from "./continue-turn-command.js";
import { executePeerCommand, PEER_MENTIONS_REFUSAL } from "../../agent-collaboration/execution/remote/peer-runs.js";
import { createTeamRootExecutionIdentity } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import type { TeamMemberExecutionCommand } from "../../agent-team-execution/domain/team-member-execution-command.js";
import type { AgentOperationResult } from "../../agent-execution/domain/agent-operation-result.js";
import { randomUUID } from "node:crypto";
import {
  parseTeamStreamClientMessage,
  parseTeamStreamServerMessage,
  serializeTeamStreamServerMessage,
  type TeamStreamClientMessage,
  type TeamStreamServerMessage,
} from "@autobyteus/team-stream-contracts";
import { AgentInputUserMessage, ContextFile, ContextFileType } from "autobyteus-ts";
import type { RootTeamRun } from "../../agent-team-execution/domain/root-team-run.js";
import type { TeamRunService } from "../../agent-team-execution/services/team-run-service.js";
import { AgentSession } from "./agent-session.js";
import { AgentSessionManager } from "./agent-session-manager.js";
import { parseCommandAgentRunId, TEAM_COMMAND_INVALID_TARGET_CODE, TEAM_COMMAND_INVALID_TARGET_MESSAGE } from "./team-agent-run-command-parser.js";
import { handleTeamInterruptGenerationCommand } from "./team-interrupt-generation-command-handler.js";
import { handleTeamToolApprovalCommand } from "./team-tool-approval-command-handler.js";
import { NOTHING_TO_INTERRUPT } from "./user-interrupt-outcome.js";
import { AgentStreamWebSocketEgress, type AgentStreamServerMessageSink } from "./websocket-egress/agent-stream-websocket-egress.js";
import { createRootViewStreamEgressControlComposition } from "./websocket-egress/agent-stream-egress-control-composition.js";
import { composeCollaboratorMentionNote } from "@autobyteus/agent-presentation-contracts";
import { toCollaboratorMentions } from "../../agent-collaboration/collaborators/collaborator-admission.js";
import { TeamRunNotFoundError, TeamRunNotRestorableError, TeamViewSession, type TeamViewSources } from "./team-view-session.js";
import { RUN_OWNED_BY_APPLICATION, type RunOwnerApplication } from "../../runtime-management/domain/application-owned-run.js";
import type { ApplicationRunVisibility } from "../../run-history/services/application-run-visibility.js";
import type { AgentInputTarget, ContinueOutcome, FailedTurnContinuation } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
import { continueTurnResultOf, NOT_ACCEPTED, NOT_CONTINUABLE } from "./continue-turn-result.js";

export type WebSocketConnection = { send(data: string): void; close(code?: number): void };
type TeamStreamSink = AgentStreamServerMessageSink<TeamStreamServerMessage>;
type TeamStreamEgress = AgentStreamWebSocketEgress<TeamStreamServerMessage>;
type MemberCommands = Pick<RootTeamRun, "executeAgentCommand">;

export class AgentTeamSession extends AgentSession { get teamRunId(): string { return this.runId; } }

const errorMessage = (
  code: string,
  message: string,
  agentRunId: string | null = null,
  details?: string,
  collaboratorName?: string,
): TeamStreamServerMessage =>
  parseTeamStreamServerMessage({ type: "ERROR", payload: {
    code, message, ...(details ? { details } : {}), change_sequence: null, agent_run_id: agentRunId,
    error_scope: null, error_effect: null, turn_id: null,
    ...(collaboratorName ? { collaborator_name: collaboratorName } : {}),
    // A stream's own error is a conversation row: it carries the node's time (autobyteus-628 D-3).
    occurred_at: new Date().toISOString(),
  } });

const TEAM_SEND_MESSAGE_REJECTED = "TEAM_SEND_MESSAGE_REJECTED";

/** A member's post: its result, and, when a mention was refused, the collaborator the notice names. */
type MemberPostResult = AgentOperationResult & Readonly<{ collaboratorName?: string }>;

/** A user's message as a run's input: its content (with its mention note, when composed), files and identity. */
const userMessage = (payload: Extract<TeamStreamClientMessage, { type: "SEND_MESSAGE" }>["payload"], content: string): AgentInputUserMessage => {
  const contextFiles = [
    ...payload.context_file_paths.map((filePath) => new ContextFile(filePath)),
    ...payload.image_urls.map((url) => new ContextFile(url, ContextFileType.IMAGE)),
  ];
  return AgentInputUserMessage.fromDict({
    content,
    context_files: contextFiles.length ? contextFiles.map((file) => file.toDict()) : null,
    metadata: { input_origin: "user_message", message_id: payload.message_id, dedupe_key: payload.dedupe_key },
  });
};
const TEAM_SEND_MESSAGE_FAILED = "TEAM_SEND_MESSAGE_FAILED";

/**
 * The team run stream `/ws/agent-team/:teamRunId` (autobyteus-461 DS-8, SR-046, SR-061): one view session per connection
 * (`TeamViewSession`), active or stopped, which never restores the run to serve the view. Commands are for the team's
 * own agents (a peer run's through the root, autobyteus-278); a delegated run is reached by its own stream (rule 2). A
 * message to one of the team's own members restores a stopped team through its service, on that first input; an
 * interrupt or tool approval for a member of a stopped team is refused. An installed application's team is shown live
 * and read-only: every command on its session is refused with `RUN_OWNED_BY_APPLICATION` (autobyteus-80 UC-021).
 */
export class AgentTeamStreamHandler {
  private readonly sessions = new Map<string, Readonly<{ view: TeamViewSession; egress: TeamStreamEgress; owner: RunOwnerApplication | null }>>();

  constructor(
    private readonly sessionManager: AgentSessionManager,
    private readonly teamRunService: Pick<TeamRunService, "getActiveTeamRun" | "restoreForInput" | "restoreRefusal" | "recordRunActivity">,
    private readonly sources: Omit<TeamViewSources, "activeTeamRun" | "restoreRefusal">,
    private readonly applicationRunOwners: Pick<ApplicationRunVisibility, "ownerOfRun">,
    /** The user's Continue on a member's failed turn (autobyteus-83): the continuation, and a member bound to the root its admission restored. */
    private readonly continuation: Pick<FailedTurnContinuation, "continueTurn">,
    private readonly teamInputTarget: (root: RootTeamRun, agentRunId: string) => Promise<AgentInputTarget | null>,
  ) {}

  async connect(connection: WebSocketConnection, teamRunIdInput: string): Promise<string | null> {
    const teamRunId = teamRunIdInput.trim();
    const sessionId = randomUUID();
    const owner = await this.applicationRunOwners.ownerOfRun(teamRunId);
    try {
      this.sessionManager.createSession(sessionId, teamRunId).connect();
    } catch (error) {
      connection.send(serializeTeamStreamServerMessage(errorMessage("SESSION_ERROR", String(error))));
      connection.close(1011);
      return null;
    }
    const egress = new AgentStreamWebSocketEgress<TeamStreamServerMessage>({
      sendRaw: (payload) => connection.send(payload),
      serialize: (message) => serializeTeamStreamServerMessage(parseTeamStreamServerMessage(message)),
      createControls: (options) => createRootViewStreamEgressControlComposition(options),
      onSendError: (error) => console.error(`Team WebSocket egress failed: session=${sessionId}, run=${teamRunId}: ${String(error)}`),
    });
    const view = new TeamViewSession(teamRunId, egress, { ...this.sources, activeTeamRun: (id) => this.teamRunService.getActiveTeamRun(id),
      restoreRefusal: (id) => this.teamRunService.restoreRefusal(id) });
    this.sessions.set(sessionId, { view, egress, owner });
    try {
      // `CONNECTED` right before the first snapshot, after every read (CR-461-101): connect then resolves at once, so a
      // command the client sends on `CONNECTED` finds the session.
      await view.open(() => egress.send(parseTeamStreamServerMessage({ type: "CONNECTED", payload: { session_id: sessionId, root_team_run_id: teamRunId } })));
    } catch (error) {
      egress.send(error instanceof TeamRunNotFoundError ? errorMessage("TEAM_NOT_FOUND", error.message)
        : error instanceof TeamRunNotRestorableError ? errorMessage(error.refusal.code, error.refusal.message)
        : errorMessage("TEAM_STREAM_UNAVAILABLE", String(error)));
      this.cleanupSession(sessionId);
      connection.close(error instanceof TeamRunNotFoundError || error instanceof TeamRunNotRestorableError ? 4004 : 1011);
      return null;
    }
    console.info(`Agent Team WebSocket connected: session=${sessionId}, run=${teamRunId}`);
    return sessionId;
  }

  async handleMessage(sessionId: string, raw: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    if (session.owner) {
      session.egress.send(errorMessage(RUN_OWNED_BY_APPLICATION, `This run belongs to ${session.owner.name}; it is read-only here.`));
      return;
    }
    {
      try {
        const message = AgentTeamStreamHandler.parseMessage(raw);
        // A command to one of the team's agents (a peer run's through the root); a delegated run is reached by its own
        // stream (SR-061 rule 2).
        const routed: MemberCommands = { executeAgentCommand: (agentRunId, command) => this.memberCommand(session.view, agentRunId, command) };
        if (message.type === "SEND_MESSAGE") {
          await this.handleSendMessage(session.view, message.payload, session.egress);
        } else if (message.type === "CONTINUE_TURN") {
          await this.handleContinueTurn(session.view, message.payload, session.egress);
        } else if (message.type === "INTERRUPT_GENERATION") {
          await handleTeamInterruptGenerationCommand({ payload: message.payload, sink: session.egress, activeRun: routed });
        } else {
          await handleTeamToolApprovalCommand({
            payload: message.payload, approved: message.type === "APPROVE_TOOL", sink: session.egress, activeRun: routed,
          });
        }
      } catch (error) {
        console.error(`Error handling team message for ${sessionId}: ${String(error)}`);
      }
    }
  }

  async disconnect(sessionId: string): Promise<void> {
    this.cleanupSession(sessionId);
  }

  static parseMessage(raw: string): TeamStreamClientMessage { return parseTeamStreamClientMessage(raw); }

  /**
   * The admission and restore of an input to one of the team's own members, once per input and the same for a message, its
   * mentions and the user's Continue (autobyteus-83 SR-014): a delegated run whose Task is closed takes no input (DS-15,
   * SR-070); a stopped run is asked base's restore admission first (SR-078, CR-461-069, its own reason codes), then whether
   * a delegated run can be restored (CR-461-070); then the live run, or the first input restores it, and the view is brought
   * live (its in-band snapshot sent and the live run followed) before anything is posted, so the post's echo reaches the view
   * as an ordinary live event (SR-048). A refusal is the result to answer with; otherwise the run's root.
   */
  private async admitForInput(view: TeamViewSession): Promise<RootTeamRun | AgentOperationResult> {
    const teamRunId = view.teamRunId;
    const identity = createTeamRootExecutionIdentity(teamRunId);
    const stopped = !this.teamRunService.getActiveTeamRun(teamRunId);
    const refusal = await this.sources.closedTasks.refusal(identity)
      ?? (stopped ? await this.teamRunService.restoreRefusal(teamRunId) ?? await this.sources.restorability.refusal(identity) : null);
    if (refusal) return refusal;
    const run = this.teamRunService.getActiveTeamRun(teamRunId) ?? await this.teamRunService.restoreForInput(teamRunId);
    if ("accepted" in run) return run;
    await view.showCurrentMode();
    return run;
  }

  /**
   * A command to one of the team's own members, on the live run. A message starts a stopped run (its first input): it is
   * admitted (`admitForInput`, by the caller when it already did, as a message with mentions does), then posted. An interrupt
   * or a tool approval reaches only a live run (a Stop of a stopped team finds nothing to stop, autobyteus-533 REQ-001).
   */
  private async memberCommand(view: TeamViewSession, agentRunId: string, command: TeamMemberExecutionCommand, admitted?: RootTeamRun): Promise<AgentOperationResult> {
    const teamRunId = view.teamRunId;
    // A peer row's command goes to its handle (SR-066), never through the team.
    const peer = this.sources.rows.peerRunOf(agentRunId);
    if (peer) return executePeerCommand(peer, agentRunId, command);
    if (command.kind === "post_message") {
      const run = admitted ?? await this.admitForInput(view);
      return "accepted" in run ? run : run.executeAgentCommand(agentRunId, command);
    }
    // DS-15 (SR-070): a delegated team run whose Task is closed takes no input; refused before it is shown.
    const refusal = command.kind === "interrupt" ? null : await this.sources.closedTasks.refusal(createTeamRootExecutionIdentity(teamRunId));
    if (refusal) return refusal;
    const live = this.teamRunService.getActiveTeamRun(teamRunId);
    if (!live) {
      return command.kind === "interrupt" ? NOTHING_TO_INTERRUPT
        : { accepted: false, code: "TEAM_RUN_STOPPED", message: `Team run '${teamRunId}' is stopped. A message to one of its members starts it.` };
    }
    return live.executeAgentCommand(agentRunId, command);
  }

  /**
   * A user's message to one of the team's own agents: the team's root resolves its mentions, restoring a stopped team
   * (the message is its first input), then posts.
   */
  private async handleSendMessage(
    view: TeamViewSession,
    payload: Extract<TeamStreamClientMessage, { type: "SEND_MESSAGE" }>["payload"],
    sink: TeamStreamSink,
  ): Promise<void> {
    const teamRunId = view.teamRunId;
    const agentRunId = parseCommandAgentRunId(payload);
    if (!agentRunId) return this.sendInvalidTarget(sink, TEAM_COMMAND_INVALID_TARGET_MESSAGE);
    const mentions = toCollaboratorMentions(payload.mentions);
    let result: MemberPostResult;
    try {
      result = await this.postToMember(view, agentRunId, payload, mentions);
    } catch (error) {
      sink.send(errorMessage(TEAM_SEND_MESSAGE_FAILED, error instanceof Error ? error.message : String(error), agentRunId));
      return;
    }
    if (!result.accepted) {
      // Nothing was posted; the client keeps the draft and shows the notice.
      if (result.collaboratorName) {
        sink.send(errorMessage(result.code ?? TEAM_SEND_MESSAGE_REJECTED, result.message ?? "", agentRunId, undefined, result.collaboratorName));
      } else if (result.code?.includes("TARGET") || result.code === "RUN_NOT_FOUND") {
        this.sendInvalidTarget(sink, result.message ?? TEAM_COMMAND_INVALID_TARGET_MESSAGE, agentRunId);
      } else {
        sink.send(errorMessage(
          TEAM_SEND_MESSAGE_REJECTED,
          result.message?.trim() || "The Team AgentRun did not accept the message.",
          agentRunId,
          result.code?.trim() || undefined,
        ));
      }
      return;
    }
    const root = this.teamRunService.getActiveTeamRun(teamRunId);
    if (root) await this.teamRunService.recordRunActivity(root, { summary: payload.content });
  }

  /**
   * The user's Continue on one of the team's own members' failed turn (autobyteus-83): the admission and restore of a message
   * to it (a peer row's is refused: Continue is not offered across nodes, DEC-014; a closed Task's run and a team that cannot
   * be restored take no input), then the continuation on the member of the root that restore returned, answered to the
   * client that asked.
   */
  private async handleContinueTurn(
    view: TeamViewSession,
    payload: Extract<TeamStreamClientMessage, { type: "CONTINUE_TURN" }>["payload"],
    sink: TeamStreamSink,
  ): Promise<void> {
    const { agent_run_id: agentRunId, turn_id: turnId } = payload;
    const answer = (result: ContinueOutcome) => sink.send(parseTeamStreamServerMessage({
      type: "CONTINUE_TURN_RESULT", payload: continueTurnResultOf(agentRunId, turnId, result) }));
    try {
      await this.continueMemberTurn(view, payload, answer);
    } catch (error) {
      // A click always gets its answer: the failure is logged, and the card says nothing changed and to try again.
      console.error(`CONTINUE_TURN for member '${agentRunId}' turn '${turnId}' of team '${view.teamRunId}' failed: ${String(error)}`);
      answer(NOT_ACCEPTED);
    }
  }

  private async continueMemberTurn(
    view: TeamViewSession,
    payload: Extract<TeamStreamClientMessage, { type: "CONTINUE_TURN" }>["payload"],
    answer: (result: ContinueOutcome) => void,
  ): Promise<void> {
    const { agent_run_id: agentRunId, turn_id: turnId } = payload;
    if (this.sources.rows.peerRunOf(agentRunId)) return answer(NOT_CONTINUABLE);
    const root = await this.admitForInput(view);
    if ("accepted" in root) return answer(NOT_CONTINUABLE);
    const target = await this.teamInputTarget(root, agentRunId);
    if (!target) return answer(NOT_CONTINUABLE);
    answer(await this.continuation.continueTurn({
      target, root: { kind: "agent_team", runId: view.teamRunId }, turnId, switchTo: switchChoiceOf(payload.switch_to),
    }));
  }

  /** A message to one of the team's own members: its mentions resolved by the team's root, then posted. */
  private async postToMember(
    view: TeamViewSession,
    agentRunId: string,
    payload: Extract<TeamStreamClientMessage, { type: "SEND_MESSAGE" }>["payload"],
    mentions: ReturnType<typeof toCollaboratorMentions>,
  ): Promise<MemberPostResult> {
    // A peer row's message goes to its handle (SR-066): the team stays as it is.
    const peer = this.sources.rows.peerRunOf(agentRunId);
    if (peer) return mentions.length ? PEER_MENTIONS_REFUSAL : executePeerCommand(peer, agentRunId, { kind: "post_message", message: userMessage(payload, payload.content) });
    // Admitted once (`admitForInput`): refused before its mentions restore the run, with base's text when a delegated run
    // cannot be restored (CR-461-070), sent as TEAM_SEND_MESSAGE_REJECTED; else the root, which resolves the mentions and posts.
    const root = await this.admitForInput(view);
    if ("accepted" in root) return root;
    let content = payload.content;
    if (mentions.length) {
      const admission = await root.resolveCollaboratorMentions({ focusedAgentRunId: agentRunId, mentions });
      if (!admission.admitted) {
        return { accepted: false, code: admission.code, message: admission.message,
          ...("collaboratorName" in admission && admission.collaboratorName ? { collaboratorName: admission.collaboratorName } : {}) };
      }
      content = composeCollaboratorMentionNote(payload.content, admission.collaborators);
    }
    return this.memberCommand(view, agentRunId, { kind: "post_message", message: userMessage(payload, content) }, root);
  }

  private sendInvalidTarget(sink: TeamStreamSink, message: string, agentRunId: string | null = null): void {
    sink.send(errorMessage(TEAM_COMMAND_INVALID_TARGET_CODE, message, agentRunId));
  }

  private cleanupSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    this.sessions.delete(sessionId);
    session?.view.close();
    session?.egress.dispose();
    this.sessionManager.closeSession(sessionId);
  }
}

/** A team stream handler on the process's team runs (the websocket route's default; tests pass their own). */
