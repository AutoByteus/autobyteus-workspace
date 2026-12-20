import {
  AgentRunEventType,
  type AgentRunEvent,
} from "../../../domain/agent-run-event.js";
import { keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { resolveAgentRunErrorEvidence } from "../../../domain/agent-run-error-evidence.js";
import { turnFailedEvent } from "../../../domain/turn-failure-payload.js";
import { turnFailedOf } from "../../../turn-failures/turn-failure-records.js";
import {
  buildAgentStatusPayload,
  normalizeAgentApiStatus,
  type AgentApiStatus,
} from "../../../domain/agent-status-payload.js";
import type { AgentTurnLifecycleState } from "./agent-turn-lifecycle-state.js";
import type {
  AgentRunEventTransformer,
  AgentRunEventTransformerInput,
} from "../../agent-run-event-transformer.js";

const TERMINAL_EVENT_TYPES = new Set<AgentRunEventType>([
  AgentRunEventType.TURN_COMPLETED,
  AgentRunEventType.TURN_INTERRUPTED,
  AgentRunEventType.ERROR,
]);

export class LifecycleStatusEventTransformer implements AgentRunEventTransformer {
  /** `keyProblemOf`: why a run has no usable key now, or `null`; the failed turn carries it. */
  constructor(private readonly keyProblemOf: (runId: string) => KeyProblem | null) {}

  transform(input: AgentRunEventTransformerInput): AgentRunEvent[] {
    const state = input.lifecycleState;
    if (!state) {
      throw new Error("LifecycleStatusEventTransformer requires run-owned lifecycle state.");
    }
    if (input.runtimeLifecycleSnapshot) {
      state.reconcileRuntimeSnapshot(input.runtimeLifecycleSnapshot);
    }

    const output: AgentRunEvent[] = [];
    for (const event of input.events) {
      if (event.eventType === AgentRunEventType.AGENT_STATUS) {
        state.observeExplicitStatus(normalizeAgentApiStatus(event.payload.status));
        output.push(this.buildStatusEvent(input.runContext.runId, state, input.runContext.config.memoryDir));
        continue;
      }

      // A failure comes before the event that triggers it, so it is queued for storing before the event that ends the
      // turn reaches the stream sequence (autobyteus-83 DS-002/DS-003).
      const errorAnswer = event.eventType === AgentRunEventType.ASSISTANT_COMPLETE && event.payload.is_error === true;
      const keyProblem = event.eventType === AgentRunEventType.ERROR || errorAnswer
        ? this.keyProblemOf(input.runContext.runId) : null;
      // Observe the original text for the node log, never forward it as a key problem's message or details.
      const failures = this.failuresOf(input, state, event, keyProblem);
      const outgoing = keyProblem ? this.withKeyProblem(event, keyProblem) : event;

      if (TERMINAL_EVENT_TYPES.has(event.eventType)) {
        output.push(...failures, outgoing);
        if (event.eventType === AgentRunEventType.ERROR) {
          state.observeError(resolveAgentRunErrorEvidence(event));
        } else {
          state.observeEvent(event);
        }
        output.push(this.buildStatusEvent(input.runContext.runId, state, input.runContext.config.memoryDir));
        continue;
      }

      state.observeEvent(event);
      output.push(...failures, this.buildStatusEvent(input.runContext.runId, state, input.runContext.config.memoryDir), outgoing);
    }
    return output;
  }

  private withKeyProblem(event: AgentRunEvent, problem: KeyProblem): AgentRunEvent {
    const message = keyProblemText(problem);
    if (event.eventType === AgentRunEventType.ASSISTANT_COMPLETE) {
      // The native runtime also repeats the diagnostic as the content of its error answer.
      return { ...event, payload: { ...event.payload, content: message } };
    }
    const { details: _details, ...payload } = event.payload;
    return { ...event, payload: { ...payload, message, key_problem: problem } };
  }

  /** The `TURN_FAILED` events this event makes (`AgentTurnFailures`); a new failure opens in the lifecycle state. */
  private failuresOf(
    input: AgentRunEventTransformerInput,
    state: AgentTurnLifecycleState,
    event: AgentRunEvent,
    keyProblem: KeyProblem | null,
  ): AgentRunEvent[] {
    const { runtimeKind, llmModelIdentifier } = input.runContext.config;
    const observed = state.failures.observe({
      event,
      activeTurnId: state.failableTurnId,
      turnEnded: (turnId) => state.hasTurnCompleted(turnId),
      launch: { runtimeKind, llmModelIdentifier },
      keyProblem,
    });
    return observed.map(({ failure, classification }) => {
      if (!classification) state.declareTurnFailure(failure.turn_id);
      return turnFailedEvent(input.runContext.runId, failure);
    });
  }

  /** `memoryDir` is the run's: where a run that is not live reads whether its latest failure is open (`turnFailedOf`). */
  buildStatusEvent(
    runId: string,
    state: Pick<AgentTurnLifecycleState, "status" | "recoverableBlock" | "backgroundTasksRunning">,
    memoryDir: string | null,
  ): AgentRunEvent {
    const status = state.status;
    return {
      eventType: AgentRunEventType.AGENT_STATUS,
      runId,
      payload: buildAgentStatusPayload({
        status,
        backgroundTasksRunning: state.backgroundTasksRunning,
        lastTurnFailed: turnFailedOf(status, memoryDir),
        agentId: runId,
        recoverableBlock: state.recoverableBlock,
      }),
      statusHint:
        status === "running"
          ? "ACTIVE"
          : status === "error"
            ? "ERROR"
            : status === "idle" || status === "offline"
              ? "IDLE"
              : null,
    };
  }
}
