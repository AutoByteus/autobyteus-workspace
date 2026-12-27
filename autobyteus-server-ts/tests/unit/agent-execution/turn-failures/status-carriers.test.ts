import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AgentMemoryLocationService } from "../../../../src/agent-memory/services/agent-memory-location-service.js";
import { AgentRunMemoryLocator } from "../../../../src/agent-collaboration/execution/services/agent-run-memory-locator.js";
import { AgentRunStatusProjectionService } from "../../../../src/agent-execution/services/agent-run-status-projection-service.js";
import { buildAgentStatusPayload } from "../../../../src/agent-execution/domain/agent-status-payload.js";
import { TeamExecutionIndex } from "../../../../src/agent-team-execution/services/team-execution-index.js";
import { storedTeamPackageSnapshot } from "../../../../src/services/agent-streaming/stored-team-package-snapshot.js";
import { validateTeamRunExecutionTreePayload } from "../../../../src/run-history/store/team-run-execution-tree-schema.js";
import { RunTraceFixture } from "../../../helpers/turn-failure-fakes.js";

// autobyteus-83 REQ-004 / SR-006: a status of an agent that is not live says, beside `offline`, whether its latest failure
// is still open in its raw traces (SR-009). These are the producers that read the folder.

/** A failed first turn in the folder's traces: the run's latest turn failed. */
const writeOpenFailure = (dir: string) => new RunTraceFixture("status-carriers-run-", dir).user("turn-1").failure("turn-1", { errorKind: null });

describe("status carriers that read a run's folder", () => {
  const roots: string[] = [];
  const tempRoot = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "status-carriers-")); roots.push(dir); return dir; };
  afterEach(() => { for (const dir of roots.splice(0)) fs.rmSync(dir, { recursive: true, force: true }); });
  const folderWithFailure = (open: boolean) => {
    const dir = tempRoot();
    if (open) writeOpenFailure(dir);
    return dir;
  };

  describe("a stopped run's status projection (standalone run lists and the stream's connect status)", () => {
    const service = (memoryDirs: Record<string, string>, metadata: (runId: string) => unknown = () => null) => new AgentRunStatusProjectionService({
      agentRunManager: { getActiveRun: () => null } as never,
      overlayStore: { getOverlay: () => null } as never,
      commandRegistry: { getPresentedOutstandingRecord: () => null } as never,
      metadataService: { readMetadata: async (runId: string) => metadata(runId) } as never,
      memoryDirOf: (runId) => memoryDirs[runId] ?? path.join(tempRoot(), "none"),
    });

    it("the synchronous catalog list reads the run's folder: offline, not active, failure open", () => {
      const projection = service({ "run-failed": folderWithFailure(true), "run-ok": folderWithFailure(false) });
      expect(projection.getCatalogListStatusProjection("run-failed")).toMatchObject({ status: "offline", isActive: false,
        statusPayload: { status: "offline", last_turn_failed: true } });
      expect(projection.getCatalogListStatusProjection("run-ok").statusPayload.last_turn_failed).toBe(false);
    });

    it("a stored run reads the folder it is in, not a path its metadata holds; a missing or never-started run reads no failure", async () => {
      const folder = folderWithFailure(true);
      // A record written before its folder was moved names the old place (autobyteus-978).
      const stale = path.join(tempRoot(), "moved-away");
      const projection = service({ "run-stored": folder, "run-prepared": folder }, (runId) => runId === "run-stored" ? { memoryDir: stale, startedAt: "t" }
        : runId === "run-prepared" ? { memoryDir: stale, preparedAt: "t" } : null);
      expect((await projection.getRunStatusProjection("run-stored")).statusPayload).toMatchObject({ status: "offline", last_turn_failed: true });
      expect((await projection.getRunStatusProjection("run-prepared")).statusPayload.last_turn_failed).toBe(false);
      expect((await projection.getRunStatusProjection("run-missing")).statusPayload.last_turn_failed).toBe(false);
    });
  });

  describe("a stopped Team's stored snapshot", () => {
    const tree = validateTeamRunExecutionTreePayload(JSON.parse(fs.readFileSync(
      path.resolve(__dirname, "../../../fixtures/org-container-contract/team-unit-tree.json"), "utf8")), "set_team_1");

    it("each member is offline, and the one whose folder holds an open failure says so", () => {
      const memoryDir = tempRoot();
      const locator = new AgentRunMemoryLocator({ memoryDir });
      const index = new TeamExecutionIndex(tree);
      const [first, second] = index.listAgentExecutions();
      const firstDir = locator.getMemoryDir(index.getMemoryPlacementForAgent(first!.agentRunId), first!.agentRunId);
      fs.mkdirSync(firstDir, { recursive: true });
      writeOpenFailure(firstDir);

      const { statuses } = storedTeamPackageSnapshot(tree, locator);
      expect(statuses.map((status) => [status.execution.agentRunId, status.details.status, status.details.lastTurnFailed])).toEqual([
        [first!.agentRunId, "offline", true], [second!.agentRunId, "offline", false]]);
    });
  });

  describe("the memory location service's root lookups", () => {
    it("a standalone run's folder is its own, and a root with no such agent has none", async () => {
      const memoryDir = tempRoot();
      const locations = new AgentMemoryLocationService({ memoryDir });
      const dir = await locations.resolveRootAgentMemoryDir({ kind: "agent", runId: "run-1" }, "run-1");
      expect(dir).toBe(path.join(memoryDir, "agents", "run-1"));
      expect([...(await locations.listRootAgentMemoryDirs({ kind: "agent", runId: "run-1" }))]).toEqual([["run-1", dir]]);
      expect(await locations.resolveRootAgentMemoryDir({ kind: "agent_team", runId: "no-such-team" }, "agent-x")).toBeNull();
      expect([...(await locations.listRootAgentMemoryDirs({ kind: "agent_team", runId: "no-such-team" }))]).toEqual([]);
    });
  });

  it("a status payload says whether the latest failure is open: required by every producer", () => {
    expect(buildAgentStatusPayload({ status: "offline", backgroundTasksRunning: 0, lastTurnFailed: true })).toMatchObject({ status: "offline", last_turn_failed: true });
    expect(buildAgentStatusPayload({ status: "idle", backgroundTasksRunning: 0, lastTurnFailed: false })).toMatchObject({ status: "idle", last_turn_failed: false });
  });
});
