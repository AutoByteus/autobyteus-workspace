import fs from "node:fs";
import path from "node:path";
import { USAGE_LIMIT_ERROR_KIND } from "../domain/agent-run-error-kind.js";

/**
 * A run's failed turns (autobyteus-83): the file `turn_failures.jsonl` in the run's memory directory, one line per fact.
 * This file is the only reader of that file: it holds no state, so every reader (history replay, the status carriers of
 * a run that is not live, the continuation) folds the same lines the same way. Its one writer is `TurnFailureStore`.
 *
 * Lines (the order they are appended in is their order):
 * - `failure`: a failed turn (`TURN_FAILED`); a later `failure` line for the same turn replaces its fields (a usage
 *   limit found afterwards);
 * - `closed`: a newer turn started, so the failure is not the run's latest turn any more;
 * - `continued`: the failure's one continue was accepted (by the user or by Model Routing).
 * A run stored before this file existed has none: it has no failures (a tolerant reader, no migration).
 */
export const TURN_FAILURES_FILE_NAME = "turn_failures.jsonl";

export type TurnFailureKind = typeof USAGE_LIMIT_ERROR_KIND | null;

export type TurnFailureLine =
  | Readonly<{
      record: "failure";
      turnId: string;
      /** When it happened, ISO 8601 UTC. */
      occurredAt: string;
      code: string;
      message: string;
      errorKind: TurnFailureKind;
      runtimeKind: string;
      llmModelIdentifier: string;
    }>
  | Readonly<{ record: "closed" | "continued"; turnId: string }>;

/** A failed turn as the file folds to: its failure line and what happened to it since. */
export type TurnFailureRecord = Readonly<{
  turnId: string;
  occurredAt: string;
  code: string;
  message: string;
  errorKind: TurnFailureKind;
  runtimeKind: string;
  llmModelIdentifier: string;
  /** A newer turn started. */
  closed: boolean;
  /** Its one continue was accepted. */
  continued: boolean;
}>;

export const turnFailuresFilePath = (memoryDir: string): string => path.join(memoryDir, TURN_FAILURES_FILE_NAME);

const isText = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

const parseLine = (raw: string): TurnFailureLine | null => {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const line = value as Record<string, unknown>;
  if (!isText(line.turnId)) return null;
  if (line.record === "closed" || line.record === "continued") return { record: line.record, turnId: line.turnId };
  if (line.record !== "failure") return null;
  if (!isText(line.occurredAt) || !isText(line.code) || typeof line.message !== "string"
    || !isText(line.runtimeKind) || !isText(line.llmModelIdentifier)) return null;
  if (line.errorKind !== null && line.errorKind !== USAGE_LIMIT_ERROR_KIND) return null;
  return {
    record: "failure",
    turnId: line.turnId,
    occurredAt: line.occurredAt,
    code: line.code,
    message: line.message,
    errorKind: line.errorKind,
    runtimeKind: line.runtimeKind,
    llmModelIdentifier: line.llmModelIdentifier,
  };
};

/**
 * The run's failed turns, oldest first, folded from its file. Synchronous and plain: a small file of a few lines per
 * failed turn. A run without the file has none; an unreadable line is skipped with a warning that names the file, the
 * rest is read (DESIGN rule 7: a damaged line harms only its own run's failures).
 */
export const readTurnFailures = (memoryDir: string): readonly TurnFailureRecord[] => {
  const file = turnFailuresFilePath(memoryDir);
  let raw: string;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn(`[turn-failures] could not read '${file}': ${String(error)}`);
    }
    return [];
  }
  const byTurn = new Map<string, TurnFailureRecord>();
  for (const text of raw.split("\n")) {
    if (!text.trim()) continue;
    const line = parseLine(text);
    if (!line) {
      console.warn(`[turn-failures] skipping an unreadable line of '${file}'.`);
      continue;
    }
    const known = byTurn.get(line.turnId);
    if (line.record === "failure") {
      byTurn.set(line.turnId, {
        turnId: line.turnId,
        occurredAt: line.occurredAt,
        code: line.code,
        message: line.message,
        errorKind: line.errorKind,
        runtimeKind: line.runtimeKind,
        llmModelIdentifier: line.llmModelIdentifier,
        closed: known?.closed ?? false,
        continued: known?.continued ?? false,
      });
    } else if (known) {
      byTurn.set(line.turnId, line.record === "closed" ? { ...known, closed: true } : { ...known, continued: true });
    }
  }
  return [...byTurn.values()];
};

/** The run's open failure: its latest failed turn, while no newer turn has started and its continue was not accepted. */
export const openTurnFailureOf = (memoryDir: string): TurnFailureRecord | null => {
  const latest = readTurnFailures(memoryDir).at(-1);
  return latest && !latest.closed && !latest.continued ? latest : null;
};

/**
 * `last_turn_failed` (autobyteus-83 REQ-004): whether this agent's latest turn failed and the failure is still open. A
 * live agent answers it with its status (`error` is the lifecycle state's own answer, restored at attach after a
 * restart); an agent that is not live answers it from its file. `status` itself never changes: `offline` keeps meaning
 * "not live" everywhere.
 */
export const turnFailedOf = (status: string, memoryDir: string | null | undefined): boolean => {
  if (status !== "offline") return status === "error";
  return isText(memoryDir) && openTurnFailureOf(memoryDir) !== null;
};

/**
 * A failure flag read only when something asks for it, once. A not-live agent's flag is read from its file, and a status is
 * built far more often than one goes to a client: the running-agents recorder (every 2 s), task control and the liveness
 * readers ask for `status` only. A status built with a function carries the flag as a value that is read on first use.
 */
export const flagOnFirstRead = (flag: boolean | (() => boolean)): (() => boolean) => {
  if (typeof flag === "boolean") return () => flag;
  let known: boolean | null = null;
  return () => (known ??= flag());
};
