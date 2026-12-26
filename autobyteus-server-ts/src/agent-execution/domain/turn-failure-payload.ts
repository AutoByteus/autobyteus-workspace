import { AgentRunEventType, type AgentRunEvent } from "./agent-run-event.js";
import { readKeyProblem, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { USAGE_LIMIT_ERROR_KIND } from "./agent-run-error-kind.js";

/** As many turns as the usage-limit detector remembers per run (`HANDLED_TURNS_PER_RUN`): `TURN_FAILED` can repeat for them. */
export const REMEMBERED_TURNS = 32;

/**
 * A failed turn (autobyteus-83): the turn, the error that failed it as the wire carries it today (redacted where the
 * backends redact, QR-001), whether it is a usage limit, and the launch it failed on (the card's runtime name and
 * reset lookup, and the `from` of a switch). The payload of the run event `TURN_FAILED`.
 */
export type TurnFailedPayload = Readonly<{
  turn_id: string;
  code: string;
  message: string;
  error_kind: typeof USAGE_LIMIT_ERROR_KIND | null;
  runtime_kind: string;
  llm_model_identifier: string;
  account_identity_id?: string;
  /** Only when the run had no usable key for this turn. */
  key_problem?: KeyProblem;
}>;

export const turnFailedEvent = (runId: string, payload: TurnFailedPayload): AgentRunEvent => ({
  eventType: AgentRunEventType.TURN_FAILED,
  runId,
  payload: { ...payload },
  statusHint: null,
});

const nonBlank = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

/** The payload of a `TURN_FAILED` event, or null when the event is not one or its payload is not a failure. */
export const readTurnFailedPayload = (
  event: Pick<AgentRunEvent, "eventType" | "payload">,
): TurnFailedPayload | null => {
  if (event.eventType !== AgentRunEventType.TURN_FAILED) return null;
  const { payload } = event;
  const turnId = nonBlank(payload.turn_id);
  const code = nonBlank(payload.code);
  const runtimeKind = nonBlank(payload.runtime_kind);
  const model = nonBlank(payload.llm_model_identifier);
  if (!turnId || !code || !runtimeKind || !model || typeof payload.message !== "string") return null;
  if (payload.error_kind !== null && payload.error_kind !== USAGE_LIMIT_ERROR_KIND) return null;
  const keyProblem = readKeyProblem(payload.key_problem);
  return {
    turn_id: turnId,
    code,
    message: payload.message,
    error_kind: payload.error_kind,
    runtime_kind: runtimeKind,
    llm_model_identifier: model,
    ...(typeof payload.account_identity_id === "string" && payload.account_identity_id.trim() ? { account_identity_id: payload.account_identity_id } : {}),
    ...(keyProblem ? { key_problem: keyProblem } : {}),
  };
};
