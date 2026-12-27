import { RunMemoryFileStore } from "autobyteus-ts/memory/store/run-memory-file-store.js";
import { SYSTEM_INSTRUCTION_TRACE_TYPE } from "autobyteus-ts/memory/models/system-instruction-trace.js";
import { TURN_FAILURE_TRACE_TYPE } from "autobyteus-ts/memory/turn-failure-trace.js";
import { USAGE_LIMIT_ERROR_KIND } from "../domain/agent-run-error-kind.js";
import { RUNTIME_SWITCH_MARKER_TURN_ID } from "../domain/runtime-switch.js";
import {
  ACCOUNT_CHANGE_NOTICE_SENDER_ID, FAILED_TURN_CONTINUE_SENDER_ID, RUNTIME_CHANGE_NOTICE_SENDER_ID,
  USAGE_LIMIT_NOTICE_SENDER_ID,
} from "../domain/system-task-notification-senders.js";

/**
 * A run's failed turns (autobyteus-83 SR-009..SR-011): each is a `turn_failure` record of the run's own raw traces, written
 * by the run's memory recorder after the turn's own records. This file is the one reader of those facts. It holds no state
 * and reads only through `RunMemoryFileStore`'s backward scans, newest record first: the active file, then the complete
 * archive segments newest to oldest (a runtime switch archives the old runtime's records, so a failure stays with the
 * runtime that failed). Every fact is defined by turn id, never by a position in the file:
 * - a *turn record* is any record but a `turn_failure`, a runtime switch's marker (turn id `runtime_switch`) or a
 *   `system_instruction`;
 * - the *latest turn* L is the turn of the last turn record;
 * - the *open failure* is L's latest `turn_failure` record; a `turn_failure` of another turn, wherever it stands (a usage
 *   limit found afterwards, even in the next runtime's file), only updates that turn's fields;
 * - *the turn after T* is the turn of the first turn record after T's last turn record; T is *continued* when that turn has,
 *   among its records, a notice from a continue sender (the user's Continue, Model Routing's continue, the notice that
 *   continues a run after an account change, autobyteus-959, or after a change of its runtime or model, autobyteus-98),
 *   *closed* when it has none (a typed message, say);
 * - a turn's failure fields come from its latest `turn_failure` record.
 * A run stored before this record existed has none: it has no failures (a tolerant reader, no migration).
 */
export type TurnFailureKind = typeof USAGE_LIMIT_ERROR_KIND | null;

/** A failed turn as its latest `turn_failure` record holds it. */
export type TurnFailureRecord = Readonly<{
  turnId: string;
  /** When it happened, in seconds like the traces' `ts`. */
  ts: number;
  code: string;
  message: string;
  errorKind: TurnFailureKind;
  runtimeKind: string;
  llmModelIdentifier: string;
}>;

/** What a failed turn is now: the run's open failure, one a continue was posted for, or one a newer turn closed. */
export type TurnFailureState =
  | Readonly<{ kind: "open"; failure: TurnFailureRecord }>
  | Readonly<{ kind: "continued" }>
  | Readonly<{ kind: "closed" }>
  /** The turn has no failure in the run's traces (or no turn record to place it by). */
  | Readonly<{ kind: "none" }>;

type TraceRecord = Record<string, unknown>;

/** A turn's records that carry what it was asked or said: a `turn_failure` is written after all of them. */
const CONVERSATION_TRACE_TYPES: ReadonlySet<string> = new Set(["user", "assistant", "reasoning", "tool_call"]);
const CONTINUE_SENDER_IDS: ReadonlySet<string> = new Set([
  FAILED_TURN_CONTINUE_SENDER_ID, USAGE_LIMIT_NOTICE_SENDER_ID, ACCOUNT_CHANGE_NOTICE_SENDER_ID, RUNTIME_CHANGE_NOTICE_SENDER_ID,
]);

const isText = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const traceTypeOf = (record: TraceRecord): string => (typeof record.trace_type === "string" ? record.trace_type : "");
const turnIdOf = (record: TraceRecord): string | null => (isText(record.turn_id) ? record.turn_id : null);

/** The turn a record belongs to when it is a turn record, else null. */
const turnOfTurnRecord = (record: TraceRecord): string | null => {
  const type = traceTypeOf(record);
  if (type === TURN_FAILURE_TRACE_TYPE || type === SYSTEM_INSTRUCTION_TRACE_TYPE) return null;
  const turnId = turnIdOf(record);
  return turnId === RUNTIME_SWITCH_MARKER_TURN_ID ? null : turnId;
};

const failureOfRecord = (record: TraceRecord): TurnFailureRecord | null => {
  const turnId = turnIdOf(record);
  if (!turnId || traceTypeOf(record) !== TURN_FAILURE_TRACE_TYPE) return null;
  if (!isText(record.error_code) || !isText(record.runtime_kind) || !isText(record.llm_model_identifier)) return null;
  if (typeof record.content !== "string") return null;
  const errorKind = record.error_kind ?? null;
  if (errorKind !== null && errorKind !== USAGE_LIMIT_ERROR_KIND) return null;
  return {
    turnId,
    ts: typeof record.ts === "number" && Number.isFinite(record.ts) ? record.ts : 0,
    code: record.error_code,
    message: record.content,
    errorKind,
    runtimeKind: record.runtime_kind,
    llmModelIdentifier: record.llm_model_identifier,
  };
};

const isContinueNotice = (record: TraceRecord): boolean =>
  traceTypeOf(record) === "system_task_notification" && typeof record.sender_id === "string" && CONTINUE_SENDER_IDS.has(record.sender_id);

/**
 * Visits the run's records newest first, in chunks, until `visit` returns false: the active file, then the complete archive
 * segments from newest to oldest (read-only; no size cap, the visitor decides how far back). A file or manifest that cannot
 * be read ends the walk with a warning that names the run's directory (DESIGN rule 7: damage harms only its own run's
 * failures).
 */
const scanRunTracesFromEnd = (memoryDir: string, visit: (record: TraceRecord) => boolean): void => {
  const store = new RunMemoryFileStore(memoryDir);
  let more = true;
  const visitMore = (record: TraceRecord): boolean => (more = visit(record));
  try {
    store.scanActiveRawTracesFromEnd(visitMore);
    if (!more) return;
    const segments = store.listCompleteRawTraceArchiveSegments();
    for (let index = segments.length - 1; index >= 0 && more; index -= 1) {
      store.scanCompleteArchiveSegmentFromEnd(segments[index]!.file_name, visitMore);
    }
  } catch (error) {
    console.warn(`[turn-failures] could not read the traces of '${memoryDir}': ${String(error)}`);
  }
};

type TurnFacts = Readonly<{
  /** The latest turn L of the run (null when it has no turn record). */
  latestTurn: string | null;
  /** The target turn has a turn record. */
  found: boolean;
  /** The target turn's latest failure record. */
  failure: TurnFailureRecord | null;
  /** The target has a newer turn, and that turn holds a continue notice. */
  continued: boolean;
}>;

/**
 * One backward walk for one turn (`target`: a turn id, or null for the latest turn L). It collects `turn_failure` records by
 * turn id (the first met is the latest), remembers which turns hold a continue notice, and notes the turn of the turn record
 * met just before the target's own last turn record: that is the turn after the target. It then keeps reading the target's
 * own records until it meets the target's `turn_failure`, a record of another turn, or a record of the target that a
 * `turn_failure` is written after (`user`, `assistant`, `reasoning`, `tool_call`: the writer flushes the turn first).
 */
const walkTurn = (memoryDir: string, target: string | null): TurnFacts => {
  const failures = new Map<string, TurnFailureRecord>();
  const noticeTurns = new Set<string>();
  let latestTurn: string | null = null;
  let want = target;
  let found = false;
  let nextTurn: string | null = null;
  let previousTurn: string | null = null;
  scanRunTracesFromEnd(memoryDir, (record) => {
    if (traceTypeOf(record) === TURN_FAILURE_TRACE_TYPE) {
      const failure = failureOfRecord(record);
      if (!failure) return true;
      if (!failures.has(failure.turnId)) failures.set(failure.turnId, failure);
      return !(found && failure.turnId === want);
    }
    const turnId = turnOfTurnRecord(record);
    if (turnId === null) return true;
    if (latestTurn === null) {
      latestTurn = turnId;
      want ??= turnId;
    }
    if (!found) {
      if (turnId !== want) {
        if (isContinueNotice(record)) noticeTurns.add(turnId);
        previousTurn = turnId;
        return true;
      }
      found = true;
      nextTurn = previousTurn;
      if (failures.has(turnId)) return false;
    } else if (turnId !== want) {
      return false;
    }
    return !CONVERSATION_TRACE_TYPES.has(traceTypeOf(record));
  });
  return {
    latestTurn,
    found,
    failure: want ? failures.get(want) ?? null : null,
    continued: nextTurn !== null && noticeTurns.has(nextTurn),
  };
};

/** The run's open failure: the latest turn's latest failure, while no newer turn has a record. Null when there is none. */
export const openTurnFailureOf = (memoryDir: string): TurnFailureRecord | null => walkTurn(memoryDir, null).failure;

/** The failure of one turn (its latest `turn_failure` record), or null when the turn has none. */
export const turnFailureOf = (memoryDir: string, turnId: string): TurnFailureRecord | null => {
  const facts = walkTurn(memoryDir, turnId);
  return facts.found ? facts.failure : null;
};

/** What a failed turn is now (the claims answer from it after a restart, when nothing is kept in memory). */
export const turnFailureStateOf = (memoryDir: string, turnId: string): TurnFailureState => {
  const facts = walkTurn(memoryDir, turnId);
  if (!facts.found || !facts.failure) return { kind: "none" };
  if (facts.latestTurn === turnId) return { kind: "open", failure: facts.failure };
  return facts.continued ? { kind: "continued" } : { kind: "closed" };
};

/**
 * `last_turn_failed` (autobyteus-83 REQ-004): whether this agent's latest turn failed and the failure is still open. A
 * live agent answers it with its status (`error` is the lifecycle state's own answer, restored at attach after a
 * restart); an agent that is not live answers it from its traces. `status` itself never changes: `offline` keeps meaning
 * "not live" everywhere.
 */
export const turnFailedOf = (status: string, memoryDir: string | null | undefined): boolean => {
  if (status !== "offline") return status === "error";
  return isText(memoryDir) && openTurnFailureOf(memoryDir) !== null;
};

/**
 * A failure flag read only when something asks for it, once. A not-live agent's flag is read from its traces, and a status is
 * built far more often than one goes to a client: the running-agents recorder (every 2 s), task control and the liveness
 * readers ask for `status` only. A status built with a function carries the flag as a value that is read on first use.
 */
export const flagOnFirstRead = (flag: boolean | (() => boolean)): (() => boolean) => {
  if (typeof flag === "boolean") return () => flag;
  let known: boolean | null = null;
  return () => (known ??= flag());
};
