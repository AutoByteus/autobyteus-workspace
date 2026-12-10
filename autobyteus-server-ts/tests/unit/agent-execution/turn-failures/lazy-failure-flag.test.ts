import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunMemoryLocator } from "../../../../src/agent-collaboration/execution/services/agent-run-memory-locator.js";
import { createCollaborationAgentStatusSnapshot } from "../../../../src/agent-collaboration/execution/domain/collaboration-agent-execution-event.js";
import { createTeamAgentStatusDetails } from "../../../../src/agent-team-execution/domain/team-agent-status.js";
import { teamLeafAgentStatusSnapshots } from "../../../../src/agent-team-execution/domain/team-leaf-agent-statuses.js";
import { memberMemoryDirOf, restingMemoryDirOf } from "../../../../src/agent-team-execution/domain/team-member-memory-dirs.js";
import { TeamExecutionIndex } from "../../../../src/agent-team-execution/services/team-execution-index.js";
import { flagOnFirstRead, turnFailuresFilePath } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";
import { validateTeamRunExecutionTreePayload } from "../../../../src/run-history/store/team-run-execution-tree-schema.js";

// autobyteus-83, the architecture review's hot-path note: a status is built far more often than one goes to a client (the
// running-agents recorder every 2 s, task control, the liveness readers all read `status` only), so a not-live member's
// failure flag is a file read made when a client path asks for it, once.

describe("flagOnFirstRead", () => {
  it("a value is the value; a function is read on the first ask, once", () => {
    expect(flagOnFirstRead(true)()).toBe(true);
    expect(flagOnFirstRead(false)()).toBe(false);
    const read = vi.fn(() => true);
    const flag = flagOnFirstRead(read);
    expect(read).not.toHaveBeenCalled();
    expect(flag()).toBe(true);
    expect(flag()).toBe(true);
    expect(read).toHaveBeenCalledOnce();
  });
});

describe("a status built with a function reads the flag when it is asked for", () => {
  it("a Team member's status details", () => {
    const read = vi.fn(() => true);
    const details = createTeamAgentStatusDetails({ status: "offline", backgroundTasksRunning: 0, lastTurnFailed: read });
    expect(details.status).toBe("offline");
    expect(read).not.toHaveBeenCalled();
    expect(details.lastTurnFailed).toBe(true);
    expect(details.lastTurnFailed).toBe(true);
    expect(read).toHaveBeenCalledOnce();
  });

  it("a collaboration agent's status snapshot", () => {
    const read = vi.fn(() => false);
    const snapshot = createCollaborationAgentStatusSnapshot({
      execution: { root: { rootSubjectKind: "agent", rootRunId: "run-1" }, memberAddress: "/agent", agentRunId: "run-1" } as never,
      status: "offline", backgroundTasksRunning: 0, lastTurnFailed: read,
    });
    expect(snapshot.details.status).toBe("offline");
    expect(snapshot.statusHint).toBe("IDLE");
    expect(read).not.toHaveBeenCalled();
    expect(snapshot.details.lastTurnFailed).toBe(false);
    expect(read).toHaveBeenCalledOnce();
  });
});

describe("a Team run's dormant members", () => {
  const roots: string[] = [];
  afterEach(() => { for (const dir of roots.splice(0)) fs.rmSync(dir, { recursive: true, force: true }); });

  const treeOf = () => validateTeamRunExecutionTreePayload(JSON.parse(fs.readFileSync(
    path.resolve(__dirname, "../../../fixtures/org-container-contract/team-unit-tree.json"), "utf8")), "set_team_1");

  it("their flag is a file read made when a client path asks for it; liveness readers of the same snapshots never trigger it", () => {
    const memoryDir = fs.mkdtempSync(path.join(os.tmpdir(), "lazy-flag-")); roots.push(memoryDir);
    const locator = new AgentRunMemoryLocator({ memoryDir });
    const index = new TeamExecutionIndex(treeOf());
    const readFile = vi.spyOn(fs, "readFileSync");
    const snapshots = teamLeafAgentStatusSnapshots("set_team_1", [], index, locator);
    // What RunningAgents, task control and the open-work check read: the status.
    expect(snapshots.map((snapshot) => snapshot.details.status)).toEqual(index.listAgentExecutions().map(() => "offline"));
    const afterLiveness = readFile.mock.calls.filter(([file]) => String(file).endsWith("turn_failures.jsonl")).length;
    expect(afterLiveness).toBe(0);
    // What a client path reads: the flag, from each member's own folder.
    const [lead] = index.listAgentExecutions();
    const leadDir = restingMemoryDirOf(index, locator, lead!);
    fs.mkdirSync(leadDir, { recursive: true });
    fs.writeFileSync(turnFailuresFilePath(leadDir), `${JSON.stringify({ record: "failure", turnId: "t1", occurredAt: "2026-12-09T13:05:25.120Z", code: "X", message: "m",
      errorKind: null, runtimeKind: "autobyteus", llmModelIdentifier: "m" })}\n`);
    expect(snapshots.map((snapshot) => snapshot.details.lastTurnFailed)).toEqual(index.listAgentExecutions().map((_, at) => at === 0));
    expect(readFile.mock.calls.filter(([file]) => String(file).endsWith("turn_failures.jsonl")).length).toBe(index.listAgentExecutions().length);
    readFile.mockRestore();
  });

  it("a member's folder is found from the run's own index and placement; a name the run does not hold has none", () => {
    const memoryDir = fs.mkdtempSync(path.join(os.tmpdir(), "lazy-flag-dirs-")); roots.push(memoryDir);
    const locator = new AgentRunMemoryLocator({ memoryDir });
    const index = new TeamExecutionIndex(treeOf());
    const [lead] = index.listAgentExecutions();
    expect(memberMemoryDirOf(index, locator, lead!.agentRunId)).toBe(restingMemoryDirOf(index, locator, lead!));
    expect(memberMemoryDirOf(index, locator, "nobody")).toBeNull();
  });
});
