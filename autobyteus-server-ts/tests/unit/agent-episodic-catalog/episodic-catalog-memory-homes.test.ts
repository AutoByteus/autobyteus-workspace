import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { DiscoveredRun } from "../../../src/agent-memory/domain/discovered-run.js";
import { memoryHomesOf } from "../../../src/agent-memory/store/memory-homes.js";
import { EpisodicCatalog } from "../../../src/agent-episodic-catalog/services/episodic-catalog.js";

/**
 * One catalog per agent definition in every memory home (autobyteus-978 REQ-005, AC-009): a home's catalog and overview
 * list only its own runs, and the node's readers (the Memory page) see them together.
 */
describe("EpisodicCatalog over the platform's and an application's memory", () => {
  let dataDir: string;
  let memoryDir: string;
  let runs: DiscoveredRun[];
  let catalog: EpisodicCatalog;
  const appMemory = () => path.join(dataDir, "applications", "brief-studio", "memory");
  const read = (home: string, ...parts: string[]) => fs.readFileSync(path.join(home, "episodic", ...parts), "utf-8");
  const headings = (home: string, definitionId: string) => read(home, definitionId, "catalog.md").split("\n").filter((line) => line.startsWith("## "));

  const run = (home: string, runKey: string, agentDefinitionId: string, startedAt: string): DiscoveredRun => {
    const runId = path.basename(runKey);
    const discovered: DiscoveredRun = {
      runKey, runId, memoryDir: path.join(home, "agents", runId), agentName: agentDefinitionId, teamName: null, memberName: null, orgName: null,
      workspace: "/w", runtimeKind: null, subject: { kind: "RUN_FOLDER", runKey }, root: { rootSubjectKind: "agent", rootRunId: runId },
      attribution: { kind: "attributed", agentDefinitionId }, recordedStartAt: startedAt,
    };
    runs.push(discovered);
    return discovered;
  };

  const start = async () => {
    const matching = (root: RootExecutionIdentity) => runs.filter((each) => each.root.rootRunId === root.rootRunId);
    catalog = new EpisodicCatalog({
      homes: memoryHomesOf(memoryDir),
      discovery: { findRuns: async () => [...runs], findRunsOfRoot: async (root) => matching(root), rootOf: async () => null },
      journals: { readJournalSpans: async () => ({ kind: "none" }), onJournalChanged: () => () => undefined },
      tasks: { currentTaskOf: () => null }, quietMs: 10, maxWaitMs: 50,
    });
    catalog.start({ taskTitles: { taskTitleOf: async () => null } });
    await catalog.whenStartPassDone();
  };

  beforeEach(() => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "episodic-homes-"));
    memoryDir = path.join(dataDir, "memory");
    fs.mkdirSync(memoryDir);
    fs.mkdirSync(appMemory(), { recursive: true });
    runs = [];
  });
  afterEach(async () => {
    await catalog.stop();
    vi.restoreAllMocks();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  it("writes each home's catalogs from its own runs, and gives the node's readers both", async () => {
    run(memoryDir, "agents/by_hand", "writer", "2026-11-01T09:00:00Z");
    run(appMemory(), "applications/brief-studio/agents/for_app", "writer", "2026-11-02T09:00:00Z");
    run(appMemory(), "applications/brief-studio/agents/own", "researcher", "2026-11-03T09:00:00Z");

    await start();

    expect(headings(memoryDir, "writer").join("\n")).toContain("by_hand");
    expect(headings(memoryDir, "writer").join("\n")).not.toContain("for_app");
    expect(headings(appMemory(), "writer").join("\n")).toContain("for_app");
    expect(headings(appMemory(), "writer").join("\n")).not.toContain("by_hand");
    expect(fs.existsSync(path.join(memoryDir, "episodic", "researcher"))).toBe(false);
    expect(read(memoryDir, "index.md")).toContain("# Episodic catalogs on this node");
    expect(read(memoryDir, "index.md")).not.toContain("researcher");
    expect(read(appMemory(), "index.md")).toContain("# Episodic catalogs of this application");
    expect(read(appMemory(), "index.md")).toContain("`researcher/catalog.md` · 1 run");
    expect([...catalog.agentDefinitionIds()].sort()).toEqual(["researcher", "writer"]);
    expect(catalog.runsOf("writer").map((entry) => entry.runId).sort()).toEqual(["by_hand", "for_app"]);
  });

  it("takes a deleted run out of its own home's catalog only", async () => {
    run(memoryDir, "agents/by_hand", "writer", "2026-11-01T09:00:00Z");
    const forApp = run(appMemory(), "applications/brief-studio/agents/for_app", "writer", "2026-11-02T09:00:00Z");
    await start();
    const platformCatalog = read(memoryDir, "writer", "catalog.md");

    runs.splice(runs.indexOf(forApp), 1);
    catalog.runDeleted(forApp.root);
    await vi.waitFor(() => expect(headings(appMemory(), "writer")).toEqual([]));

    expect(read(memoryDir, "writer", "catalog.md")).toBe(platformCatalog);
    expect(catalog.runsOf("writer").map((entry) => entry.runId)).toEqual(["by_hand"]);
  });
});
