import { describe, expect, it } from "vitest";
import { buildReplayTurnGroupId } from "../../../../src/run-history/projection/historical-replay-event-identity.js";
import type { HistoricalReplayEvent } from "../../../../src/run-history/projection/historical-replay-event-types.js";
import { HISTORY_WINDOW_ROWS, HistoryCursorExpiredError, readHistoryByTurns } from "../../../../src/run-history/projection/history-window.js";

/**
 * autobyteus-688 C-4, C-5, DEC-015: stored history is read by whole turns. The window is the newest whole turns holding at
 * least HISTORY_WINDOW_ROWS rows; a page is the whole turns before the view's first shown turn, bound to its subject and
 * trace by an opaque cursor.
 */
const SUBJECT = { agentRunId: "run-1", root: null };
const GENERATION = { device: "1", inode: "2", manifestGeneration: "3" };
let next = 0;
/** A turn of `rows` rows (a user message and agent text). */
const turn = (turnId: string | null, rows: number): HistoricalReplayEvent[] => Array.from({ length: rows }, () => {
  const eventId = `e${next += 1}`;
  return { eventId, turnGroupId: buildReplayTurnGroupId(turnId, eventId), kind: "message", role: "assistant", content: eventId, media: null, ts: next } as never;
});
const instruction = { eventId: "si", kind: "system_instruction", activityId: "si", content: "You are.", ts: 0 } as HistoricalReplayEvent;
const turnsOf = (replay: readonly HistoricalReplayEvent[]) => [...new Set(replay.flatMap((event) => "turnGroupId" in event ? [event.turnGroupId] : []))];

describe("stored history by whole turns (autobyteus-688 C-4, C-5, DEC-015)", () => {
  // t1..t5, 60 rows each: the window is t4 and t5 (120 rows); a page before t4 is t2 and t3; before t2, t1.
  const replay = [instruction, ...["t1", "t2", "t3", "t4", "t5"].flatMap((id) => turn(id, 60))];
  const group = (id: string) => buildReplayTurnGroupId(id, "");

  it("the window: the newest whole turns holding at least the window's rows, with the run's instructions", () => {
    const window = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION });
    expect(HISTORY_WINDOW_ROWS).toBe(100);
    expect(turnsOf(window.replay)).toEqual([group("t4"), group("t5")]);
    expect(window.replay[0]).toBe(instruction);
    expect(window.earlier).toEqual(expect.any(String));
  });

  it("pages before the view's first shown turn, whole turns only, to the beginning", () => {
    const window = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION });
    const page = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION, page: { before: window.earlier!, beforeTurnId: "t4" } });
    expect(turnsOf(page.replay)).toEqual([group("t2"), group("t3")]);
    expect(page.replay.some((event) => event.kind === "system_instruction")).toBe(false);
    const first = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION, page: { before: page.earlier!, beforeTurnId: "t2" } });
    expect(turnsOf(first.replay)).toEqual([group("t1")]);
    expect(first.earlier).toBeNull();
  });

  it("a page after the view trimmed itself live has no gap: it reads before the view's first turn, not the snapshot's (DEC-015)", () => {
    const window = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION });
    // Live turns came and the view trimmed t4 away: it now starts at t5, with the snapshot's cursor.
    const page = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION, page: { before: window.earlier!, beforeTurnId: "t5" } });
    expect(turnsOf(page.replay)).toEqual([group("t3"), group("t4")]);
  });

  it("a cursor of another run is refused; one made on another trace, or naming a turn it no longer holds, has expired", () => {
    const window = readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION });
    expect(() => readHistoryByTurns({ replay, subject: { agentRunId: "run-2", root: null }, generation: GENERATION,
      page: { before: window.earlier!, beforeTurnId: "t4" } })).toThrow("another run");
    expect(() => readHistoryByTurns({ replay, subject: SUBJECT, generation: { ...GENERATION, manifestGeneration: "4" },
      page: { before: window.earlier!, beforeTurnId: "t4" } })).toThrow(HistoryCursorExpiredError);
    expect(() => readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION,
      page: { before: window.earlier!, beforeTurnId: "gone" } })).toThrow("HISTORY_PAGE_EXPIRED");
    // A member's cursor names its root: the same run read standalone is another subject.
    const member = readHistoryByTurns({ replay, subject: { agentRunId: "run-1", root: { kind: "agent_team", runId: "team-1" } }, generation: GENERATION });
    expect(() => readHistoryByTurns({ replay, subject: SUBJECT, generation: GENERATION, page: { before: member.earlier!, beforeTurnId: "t4" } }))
      .toThrow("another run");
  });

  it("a turn of more rows than the window is the window whole; a row with no turn is its own unit", () => {
    const long = [...turn("a", 5), ...turn(null, 1), ...turn("big", 150)];
    const window = readHistoryByTurns({ replay: long, subject: SUBJECT, generation: GENERATION });
    expect(turnsOf(window.replay)).toEqual([group("big")]);
    const page = readHistoryByTurns({ replay: long, subject: SUBJECT, generation: GENERATION, page: { before: window.earlier!, beforeTurnId: "big" } });
    expect(page.replay.map((event) => event.eventId)).toEqual(long.slice(0, 6).map((event) => event.eventId));
  });
});
