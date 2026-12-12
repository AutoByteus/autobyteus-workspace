import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseTaskExecutionResourceFile, serializeTaskExecutionResourceFile } from "../../../src/projects/stores/task-execution-resource-schema.js";
import { AdHocTasksLayout } from "../../../src/projects/stores/ad-hoc-tasks-layout.js";
import { AdHocTaskStore } from "../../../src/projects/stores/ad-hoc-task-store.js";
import { ProjectStore } from "../../../src/projects/stores/project-store.js";
import { ProjectsLayout } from "../../../src/projects/stores/projects-layout.js";
import { ProjectTaskService } from "../../../src/projects/services/project-task-service.js";
import { TaskExecutionResourceStore } from "../../../src/projects/stores/task-execution-resource-store.js";
import { ProjectTaskContextStore } from "../../../src/projects/context/project-task-context-store.js";
import { ProjectChangePublisher } from "../../../src/projects/changes/project-change-publisher.js";
import { buildTaskRootView, latestAssignedEntry } from "../../../src/projects/services/task-root-view-builder.js";
import { createRootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { taskRunResources } from "../../helpers/task-run-resources.js";
import { runIdentityOf } from "../../../src/agent-collaboration/execution/task/task-execution-resource-port.js";
import { NO_RUN_SIDE_TASK_PORTS } from "../../helpers/explicit-host-collaborators.js";

/** A run that is the top of its own tree, and a worker with no kept address. */
const ownTop = async (execution: Parameters<typeof runIdentityOf>[0]) => runIdentityOf(execution);
const noName = () => null;
/** A worker whose failure is never open: the cases that do not look at failed turns (autobyteus-83). */
const noFailure = () => false;

const hostRoot = createRootExecutionIdentity({ rootSubjectKind: "agent_team", rootRunId: "team-root" });
const stored = (extra: Record<string, unknown> = {}) => ({
  role: "assigned", recipientAddress: "/worker", delegatedFrom: { delegatingRun: { kind: "agent_team", runId: "team-root" }, delegatorAgentRunId: "manager" },
  agentRun: { kind: "agent", agentRunId: "worker" }, linkedAt: "t", start: "started", closedAt: null, ...extra,
});

describe("Task roots: recorded address, reader/writer, and views", () => {
  it("every entry carries its address, on every role, and writes it exactly (contract §3.1, E5)", async () => {
    const helper = { role: "subWork", recipientAddress: "/helper", delegatedFrom: { delegatingRun: { kind: "agent", runId: "r" }, delegatorAgentRunId: "r" }, agentRun: { kind: "agent", agentRunId: "h" }, linkedAt: "t", start: "starting", closedAt: null };
    const file = parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [
      { ...stored({ recipientAddress: "/product_team" }), agentRun: { kind: "team", teamRunId: "team-1", coordinatorAgentRunId: "lead" } }, helper,
    ] }, "t");
    expect(file.executionResources.map((entry) => entry.recipientAddress)).toEqual(["/product_team", "/helper"]);
    expect(serializeTaskExecutionResourceFile(file).agentRunResources.map((entry) => entry.recipientAddress)).toEqual(["/product_team", "/helper"]);
    expect(parseTaskExecutionResourceFile(serializeTaskExecutionResourceFile(file), "t")).toEqual(file);
    // Absent or blank: damage (the migration fills older entries, E5).
    const { recipientAddress: _absent, ...withoutAddress } = helper;
    expect(() => parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [withoutAddress] }, "t")).toThrow("recipientAddress");
    expect(() => parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [stored({ recipientAddress: " " })] }, "t")).toThrow("recipientAddress");
  });

  it("the root is the latest assigned entry; closed or failed roots are offline without asking the root", async () => {
    const file = parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [
      stored({ recipientAddress: "/first", agentRun: { kind: "agent", agentRunId: "first" } }),
      { role: "subWork", recipientAddress: "/worker", delegatedFrom: { delegatingRun: { kind: "agent", runId: "first" }, delegatorAgentRunId: "first" }, agentRun: { kind: "agent", agentRunId: "h" }, linkedAt: "t", start: "started", closedAt: null },
      stored({ recipientAddress: "/second", agentRun: { kind: "agent", agentRunId: "second" }, start: "failed", startError: { code: "NO_MODEL", message: "No model is set." } }),
    ] }, "t");
    const resolve = vi.fn(() => "running" as const);
    const root = latestAssignedEntry(file)!;
    expect((await buildTaskRootView(root, resolve, noFailure, ownTop, noName))).toEqual({ kind: "agent", recipientAddress: "/second", displayName: null, ingressAgentRunId: "second", teamRunId: null,
      delegatingRun: { kind: "agent_team", runId: "team-root" }, topRun: { kind: "agent", runId: "second" }, openTarget: { runKind: "agent", runId: "second", agentRunId: "second" },
      start: "failed", startError: { code: "NO_MODEL", message: "No model is set." }, closed: false, status: "offline", lastTurnFailed: false });
    expect(resolve).not.toHaveBeenCalled();
    expect((await buildTaskRootView({ ...root, start: "started", startError: undefined, closedAt: "x" }, resolve, noFailure, ownTop, noName)).status).toBe("offline");
    expect((await buildTaskRootView({ ...root, start: "started", startError: undefined }, resolve, noFailure, ownTop, noName)).status).toBe("running");
    expect(resolve).toHaveBeenCalledWith({ agentRunId: "second" });
    // Starting: Initializing while its active host has no live run yet; its own status once live;
    // Offline when the host is not active (a start left behind by a stopped root).
    const starting = { ...root, start: "starting" as const, startError: undefined };
    expect((await buildTaskRootView(starting, () => "offline", noFailure, ownTop, noName)).status).toBe("initializing");
    expect((await buildTaskRootView(starting, () => "idle", noFailure, ownTop, noName)).status).toBe("idle");
    expect((await buildTaskRootView(starting, () => null, noFailure, ownTop, noName)).status).toBe("offline");
    expect((await buildTaskRootView({ ...root, start: "started", startError: undefined }, () => null, noFailure, ownTop, noName)).status).toBe("offline");
  });

  it("SR-080: the root names the run whose view lists its row, the top of its tree, from the resolver (required, autobyteus-500 FU-018)", async () => {
    const file = parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [stored()] }, "t");
    const root = latestAssignedEntry(file)!;
    const topOf = vi.fn(async () => createRootExecutionIdentity({ rootSubjectKind: "agent", rootRunId: "manager" }));
    expect((await buildTaskRootView(root, () => "idle", noFailure, topOf, noName))).toMatchObject({ delegatingRun: { kind: "agent_team", runId: "team-root" },
      topRun: { kind: "agent", runId: "manager" } });
    expect(topOf).toHaveBeenCalledWith({ agentRunId: "worker" });
    expect((await buildTaskRootView(root, () => "idle", noFailure, ownTop, noName)).topRun).toEqual({ kind: "agent", runId: "worker" });
  });

  it("SR-086 G-F1: the root opens where its tree's row opens: its agent run; a team at its recorded coordinator, a row error without one; a peer's on its node", async () => {
    const file = parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [stored()] }, "t");
    const agent = latestAssignedEntry(file)!;
    expect((await buildTaskRootView(agent, () => "idle", noFailure, ownTop, noName)).openTarget).toEqual({ runKind: "agent", runId: "worker", agentRunId: "worker" });
    const team = { ...agent, execution: { teamRunId: "squad" }, teamCoordinatorAgentRunId: "squad-lead" } as never;
    expect((await buildTaskRootView(team, () => "idle", noFailure, ownTop, noName)).openTarget).toEqual({ runKind: "agent_team", runId: "squad", agentRunId: "squad-lead" });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect((await buildTaskRootView({ ...(team as object), teamCoordinatorAgentRunId: undefined } as never, () => "idle", noFailure, ownTop, noName)).openTarget).toBeNull();
    warn.mockRestore();
    expect((await buildTaskRootView({ ...agent, nodeId: "beta" }, () => "idle", noFailure, ownTop, noName)).openTarget).toEqual({ runKind: "agent", runId: "worker", agentRunId: "worker", nodeId: "beta" });
  });

  describe("on disk", () => {
    let appData: string, adHocLayout: AdHocTasksLayout, tasks: ProjectTaskService;
    beforeEach(async () => {
      appData = await fs.mkdtemp(path.join(os.tmpdir(), "task-roots-"));
      const layout = new ProjectsLayout(path.join(appData, "projects"));
      adHocLayout = new AdHocTasksLayout(path.join(appData, "ad-hoc-tasks"));
      tasks = new ProjectTaskService({ ...NO_RUN_SIDE_TASK_PORTS, store: new ProjectStore(layout), adHocTasks: new AdHocTaskStore(adHocLayout), contextStore: new ProjectTaskContextStore(layout),
        taskExecutionResources: taskRunResources(new TaskExecutionResourceStore(layout, adHocLayout)),
        changes: new ProjectChangePublisher(), workerStatus: () => "running", workerFailure: noFailure });
      await tasks.load();
    });
    afterEach(async () => { vi.restoreAllMocks(); await fs.rm(appData, { recursive: true, force: true }); });

    it("lists Temp tasks latest change first, each with its root; damaged folders are skipped and logged", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      expect(await tasks.listTasksWithoutProject()).toEqual([]);
      const first = await tasks.linkNewTaskExecution({ role: "assigned", delegatedFrom: { delegatingRun: hostRoot, delegatorAgentRunId: "manager" }, recipientAddress: "/product_team",
        execution: { teamRunId: "team-1" }, teamCoordinatorAgentRunId: "lead", adHocTask: { description: "Design it", referenceFiles: ["/w/brief.md"] } });
      await tasks.markStarted({ teamRunId: "team-1" });
      await new Promise((r) => setTimeout(r, 5));
      const second = await tasks.linkNewTaskExecution({ role: "assigned", delegatedFrom: { delegatingRun: hostRoot, delegatorAgentRunId: "manager" }, recipientAddress: "/writer",
        execution: { agentRunId: "writer" }, adHocTask: { description: "Write it", referenceFiles: [] } });
      await fs.mkdir(path.join(adHocLayout.root, "not-a-task"), { recursive: true });
      const listed = await tasks.listTasksWithoutProject();
      expect(listed.map((task) => task.taskId)).toEqual([second.taskId, first.taskId]);
      expect(listed[1]).toMatchObject({ description: "Design it", status: "TODO", referenceFiles: ["/w/brief.md"], root: {
        kind: "team", recipientAddress: "/product_team", ingressAgentRunId: "lead", teamRunId: "team-1", start: "started", status: "running" } });
      // `starting` reports the worker's live status (Initializing while it activates); not openable on the web.
      expect(listed[0]!.root).toMatchObject({ start: "starting", recipientAddress: "/writer" });
      expect(warn).toHaveBeenCalledWith("AD_HOC_TASK_UNREADABLE", { folder: "not-a-task" });
    });
  });

  // SR-091: the card names the worker as its row and its own view do, with the composition's one name rule.
  it("names the worker by the name resolver the composition binds (its slot), from the address it was delegated to", async () => {
    const entry = latestAssignedEntry(parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [
      stored({ recipientAddress: "/squad/release_writer", agentRun: { kind: "agent", agentRunId: "w" } })] }, "t"))!;
    const nameOf = (address: string | null) => (address ? `slot of ${address}` : null);
    expect((await buildTaskRootView(entry, () => "idle", noFailure, ownTop, nameOf)).displayName).toBe("slot of /squad/release_writer");
    expect((await buildTaskRootView(entry, () => "idle", noFailure, ownTop, noName)).displayName).toBeNull();
  });

  describe("an open failure of the worker (autobyteus-83)", () => {
    const entryOf = (extra: Record<string, unknown> = {}, execution: Record<string, unknown> = { kind: "agent", agentRunId: "worker" }) =>
      latestAssignedEntry(parseTaskExecutionResourceFile({ taskId: "t", agentRunResources: [stored({ agentRun: execution, ...extra })] }, "t"))!;
    const failures = (open: boolean) => vi.fn((_execution: unknown, _ingress: string) => open);

    it("an open Task's worker that is not live reads its failure from its root agent's folder", async () => {
      const failureOf = failures(true);
      const view = await buildTaskRootView(entryOf(), () => null, failureOf, ownTop, noName);
      expect(view).toMatchObject({ status: "offline", lastTurnFailed: true });
      expect(failureOf).toHaveBeenCalledWith({ agentRunId: "worker" }, "worker");
    });

    it("a team's root agent is its coordinator", async () => {
      const failureOf = failures(true);
      const team = entryOf({}, { kind: "team", teamRunId: "squad", coordinatorAgentRunId: "lead" });
      expect(await buildTaskRootView(team, () => null, failureOf, ownTop, noName)).toMatchObject({ status: "offline", lastTurnFailed: true });
      expect(failureOf).toHaveBeenCalledWith({ teamRunId: "squad" }, "lead");
    });

    it("a live worker is never asked: its error is in its status", async () => {
      const failureOf = failures(true);
      for (const live of ["running", "idle", "error", "initializing"] as const) {
        expect((await buildTaskRootView(entryOf(), () => live, failureOf, ownTop, noName)).lastTurnFailed).toBe(false);
      }
      expect(failureOf).not.toHaveBeenCalled();
    });

    it("a closed Task, a start that failed and a peer's run read false without asking (DEC-018)", async () => {
      const failureOf = failures(true);
      expect((await buildTaskRootView(entryOf({ closedAt: "x" }), () => null, failureOf, ownTop, noName)).lastTurnFailed).toBe(false);
      expect((await buildTaskRootView(entryOf({ start: "failed", startError: { code: "NO_MODEL", message: "No model is set." } }), () => null, failureOf, ownTop, noName)).lastTurnFailed).toBe(false);
      expect((await buildTaskRootView(entryOf({ nodeId: "beta" }), () => null, failureOf, ownTop, noName)).lastTurnFailed).toBe(false);
      expect(failureOf).not.toHaveBeenCalled();
    });

    it("a resolver that fails leaves the root readable: the failure reads false and says so", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const broken = () => { throw new Error("unreadable folder"); };
      expect((await buildTaskRootView(entryOf(), () => null, broken, ownTop, noName)).lastTurnFailed).toBe(false);
      expect(warn).toHaveBeenCalledWith("TASK_ROOT_FAILURE_UNAVAILABLE", expect.any(Error));
      warn.mockRestore();
    });
  });
});
