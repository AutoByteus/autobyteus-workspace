import { createHash } from "node:crypto";
import { buildReplayTurnGroupId } from "./historical-replay-event-identity.js";
import {
  isEventMonitorReplayEvent,
  type EventMonitorReplayEvent,
  type HistoricalReplayEvent,
} from "./historical-replay-event-types.js";

/**
 * autobyteus-688 C-5: a view's window is its newest whole turns holding at least this many rows; an earlier page is the
 * whole turns before it holding at least as many. The web trims to the same rule.
 */
export const HISTORY_WINDOW_ROWS = 100;

/** Whose history a cursor reads: an agent run, named with its Team or Org when it is a member (C-4, C-6). */
export type HistorySubject = Readonly<{ agentRunId: string; root: Readonly<{ kind: "agent_team" | "agent_org"; runId: string }> | null }>;

/** The stored trace a cursor was made on: it expires when the trace is rewritten or compacted (today's binding). */
export type HistoryGeneration = Readonly<{ device: string | null; inode: string | null; manifestGeneration: string | null }>;

/** A page's request (C-4, DEC-015): the cursor a snapshot or a page gave, and the view's first shown turn. */
export type HistoryPageAt = Readonly<{ before: string; beforeTurnId: string }>;

/** One read of stored history: its replay events, and the cursor of the history before them (`null`: none). */
export type HistoryRead = Readonly<{ replay: HistoricalReplayEvent[]; earlier: string | null }>;

/** A cursor that no longer names this trace (rewritten or compacted since): the view takes a new snapshot. */
export class HistoryCursorExpiredError extends Error {
  readonly code = "HISTORY_PAGE_EXPIRED";
  constructor() { super("HISTORY_PAGE_EXPIRED: the run's stored history changed since this view was read."); }
}

type CursorPayload = { version: 3; subject: string; generation: string };

const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");
const subjectOf = (subject: HistorySubject): string =>
  sha256(`history-subject:v2:${subject.root ? `${subject.root.kind}:${subject.root.runId.trim()}:` : ""}${subject.agentRunId.trim()}`);

/** A unit of the window: one turn's rows (by its turn group), or one row with no turn. */
type Unit = Readonly<{ turnGroupId: string; rows: number }>;

/** The stored rows' turns in their stored order, each counted once at its first row (whole turns, C-5). */
const unitsOf = (events: readonly EventMonitorReplayEvent[]): Unit[] => {
  const rows = new Map<string, number>();
  for (const event of events) rows.set(event.turnGroupId, (rows.get(event.turnGroupId) ?? 0) + 1);
  return [...rows].map(([turnGroupId, count]) => Object.freeze({ turnGroupId, rows: count }));
};

/** The first unit of the newest whole turns before `end` that hold at least `HISTORY_WINDOW_ROWS` rows. */
const startBefore = (units: readonly Unit[], end: number): number => {
  let rows = 0;
  let start = end;
  while (start > 0 && rows < HISTORY_WINDOW_ROWS) { start -= 1; rows += units[start]!.rows; }
  return start;
};

const encode = (payload: CursorPayload): string => Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
const decode = (cursor: string): CursorPayload => {
  let value: unknown;
  try { value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")); } catch { value = null; }
  const payload = value as Partial<CursorPayload> | null;
  if (!payload || payload.version !== 3 || typeof payload.subject !== "string" || typeof payload.generation !== "string"
    || Object.keys(payload).length !== 3) {
    throw new Error("Invalid history page cursor.");
  }
  return payload as CursorPayload;
};

/**
 * A run's stored history read by whole turns (autobyteus-688 C-4, C-5). Without a cursor: its window, the newest whole
 * turns holding at least `HISTORY_WINDOW_ROWS` rows, with the run's system instructions (run-scoped, always shown).
 * With one: the whole turns before `beforeTurnId`, the view's first shown turn (DEC-015: the view trims itself live, so
 * it names where it starts), holding at least as many rows. Either way `earlier` is the cursor of what lies before
 * (`null`: nothing). A cursor binds its subject and the trace it was made on; it expires when the trace changed or no
 * longer holds that turn (`HistoryCursorExpiredError`), and one of another subject is refused. A view whose first rows
 * have no turn names its first turn after them: those rows come again, and the view drops them by their identity.
 */
export const readHistoryByTurns = (input: Readonly<{
  replay: readonly HistoricalReplayEvent[];
  subject: HistorySubject;
  generation: HistoryGeneration;
  page?: HistoryPageAt | null;
}>): HistoryRead => {
  const rows = input.replay.filter(isEventMonitorReplayEvent);
  const units = unitsOf(rows);
  const subject = subjectOf(input.subject);
  const generation = sha256(["history-generation:v2", input.generation.device ?? "", input.generation.inode ?? "",
    input.generation.manifestGeneration ?? "", rows[0]?.eventId ?? ""].join("\u0000"));
  let end = units.length;
  if (input.page) {
    const cursor = decode(input.page.before);
    if (cursor.subject !== subject) throw new Error("This history page cursor belongs to another run.");
    const turnId = input.page.beforeTurnId.trim();
    if (!turnId) throw new Error("A history page names the view's first shown turn (beforeTurnId).");
    const anchor = buildReplayTurnGroupId(turnId, "");
    end = units.findIndex((unit) => unit.turnGroupId === anchor);
    if (cursor.generation !== generation || end < 0) throw new HistoryCursorExpiredError();
  }
  const start = startBefore(units, end);
  const shown = new Set(units.slice(start, end).map((unit) => unit.turnGroupId));
  const replay = input.replay.filter((event) => isEventMonitorReplayEvent(event)
    ? shown.has(event.turnGroupId)
    : !input.page);
  const earlier = start > 0 ? encode({ version: 3, subject, generation }) : null;
  return Object.freeze({ replay, earlier });
};
