/**
 * Which failed turn a person's Stop ended (autobyteus-959 REQ-005): one small file in the agent's own memory folder. It is
 * written only for a failure that is open when the Stop was accepted, and holds only while that failure stays the open one.
 * Traces and files are real; who the root's agents are is a double.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TurnFailureStops, isTurnFailureStopped } from "../../../../src/agent-execution/turn-failures/turn-failure-stops.js";
import { openTurnFailureOf } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

const NOTE = "stopped_turn_failure.json";
const TEAM = { kind: "agent_team", runId: "team" } as const;

let memory: string;
beforeEach(() => { memory = fs.mkdtempSync(path.join(os.tmpdir(), "turn-failure-stops-")); });
afterEach(() => { vi.restoreAllMocks(); fs.rmSync(memory, { recursive: true, force: true }); });

const agent = (agentRunId: string) => {
  const folder = path.join(memory, agentRunId);
  fs.mkdirSync(folder, { recursive: true });
  return { id: agentRunId, folder, trace: new RunTraceFixture("", folder) };
};
type Agent = ReturnType<typeof agent>;

const stopsOf = (agents: Agent[], whenPersisted: (agentRunId: string) => Promise<void> = async () => undefined) => {
  const agentFoldersOf = vi.fn(async () => new Map(agents.map((one) => [one.id, one.folder])));
  return { stops: new TurnFailureStops({ whenPersisted, agentFoldersOf }), agentFoldersOf };
};

const noteOf = (one: Agent): unknown => fs.existsSync(path.join(one.folder, NOTE))
  ? JSON.parse(fs.readFileSync(path.join(one.folder, NOTE), "utf8")) : null;

/** Whether the run's open failure is one a Stop ended, as the finder asks. */
const stoppedOpenFailure = (one: Agent) => isTurnFailureStopped(one.folder, openTurnFailureOf(one.folder)!.turnId);

describe("TurnFailureStops", () => {
  it("notes, for each agent of the stopped root, the failed turn that was open; none for an agent without one", async () => {
    const failed = agent("failed");
    failed.trace.user("turn-1").failure("turn-1");
    const otherReason = agent("other-reason");
    otherReason.trace.user("turn-1").failure("turn-1", { errorKind: null });
    const answered = agent("answered");
    answered.trace.user("turn-1").assistant("turn-1");
    const neverRan = agent("never-ran");
    const h = stopsOf([failed, otherReason, answered, neverRan]);

    await h.stops.record(TEAM);

    expect(h.agentFoldersOf).toHaveBeenCalledExactlyOnceWith(TEAM);
    expect([failed, otherReason, answered, neverRan].map(noteOf)).toEqual([{ turnId: "turn-1" }, { turnId: "turn-1" }, null, null]);
    expect(stoppedOpenFailure(failed)).toBe(true);
    // Written whole, by a rename: no other file is left.
    expect(fs.readdirSync(failed.folder).filter((name) => name.startsWith(NOTE))).toEqual([NOTE]);
  });

  it("notes only the named agent when one member was stopped", async () => {
    const stopped = agent("stopped");
    stopped.trace.user("turn-1").failure("turn-1");
    const teammate = agent("teammate");
    teammate.trace.user("turn-1").failure("turn-1");

    await stopsOf([stopped, teammate]).stops.record(TEAM, "stopped");

    expect([noteOf(stopped), noteOf(teammate)]).toEqual([{ turnId: "turn-1" }, null]);
    expect(stoppedOpenFailure(teammate)).toBe(false);
  });

  it("holds only for that turn: a later failure is not a stopped one, until a later Stop notes it instead", async () => {
    const one = agent("one");
    one.trace.user("turn-1").failure("turn-1");
    const { stops } = stopsOf([one]);
    await stops.record(TEAM);

    one.trace.user("turn-2").failure("turn-2");

    expect(stoppedOpenFailure(one)).toBe(false);
    await stops.record(TEAM);
    expect(noteOf(one)).toEqual({ turnId: "turn-2" });
    expect(stoppedOpenFailure(one)).toBe(true);
  });

  it("waits for the agent's records before it looks", async () => {
    const one = agent("one");
    one.trace.user("turn-1");
    const { stops } = stopsOf([one], async () => { one.trace.failure("turn-1"); });

    await stops.record(TEAM);

    expect(noteOf(one)).toEqual({ turnId: "turn-1" });
  });

  it("reads a missing or unreadable note as not stopped", () => {
    const one = agent("one");
    expect(isTurnFailureStopped(one.folder, "turn-1")).toBe(false);
    fs.writeFileSync(path.join(one.folder, NOTE), "{ not json");
    expect(isTurnFailureStopped(one.folder, "turn-1")).toBe(false);
  });

  it("logs what it cannot note and never fails the Stop; the other agents are still noted", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const stuck = agent("stuck");
    stuck.trace.user("turn-1").failure("turn-1");
    const fine = agent("fine");
    fine.trace.user("turn-1").failure("turn-1");
    const h = stopsOf([stuck, fine], async (agentRunId) => { if (agentRunId === "stuck") throw new Error("disk full"); });

    await expect(h.stops.record(TEAM)).resolves.toBeUndefined();

    expect([noteOf(stuck), noteOf(fine)]).toEqual([null, { turnId: "turn-1" }]);
    expect(warn).toHaveBeenCalledExactlyOnceWith("Stop of agent run 'stuck': the failed turn it ended could not be noted: Error: disk full");

    h.agentFoldersOf.mockRejectedValueOnce(new Error("tree unreadable"));
    await expect(h.stops.record(TEAM)).resolves.toBeUndefined();
    expect(warn).toHaveBeenLastCalledWith("Stop of agent_team 'team': the failed turns it ended could not be noted: Error: tree unreadable");
  });
});
