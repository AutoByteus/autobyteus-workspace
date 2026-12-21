import { AgentRunEventType, type AgentRunEvent } from "../../../domain/agent-run-event.js";
import { USAGE_LIMIT_ERROR_KIND } from "../../../domain/agent-run-error-kind.js";
import { resolveAgentRunErrorEvidence } from "../../../domain/agent-run-error-evidence.js";
import { resolveAgentRunEventTurnId } from "../../../domain/agent-run-event-turn-id.js";
import { redactProviderSecrets } from "autobyteus-ts/llm/errors/provider-error.js";
import { keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { TurnFailedPayload } from "../../../domain/turn-failure-payload.js";

/** As many turns as the usage-limit detector remembers per run (`HANDLED_TURNS_PER_RUN`). */
const REMEMBERED_TURNS = 32;
/** The code of a failure the native runtime reports only by its answer, with no error event before it. */
const ANSWER_ERROR_CODE = "ASSISTANT_ERROR";
const UNKNOWN_ERROR_CODE = "UNKNOWN_ERROR";

type Diagnostic = Readonly<{ code: string; message: string }>;
type FailureError = Readonly<{ code: string; message: string; errorKind: typeof USAGE_LIMIT_ERROR_KIND | null }>;

/** What an event makes: the failure, and whether it classifies a failure already made (it then opens nothing new). */
export type ObservedFailure = Readonly<{ failure: TurnFailedPayload; classification: boolean }>;

export type FailureObservation = Readonly<{
  event: AgentRunEvent;
  /** The turn a failure with no turn id belongs to: the active identified turn, else the one a runtime error just retired. */
  activeTurnId: string | null;
  /** Whether the stream said the turn completed or was interrupted: an error after that is not its failure. */
  turnEnded(turnId: string): boolean;
  /** The launch the run's turns run on now. */
  launch: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>;
  /** Why the run has no usable key now, or `null`. */
  keyProblem: KeyProblem | null;
}>;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const kindOf = (payload: Record<string, unknown>): typeof USAGE_LIMIT_ERROR_KIND | null =>
  payload.error_kind === USAGE_LIMIT_ERROR_KIND ? USAGE_LIMIT_ERROR_KIND : null;

const remember = <T>(map: Map<string, T>, turnId: string, value: T): void => {
  map.set(turnId, value);
  if (map.size > REMEMBERED_TURNS) map.delete(map.keys().next().value as string);
};

/**
 * The rule "a turn ended with an error and without an answer" (autobyteus-83 REQ-001, DS-002): the turn lifecycle's own
 * decision, made once per turn from the events it already observes, so every runtime's failure shape ends in one
 * `TURN_FAILED`:
 * - a turn-terminal `ERROR` (Codex sends three for one failure: the first makes the failure, the rest add nothing);
 * - a runtime-global `ERROR` while a turn is active (the active turn failed);
 * - the native runtime's error answer (`ASSISTANT_COMPLETE` with `is_error`), which belongs to the active identified turn
 *   and takes the message of that turn's last diagnostic `ERROR`, else the answer's own content;
 * - a later classification (`ERROR_CLASSIFIED`, or a terminal `ERROR` that carries it) of a failed turn whose kind is
 *   still unknown: the same failure again with `usage_limit`.
 * It decides nothing about status (`AgentTurnLifecycleState`) and stores nothing (the run's memory recorder writes a
 * failed turn's `turn_failure` record).
 */
export class AgentTurnFailures {
  private readonly diagnostics = new Map<string, Diagnostic>();
  private readonly failed = new Map<string, TurnFailedPayload>();

  /** The failures this event makes: none, one, or one classified failure again. */
  observe(input: FailureObservation): ObservedFailure[] {
    const { event } = input;
    switch (event.eventType) {
      case AgentRunEventType.ERROR:
        return this.observeError(input);
      case AgentRunEventType.ASSISTANT_COMPLETE:
        return event.payload.is_error === true ? this.observeErrorAnswer(input) : [];
      case AgentRunEventType.ERROR_CLASSIFIED:
        return this.classify(resolveAgentRunEventTurnId(event), kindOf(event.payload));
      default:
        return [];
    }
  }

  private observeError(input: FailureObservation): ObservedFailure[] {
    const evidence = resolveAgentRunErrorEvidence(input.event);
    if (!evidence) return [];
    const { payload } = input.event;
    const error: FailureError = {
      code: text(payload.code).trim() || UNKNOWN_ERROR_CODE,
      message: text(payload.message),
      errorKind: kindOf(payload),
    };
    if (evidence.kind === "TURN_DIAGNOSTIC") {
      remember(this.diagnostics, evidence.turnId, { code: error.code, message: error.message });
      return [];
    }
    const turnId = evidence.kind === "TURN_TERMINAL" ? evidence.turnId : input.activeTurnId;
    return turnId ? this.fail(turnId, error, input) : [];
  }

  private observeErrorAnswer(input: FailureObservation): ObservedFailure[] {
    const turnId = input.activeTurnId;
    if (!turnId) return [];
    const diagnostic = this.diagnostics.get(turnId);
    return this.fail(
      turnId,
      diagnostic
        ? { ...diagnostic, errorKind: null }
        : { code: ANSWER_ERROR_CODE, message: text(input.event.payload.content), errorKind: null },
      input,
    );
  }

  private fail(turnId: string, error: FailureError, input: FailureObservation): ObservedFailure[] {
    if (this.failed.has(turnId)) return this.classify(turnId, error.errorKind);
    if (input.turnEnded(turnId)) return [];
    const { keyProblem } = input;
    const message = keyProblem ? keyProblemText(keyProblem) : error.message;
    if (keyProblem && error.message && error.message !== message) {
      console.warn("[AgentTurnFailures] Provider error:", turnId, redactProviderSecrets(error.message));
    }
    const failure: TurnFailedPayload = {
      turn_id: turnId,
      code: error.code,
      message,
      error_kind: error.errorKind,
      runtime_kind: input.launch.runtimeKind,
      llm_model_identifier: input.launch.llmModelIdentifier,
      ...(typeof input.event.payload.account_label === "string" ? { account_label: input.event.payload.account_label } : {}),
      ...(typeof input.event.payload.account_id === "string" ? { account_id: input.event.payload.account_id } : {}),
      ...(keyProblem ? { key_problem: keyProblem } : {}),
    };
    remember(this.failed, turnId, failure);
    return [{ failure, classification: false }];
  }

  private classify(turnId: string | null, kind: typeof USAGE_LIMIT_ERROR_KIND | null): ObservedFailure[] {
    if (!turnId || !kind) return [];
    const known = this.failed.get(turnId);
    if (!known || known.error_kind !== null) return [];
    const classified: TurnFailedPayload = { ...known, error_kind: kind };
    this.failed.set(turnId, classified);
    return [{ failure: classified, classification: true }];
  }
}
