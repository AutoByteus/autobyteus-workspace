import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import type { AgentPresentationMessage } from "@autobyteus/agent-presentation-contracts";
import type { CollaborationAgentExecutionEvent } from "../domain/collaboration-agent-execution-event.js";
import {
  sameCollaborationMemberExecutionIdentity,
  type CollaborationMemberExecutionIdentity,
} from "../domain/root-execution-identity.js";
import type { AgentPresentationEvent } from "./agent-presentation-event.js";
import { projectAgentPresentationMessage } from "./agent-presentation-message-projector.js";
import {
  AgentRunPresentationAdapter,
  type ResolvePresentationIdentityByAgentRunId,
} from "./collaboration-agent-presentation-adapter.js";
import { buildMemberInputPresentationEvent } from "./member-input-presentation-event-builder.js";

export type CollaborationAgentPresentationAdaptationResult =
  | Readonly<{ kind: "publish"; event: AgentPresentationEvent; message: AgentPresentationMessage }>
  | Readonly<{ kind: "filtered_collaboration_duplicate" }>
  | Readonly<{ kind: "not_presented" }>
  | Readonly<{ kind: "rejected"; code: "AGENT_PRESENTATION_ADMISSION_FAILED"; message: string }>;

const publish = (event: AgentPresentationEvent): CollaborationAgentPresentationAdaptationResult => Object.freeze({
  kind: "publish",
  event,
  message: projectAgentPresentationMessage(event),
});

/** The only admission boundary from raw collaboration-Agent events to presentation. */
export class CollaborationAgentPresentationEventAdapter {
  private readonly agentRuns: AgentRunPresentationAdapter;

  constructor(private readonly resolveIdentity: ResolvePresentationIdentityByAgentRunId) {
    this.agentRuns = new AgentRunPresentationAdapter(resolveIdentity);
  }

  adapt(
    execution: CollaborationMemberExecutionIdentity,
    rawEvent: CollaborationAgentExecutionEvent,
  ): CollaborationAgentPresentationAdaptationResult {
    const current = this.resolveIdentity(execution.agentRunId);
    if (!current || !sameCollaborationMemberExecutionIdentity(current, execution)) {
      return Object.freeze({
        kind: "rejected",
        code: "AGENT_PRESENTATION_ADMISSION_FAILED",
        message: `AgentRun '${execution.agentRunId}' does not resolve to the supplied member identity.`,
      });
    }
    if (rawEvent.kind === "agent_run") {
      if (rawEvent.event.runId !== execution.agentRunId) return Object.freeze({
        kind: "rejected",
        code: "AGENT_PRESENTATION_ADMISSION_FAILED",
        message: "AgentRun event identity does not match the supplied member execution.",
      });
      const result = this.agentRuns.adapt(rawEvent.event);
      return result.kind === "publish" ? publish(result.event) : result;
    }
    if (rawEvent.kind === "member_input") {
      // autobyteus-677 S-4: an input presented as a notice is not a member's input row; the run publishes its notice
      // once the input is forwarded (`postAsNotice`), on this stream as on the run's own.
      if (readPresentAsNotice(rawEvent.message.metadata)) return Object.freeze({ kind: "not_presented" });
      return publish(buildMemberInputPresentationEvent({
        execution, message: rawEvent.message, receivedAt: rawEvent.receivedAt,
      }));
    }
    if (rawEvent.kind === "status_overlay") {
      if (!sameCollaborationMemberExecutionIdentity(rawEvent.snapshot.execution, execution)) return Object.freeze({
        kind: "rejected",
        code: "AGENT_PRESENTATION_ADMISSION_FAILED",
        message: "Status overlay identity does not match the supplied member execution.",
      });
      return publish(Object.freeze({
        eventType: "AGENT_STATUS",
        details: Object.freeze({
          status: rawEvent.snapshot.details.status,
          backgroundTasksRunning: rawEvent.snapshot.details.backgroundTasksRunning,
          lastTurnFailed: rawEvent.snapshot.details.lastTurnFailed,
          trigger: rawEvent.snapshot.details.trigger,
          toolName: null,
          errorMessage: rawEvent.snapshot.details.errorMessage,
          errorDetails: null, recoverableBlock: rawEvent.snapshot.details.recoverableBlock,
        }),
        statusHint: rawEvent.snapshot.statusHint,
        occurredAt: Date.now(),
      }));
    }
    if (rawEvent.kind === "readiness_failure") {
      return publish(Object.freeze({
        eventType: "ERROR",
        details: Object.freeze({
          code: rawEvent.code,
          message: rawEvent.message,
          ...(rawEvent.keyProblem ? { keyProblem: rawEvent.keyProblem } : {}),
          errorScope: "runtime",
          errorEffect: "terminal",
          turnId: null,
        }),
        statusHint: "ERROR",
        occurredAt: Date.now(),
      }));
    }
    const unhandled: never = rawEvent;
    throw new Error(`Unhandled collaboration agent event kind '${(unhandled as { kind: string }).kind}'.`);
  }
}
