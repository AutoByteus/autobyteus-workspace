import { describe, expect, it } from "vitest";
import {
  ApplicationAgentTurnEndFilter,
  REMEMBERED_FAILED_TURNS,
} from "../../../src/application-agent-streaming/services/application-agent-turn-end-filter.js";

const STARTED = { type: "TURN_STARTED" } as const;
const COMPLETED = { type: "TURN_COMPLETED" } as const;
const INTERRUPTED = { type: "TURN_INTERRUPTED" } as const;
const ERROR = { type: "ERROR", message: "failed" } as const;

describe("ApplicationAgentTurnEndFilter (autobyteus-789 contract A, one end per turn)", () => {
  it("drops the native trailing completion or interruption of a failed turn, with its turn ID or without one", () => {
    const filter = new ApplicationAgentTurnEndFilter();
    expect(filter.admit("run-1", STARTED, "t1")).toBe(true);
    expect(filter.admit("run-1", ERROR, "t1")).toBe(true);
    expect(filter.admit("run-1", COMPLETED, "t1")).toBe(false);
    expect(filter.admit("run-1", COMPLETED, "t1")).toBe(true);

    expect(filter.admit("run-1", STARTED, "t2")).toBe(true);
    expect(filter.admit("run-1", ERROR, "t2")).toBe(true);
    expect(filter.admit("run-1", INTERRUPTED, null)).toBe(false);
  });

  it("passes another turn's end, and a Codex failure (no trailing end) leaves the next turn's end alone", () => {
    const filter = new ApplicationAgentTurnEndFilter();
    expect(filter.admit("run-1", ERROR, "t1")).toBe(true);
    expect(filter.admit("run-1", COMPLETED, "t0")).toBe(true);
    expect(filter.admit("run-1", STARTED, "t2")).toBe(true);
    expect(filter.admit("run-1", COMPLETED, "t2")).toBe(true);
  });

  it("drops a failure already reported for that turn, remembering the last failed turns", () => {
    const filter = new ApplicationAgentTurnEndFilter();
    expect(filter.admit("run-1", ERROR, "t1")).toBe(true);
    expect(filter.admit("run-1", ERROR, "t1")).toBe(false);
    for (let index = 2; index <= REMEMBERED_FAILED_TURNS + 1; index += 1) {
      expect(filter.admit("run-1", STARTED, `t${index}`)).toBe(true);
      expect(filter.admit("run-1", ERROR, `t${index}`)).toBe(true);
    }
    expect(filter.admit("run-1", ERROR, `t${REMEMBERED_FAILED_TURNS + 1}`)).toBe(false);
    expect(filter.admit("run-1", ERROR, "t1")).toBe(true);
  });

  it("keeps each team member's turns apart", () => {
    const filter = new ApplicationAgentTurnEndFilter();
    expect(filter.admit("member-a", ERROR, "t1")).toBe(true);
    expect(filter.admit("member-b", COMPLETED, "t9")).toBe(true);
    expect(filter.admit("member-b", ERROR, "t1")).toBe(true);
    expect(filter.admit("member-a", COMPLETED, "t1")).toBe(false);
    expect(filter.admit("member-b", COMPLETED, null)).toBe(false);
  });

  it("passes text and tool events untouched", () => {
    const filter = new ApplicationAgentTurnEndFilter();
    filter.admit("run-1", ERROR, "t1");
    expect(filter.admit("run-1", { type: "TEXT_DELTA", delta: "x" }, null)).toBe(true);
    expect(filter.admit("run-1", COMPLETED, "t1")).toBe(false);
  });
});
