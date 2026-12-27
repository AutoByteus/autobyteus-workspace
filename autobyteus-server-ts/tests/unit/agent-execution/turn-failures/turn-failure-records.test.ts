import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  flagOnFirstRead,
  openTurnFailureOf,
  turnFailedOf,
  turnFailureOf,
  turnFailureStateOf,
} from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

// autobyteus-83 (SR-009..SR-011): the one reader of a run's failed turns reads the `turn_failure` records of its raw traces,
// newest first, and defines every fact by turn id, never by a position in the file.

describe("turn failure records", () => {
  let run: RunTraceFixture;
  beforeEach(() => { run = new RunTraceFixture(); });
  afterEach(() => { run.cleanup(); vi.restoreAllMocks(); });

  describe("a run with no failure", () => {
    it("opens as before: no traces, an unknown directory, and a run stored before the record existed have no failures", () => {
      expect(openTurnFailureOf(run.dir)).toBeNull();
      expect(openTurnFailureOf(path.join(run.dir, "no-such-run"))).toBeNull();
      expect(turnFailedOf("offline", run.dir)).toBe(false);
      run.user("turn-1").assistant("turn-1").user("turn-2").assistant("turn-2");
      expect(openTurnFailureOf(run.dir)).toBeNull();
      expect(turnFailureOf(run.dir, "turn-2")).toBeNull();
      expect(turnFailureStateOf(run.dir, "turn-2")).toEqual({ kind: "none" });
    });
  });

  describe("the open failure: the latest turn's latest failure", () => {
    it("is the failure of the latest turn, with the fields of its record", () => {
      run.user("turn-1").assistant("turn-1").user("turn-2")
        .failure("turn-2", { errorKind: null, code: "CLAUDE_TURN_FAILED", message: "boom", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus" });
      expect(openTurnFailureOf(run.dir)).toMatchObject({
        turnId: "turn-2", errorKind: null, code: "CLAUDE_TURN_FAILED", message: "boom", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus",
      });
      expect(turnFailureStateOf(run.dir, "turn-2")).toMatchObject({ kind: "open", failure: { turnId: "turn-2" } });
    });

    it("is read past the records a failed turn wrote after its last conversation record (notices)", () => {
      run.user("turn-1").continueNotice("turn-1").otherNotice("turn-1").failure("turn-1");
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-1", errorKind: "usage_limit" });
    });

    it("is none when the latest turn did not fail, even if an earlier turn did", () => {
      run.user("turn-1").failure("turn-1").user("turn-2").assistant("turn-2");
      expect(openTurnFailureOf(run.dir)).toBeNull();
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "closed" });
    });

    it("is none for a turn that has no turn record to place its failure by (nothing written before it failed)", () => {
      run.failure("turn-1");
      expect(openTurnFailureOf(run.dir)).toBeNull();
    });

    it("a classification appended later replaces the fields of the same turn (the latest record wins)", () => {
      run.user("turn-1").failure("turn-1", { errorKind: null, message: "first" }).failure("turn-1", { errorKind: "usage_limit", message: "classified" });
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-1", errorKind: "usage_limit", message: "classified" });
    });

    it("skips a switch marker and a system instruction as turn records", () => {
      run.user("turn-1").failure("turn-1").runtimeSwitch("switch-a").systemInstruction();
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-1" });
    });

    it("skips a record that is not a complete failure (no code, an unknown kind) and a damaged last line", () => {
      run.user("turn-1").failure("turn-1", { code: "" }).failure("turn-1", { errorKind: "other" as never });
      expect(openTurnFailureOf(run.dir)).toBeNull();
      run.rawLine('{"turn_id":"turn-1","trace_type":"turn_failure"');
      expect(openTurnFailureOf(run.dir)).toBeNull();
    });
  });

  describe("what a failed turn is now (SR-010 walk rows)", () => {
    it("open → continued by the user's Continue, among the next turn's records", () => {
      run.user("turn-1").failure("turn-1").continueNotice("turn-2").user("turn-2").assistant("turn-2");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
      expect(openTurnFailureOf(run.dir)).toBeNull();
    });

    it("is continued by the account change's notice too (autobyteus-959)", () => {
      run.user("turn-1").failure("turn-1").continueNotice("turn-2", "account_change").assistant("turn-2");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
    });

    // An agent whose turn failed while its background task runs goes on by this notice, so the failure reads continued.
    it("is continued by the notice of a changed runtime or model too (autobyteus-98)", () => {
      run.user("turn-1").failure("turn-1").continueNotice("turn-2", "runtime_change").assistant("turn-2");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
    });

    it("is continued by Model Routing's continue sender too", () => {
      run.user("turn-1").failure("turn-1").continueNotice("turn-2", "model_routing").assistant("turn-2");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
    });

    it("is closed by a typed message: the next turn has no continue sender", () => {
      run.user("turn-1").failure("turn-1").user("turn-2").assistant("turn-2");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "closed" });
      run.otherNotice("turn-2");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "closed" });
    });

    it("restart preface before Continue: the continue sender need not be the next turn's first record", () => {
      run.user("turn-1").failure("turn-1").otherNotice("turn-2").continueNotice("turn-2").assistant("turn-2");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
    });

    it("late classification after a newer turn that succeeded: T stays continued, its card gets the usage-limit text", () => {
      run.user("turn-1").failure("turn-1", { errorKind: null })
        .continueNotice("turn-2").user("turn-2").assistant("turn-2")
        .failure("turn-1", { errorKind: "usage_limit", message: "limit" })
        .assistant("turn-2");
      expect(openTurnFailureOf(run.dir)).toBeNull();
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
      expect(turnFailureOf(run.dir, "turn-1")).toMatchObject({ errorKind: "usage_limit", message: "limit" });
    });

    it("UC-012, T2 fails and then T is classified: T2 is open, T is continued", () => {
      run.user("turn-1").failure("turn-1", { errorKind: null })
        .continueNotice("turn-2").user("turn-2").failure("turn-2", { errorKind: null })
        .failure("turn-1", { errorKind: "usage_limit" });
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-2", errorKind: null });
      expect(turnFailureStateOf(run.dir, "turn-2")).toMatchObject({ kind: "open" });
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
    });

    it("UC-012, T classified before the Continue: the continue turn's failure is the open one", () => {
      run.user("turn-1").failure("turn-1", { errorKind: null }).failure("turn-1", { errorKind: "usage_limit" })
        .continueNotice("turn-2").user("turn-2").failure("turn-2", { errorKind: null });
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-2" });
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
    });

    it("tells a turn the run never had from one without a failure", () => {
      run.user("turn-1").assistant("turn-1");
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "none" });
      expect(turnFailureStateOf(run.dir, "turn-9")).toEqual({ kind: "none" });
      expect(turnFailureOf(run.dir, "turn-9")).toBeNull();
    });
  });

  describe("across runtime switches (the archive walk)", () => {
    it("reads the failure back through two switches that left only markers after it (segments k, k+1 and the active file)", () => {
      run.user("turn-1").failure("turn-1").runtimeSwitch("switch-a").systemInstruction().runtimeSwitch("switch-b").systemInstruction();
      expect(run.store.listCompleteRawTraceArchiveSegments()).toHaveLength(2);
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-1", errorKind: "usage_limit" });
      expect(turnFailureStateOf(run.dir, "turn-1")).toMatchObject({ kind: "open" });
      expect(turnFailedOf("offline", run.dir)).toBe(true);
    });

    it("takes a classification written into the next runtime's file: T stays open with usage_limit", () => {
      run.user("turn-1").failure("turn-1", { errorKind: null }).runtimeSwitch("switch-a").systemInstruction()
        .failure("turn-1", { errorKind: "usage_limit", message: "limit" });
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-1", errorKind: "usage_limit", message: "limit" });
    });

    it("sees a continue in the next runtime's file: T is continued, the new turn's failure open", () => {
      run.user("turn-1").failure("turn-1").runtimeSwitch("switch-a").systemInstruction()
        .continueNotice("turn-2").user("turn-2").failure("turn-2", { errorKind: null });
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "continued" });
      expect(openTurnFailureOf(run.dir)).toMatchObject({ turnId: "turn-2" });
    });

    it("a turn after the switch that is not a continue closes the failure of the earlier runtime", () => {
      run.user("turn-1").failure("turn-1").runtimeSwitch("switch-a").systemInstruction().user("turn-2").assistant("turn-2");
      expect(openTurnFailureOf(run.dir)).toBeNull();
      expect(turnFailureStateOf(run.dir, "turn-1")).toEqual({ kind: "closed" });
    });

    it("answers none for a run whose manifest is unreadable, with a warning that names the run's directory", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      run.user("turn-1").failure("turn-1").runtimeSwitch("switch-a").systemInstruction();
      fs.writeFileSync(run.store.getRawTracesArchiveManifestPath(), "{ not json");
      expect(openTurnFailureOf(run.dir)).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain(run.dir);
    });
  });

  describe("last_turn_failed", () => {
    it("a live agent answers with its status, an agent that is not live with its traces", () => {
      run.user("turn-1").failure("turn-1");
      expect(turnFailedOf("error", run.dir)).toBe(true);
      expect(turnFailedOf("idle", run.dir)).toBe(false);
      expect(turnFailedOf("running", run.dir)).toBe(false);
      expect(turnFailedOf("offline", run.dir)).toBe(true);
      expect(turnFailedOf("offline", null)).toBe(false);
      expect(turnFailedOf("offline", "  ")).toBe(false);
      run.user("turn-2");
      expect(turnFailedOf("offline", run.dir)).toBe(false);
      // A live agent never reads its traces: its status is the lifecycle's answer.
      expect(turnFailedOf("error", run.dir)).toBe(true);
    });

    it("flagOnFirstRead reads a function once and a boolean never", () => {
      const read = vi.fn(() => true);
      const flag = flagOnFirstRead(read);
      expect(read).not.toHaveBeenCalled();
      expect(flag()).toBe(true);
      expect(flag()).toBe(true);
      expect(read).toHaveBeenCalledTimes(1);
      expect(flagOnFirstRead(false)()).toBe(false);
    });
  });
});
