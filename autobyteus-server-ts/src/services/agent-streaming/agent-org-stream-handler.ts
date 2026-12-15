import { switchChoiceOf } from "./continue-turn-command.js";
import { executePeerCommand, PEER_MENTIONS_REFUSAL } from "../../agent-collaboration/execution/remote/peer-runs.js";
import { randomUUID } from "node:crypto";
import {
  CollaborationStreamClientMessageSchema,
  CollaborationStreamServerMessageSchema,
  type CollaborationStreamClientMessage,
  type CollaborationStreamServerMessage,
} from "@autobyteus/collaboration-stream-contracts";
import { AgentInputUserMessage, ContextFile, ContextFileType } from "autobyteus-ts";
import type { AgentOrgRunService } from "../../agent-org-execution/services/agent-org-run-service.js";
import type { WebSocketConnection } from "./agent-team-stream-handler.js";
import { composeCollaboratorMentionNote } from "@autobyteus/agent-presentation-contracts";
import { toCollaboratorMentions } from "../../agent-collaboration/collaborators/collaborator-admission.js";
import { createRootExecutionStreamEgress, type RootExecutionStreamEgress } from "./websocket-egress/root-execution-stream-egress.js";
import { OrgRunNotFoundError, OrgRunNotRestorableError, OrgViewSession, type OrgViewSources } from "./org-view-session.js";
import { userInterruptOutcome } from "./user-interrupt-outcome.js";
import type { AgentOperationResult } from "../../agent-execution/domain/agent-operation-result.js";
import type { AgentInputTarget, ContinueOutcome, FailedTurnContinuation } from "../../agent-collaboration/execution/services/failed-turn-continuation.js";
import type { OrgUnitRoot } from "../../agent-org-execution/container/live-agent-org-container.js";
import { continueTurnResultOf, NOT_ACCEPTED, NOT_CONTINUABLE } from "./continue-turn-result.js";

/** A command for one agent of the Org (every client command but Retry). */
type AgentCommand = CollaborationStreamClientMessage;

const error = (code: string, message: string): CollaborationStreamServerMessage =>
  CollaborationStreamServerMessageSchema.parse({ type: "ERROR", payload: { code, message } });
const commandAck = (
  message: AgentCommand,
  state: "accepted" | "rejected" | "failed",
  code: string | null,
  detail: string | null,
  collaboratorName?: string,
): CollaborationStreamServerMessage => CollaborationStreamServerMessageSchema.parse({
  type: "AGENT_COMMAND_ACK",
  payload: {
    root_subject_kind: "agent_org",
    root_run_id: message.payload.root_run_id,
    command_id: message.payload.command_id,
    command_type: message.type,
    target_agent_run_id: message.payload.target_agent_run_id,
    state,
    code,
    message: detail,
    ...(collaboratorName ? { collaborator_name: collaboratorName } : {}),
  },
});

type SendPayload = Extract<AgentCommand, { type: "SEND_MESSAGE" }>["payload"];

/** A user's message as a run's input: its content (with its mention note, when composed), files and identity. */
const userMessage = (payload: SendPayload, content: string): AgentInputUserMessage => {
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

type ContinueCommand = Extract<AgentCommand, { type: "CONTINUE_TURN" }>;

/** The answer to a `CONTINUE_TURN` as the Org stream sends it: the command's own correlation, the turn and the outcome. */
const continueResultMessage = (message: ContinueCommand, result: ContinueOutcome): CollaborationStreamServerMessage => {
  const { target_agent_run_id: target, turn_id: turnId } = message.payload;
  return CollaborationStreamServerMessageSchema.parse({
    type: "CONTINUE_TURN_RESULT",
    payload: { root_subject_kind: message.payload.root_subject_kind, root_run_id: message.payload.root_run_id, command_id: message.payload.command_id,
      target_agent_run_id: target, turn_id: turnId, outcome: result.outcome, reason: continueTurnResultOf(target, turnId, result).reason },
  });
};
const orgRunIdOf = (session: { view: OrgViewSession }): string => session.view.orgRunId;

/** An interrupt or a tool approval as an agent's command. */
const agentCommandOf = (message: Exclude<AgentCommand, { type: "SEND_MESSAGE" | "CONTINUE_TURN" }>) => message.type === "INTERRUPT_GENERATION"
  ? { kind: "interrupt" as const }
  : { kind: "approve_tool" as const, invocationId: message.payload.invocation_id, approved: message.type === "APPROVE_TOOL", reason: message.payload.reason };

/** A user's Stop finds nothing to stop when the agent's turn or run is gone (autobyteus-533 REQ-001); an approval's result is as it is. */
const commandOutcome = (message: Exclude<AgentCommand, { type: "SEND_MESSAGE" | "CONTINUE_TURN" }>, result: AgentOperationResult): AgentOperationResult =>
  message.type === "INTERRUPT_GENERATION" ? userInterruptOutcome(result) : result;

/**
 * Native AgentOrg stream `/ws/agent-org/:orgRunId` (autobyteus-461 DS-8, SR-046): one view session per connection
 * (`OrgViewSession`), active or stopped, which never restores the run to serve the view. Commands are for the Org's own
 * agents (a peer run's through the run, autobyteus-278); a delegated run is reached by its own stream (SR-061 rule 2). A
 * message to one of the Org's own agents restores a stopped Org through its service, on that
 * first input; an interrupt for an agent of a stopped Org finds nothing to stop, and a tool approval is refused.
 */
export class AgentOrgStreamHandler {
  private readonly sessions = new Map<string, { egress: RootExecutionStreamEgress; view: OrgViewSession }>();
  constructor(
    private readonly service: Pick<AgentOrgRunService, "getActive" | "restoreForInput" | "restoreRefusal" | "recordRunActivity">,
    private readonly sources: OrgViewSources,
    /** The user's Continue on an agent's failed turn (autobyteus-83): the continuation, and an agent bound to the root of the unit that holds it. */
    private readonly continuation: Pick<FailedTurnContinuation, "continueTurn">,
    private readonly unitInputTarget: (unit: OrgUnitRoot, agentRunId: string) => Promise<AgentInputTarget | null>,
  ) {}

  async connect(connection: WebSocketConnection, orgRunIdInput: string): Promise<string | null> {
    const orgRunId = orgRunIdInput.trim();
    // Every message to this socket leaves through its egress; an ERROR sent before a close flushes pending content first.
    const egress = createRootExecutionStreamEgress(connection, `AgentOrg run '${orgRunId}'`);
    const sessionId = randomUUID();
    const view = new OrgViewSession(orgRunId, (message) => egress.send(message),
      { ...this.sources, activeOrgRun: (id) => this.service.getActive(id), restoreRefusal: (id) => this.service.restoreRefusal(id) });
    try {
      // `CONNECTED` right before the first snapshot, after every read (CR-461-101): connect then resolves at once, so a
      // command the client sends on `CONNECTED` finds the session.
      await view.open(() => egress.send(CollaborationStreamServerMessageSchema.parse({
        type: "CONNECTED", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId, session_id: sessionId },
      })));
    } catch (cause) {
      view.close();
      const notFound = cause instanceof OrgRunNotFoundError;
      const notRestorable = cause instanceof OrgRunNotRestorableError;
      egress.send(error(notFound ? "AGENT_ORG_NOT_FOUND" : notRestorable ? cause.refusal.code : "AGENT_ORG_STREAM_UNAVAILABLE",
        cause instanceof Error ? cause.message : String(cause)));
      egress.dispose();
      connection.close(notFound || notRestorable ? 4004 : 1011);
      return null;
    }
    this.sessions.set(sessionId, { egress, view });
    return sessionId;
  }

  async handleMessage(sessionId: string, raw: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    // A message to an agent of a stopped Org restores it: the view's switch to live waits for the message.
    await (this.service.getActive(session.view.orgRunId) ? this.handle(session, raw) : session.view.whileRestoring(() => this.handle(session, raw)));
  }

  private async handle(session: { egress: RootExecutionStreamEgress; view: OrgViewSession }, raw: string): Promise<void> {
    const orgRunId = session.view.orgRunId;
    let parsed: CollaborationStreamClientMessage;
    try {
      parsed = CollaborationStreamClientMessageSchema.parse(JSON.parse(raw));
    } catch (cause) {
      session.egress.send(error(
        "AGENT_ORG_COMMAND_INVALID",
        cause instanceof Error ? cause.message : String(cause),
      ));
      return;
    }
    const message: AgentCommand = parsed;
    try {
      if (message.payload.root_subject_kind !== "agent_org" || message.payload.root_run_id !== orgRunId) {
        throw new Error("AgentOrg command root correlation mismatch.");
      }
      const target = message.payload.target_agent_run_id;
      if (message.type === "CONTINUE_TURN") {
        await this.handleContinueTurn(session, message);
        return;
      }
      // A peer row's command goes to its handle (SR-066): the Org stays as it is.
      const peer = this.sources.rows.peerRunOf(target);
      if (peer) {
        const result = message.type !== "SEND_MESSAGE" ? commandOutcome(message, await executePeerCommand(peer, target, agentCommandOf(message)))
          : message.payload.mentions?.length ? PEER_MENTIONS_REFUSAL
          : await executePeerCommand(peer, target, { kind: "post_message", message: userMessage(message.payload, message.payload.content) });
        session.egress.send(commandAck(message, result.accepted ? "accepted" : "rejected",
          result.accepted ? null : result.code ?? "AGENT_ORG_COMMAND_REJECTED", result.message ?? null));
        return;
      }
      let run = this.service.getActive(orgRunId);
      if (!run) {
        if (message.type === "INTERRUPT_GENERATION") {
          // Nothing to stop: the Org is stopped (autobyteus-533 REQ-001). It is not restored.
          session.egress.send(commandAck(message, "accepted", null, null));
          return;
        }
        if (message.type !== "SEND_MESSAGE") {
          session.egress.send(commandAck(message, "rejected", "AGENT_ORG_STOPPED", `AgentOrg run '${orgRunId}' is stopped. A message to one of its agents starts it.`));
          return;
        }
        // A message to one of the Org's own agents starts the stopped Org, on that first input (SR-046); base's restore
        // admission answers first, with its own reason (SR-078, CR-461-069).
        const restored = await this.service.restoreForInput(orgRunId);
        if ("accepted" in restored) {
          session.egress.send(commandAck(message, "rejected", restored.code, restored.message));
          return;
        }
        run = restored;
      }
      if (message.type !== "SEND_MESSAGE") {
        const result = commandOutcome(message, await run.executeAgentCommand(target, agentCommandOf(message)));
        session.egress.send(commandAck(message, result.accepted ? "accepted" : "rejected",
          result.accepted ? null : result.code ?? "AGENT_ORG_COMMAND_REJECTED", result.message ?? null));
        return;
      }
      let content = message.payload.content;
      if (message.payload.mentions?.length) {
        const admission = await run.resolveCollaboratorMentions({ focusedAgentRunId: target, mentions: toCollaboratorMentions(message.payload.mentions) });
        if (!admission.admitted) {
          // Nothing was posted; the client keeps the draft and shows the notice.
          session.egress.send(commandAck(
            message, "rejected", admission.code, admission.message,
            "collaboratorName" in admission ? admission.collaboratorName : undefined,
          ));
          return;
        }
        content = composeCollaboratorMentionNote(content, admission.collaborators);
      }
      const outcome = await run.executeAgentCommandWithExecutionKind(target, { kind: "post_message", message: userMessage(message.payload, content) });
      const result = outcome.result;
      if (result.accepted && outcome.executionKind !== null) {
        try {
          await this.service.recordRunActivity(run, { summary: message.payload.content });
        } catch (cause) {
          console.error(`Accepted AgentOrg input history summary commit failed for '${orgRunId}':`, cause);
        }
      }
      session.egress.send(commandAck(
        message,
        result.accepted ? "accepted" : "rejected",
        result.accepted ? null : result.code ?? "AGENT_ORG_COMMAND_REJECTED",
        result.message ?? null,
      ));
    } catch (cause) {
      // A click on Continue always gets its answer: nothing changed that the user can see, and trying again is right.
      if (message.type === "CONTINUE_TURN") {
        console.error(`CONTINUE_TURN for agent run '${message.payload.target_agent_run_id}' of Org '${orgRunIdOf(session)}' failed: ${String(cause)}`);
        session.egress.send(continueResultMessage(message, NOT_ACCEPTED));
        return;
      }
      session.egress.send(commandAck(
        message,
        "failed",
        "AGENT_ORG_COMMAND_FAILED",
        cause instanceof Error ? cause.message : String(cause),
      ));
    }
  }

  /**
   * The user's Continue on one of the Org's own agents' failed turn (autobyteus-83 SR-014): the admission and restore of a
   * message to it (a peer row's is refused, DEC-014; a restore the Org's admission refuses ends it; the Org, then the
   * agent's unit root, as a message restores them), then the continuation on the agent of the unit root that restore
   * returned, answered to the client that asked.
   */
  private async handleContinueTurn(
    session: { egress: RootExecutionStreamEgress; view: OrgViewSession },
    message: Extract<AgentCommand, { type: "CONTINUE_TURN" }>,
  ): Promise<void> {
    const orgRunId = session.view.orgRunId;
    const { target_agent_run_id: target, turn_id: turnId, switch_to: switchTo } = message.payload;
    const answer = (result: ContinueOutcome) => session.egress.send(continueResultMessage(message, result));
    if (this.sources.rows.peerRunOf(target)) return answer(NOT_CONTINUABLE);
    const run = this.service.getActive(orgRunId) ?? await this.service.restoreForInput(orgRunId);
    if ("accepted" in run) return answer(NOT_CONTINUABLE);
    // The unit's root, restored as a message to its agent restores it (DEC-006); the agent is acted on through it.
    const unit = await run.unitRootOf(target, { restore: true });
    const input = unit ? await this.unitInputTarget(unit, target) : null;
    if (!input) return answer(NOT_CONTINUABLE);
    answer(await this.continuation.continueTurn({
      target: input, root: { kind: "agent_org", runId: orgRunId }, turnId, switchTo: switchChoiceOf(switchTo),
    }));
  }

  disconnect(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    session.view.close();
    session.egress.dispose();
    this.sessions.delete(sessionId);
  }
}
