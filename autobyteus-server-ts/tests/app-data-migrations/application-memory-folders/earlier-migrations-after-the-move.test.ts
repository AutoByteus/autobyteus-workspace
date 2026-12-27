import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import { APPLICATION_MEMORY_FOLDERS_RUN_AGAIN } from "../../../src/app-data-migrations/migrations/application-memory-folders/application-memory-folders-predecessors.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";

/**
 * autobyteus-978, D-8: every earlier migration that Settings can run again is run after an application's runs have moved.
 * It changes no file in the application's memory, and the two history index migrations keep the rows of the moved runs.
 * Made-up data.
 */
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "after-application-memory-"));
appConfigProvider.initialize({ appDataDir: dataDir });
const memoryDir = appConfigProvider.config.getMemoryDir();
const appMemory = path.join(dataDir, "applications", "brief-studio", "memory");

const put = (file: string, value: unknown): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`);
};
const agentRun = (home: string, runId: string): void => {
  put(path.join(home, "agents", runId, "run_metadata.json"), { runId, agentDefinitionId: "writer", workspaceRootPath: "/work/space",
    llmModelIdentifier: "model", runtimeKind: "autobyteus", createdAt: "2026-12-01T10:00:00.000Z" });
  put(path.join(home, "agents", runId, "raw_traces_active.jsonl"), "{}\n");
};
const teamRun = (home: string, teamRunId: string): void => {
  put(path.join(home, "agent_teams", teamRunId, "team_run_execution_tree.json"), { createdAt: "2026-12-01T10:00:00.000Z", archivedAt: null,
    rootTeam: { teamDefinitionId: "content", teamDefinitionName: "Content", defaultLaunchConfiguration: { workspaceRootPath: "/work/space" } } });
  put(path.join(home, "agent_teams", teamRunId, "member", "raw_traces_active.jsonl"), "{}\n");
};
const agentRow = (runId: string) => ({ runId, agentDefinitionId: "writer", agentName: "Writer", workspaceRootPath: "/work/space",
  summary: `Summary of ${runId}`, createdAt: "2026-12-01T10:00:00.000Z", archivedAt: null, terminatedAt: null });
const teamRow = (teamRunId: string) => ({ teamRunId, teamDefinitionId: "content", teamDefinitionName: "Content", workspaceRootPath: "/work/space",
  summary: `Summary of ${teamRunId}`, createdAt: "2026-12-01T10:00:00.000Z", archivedAt: null, terminatedAt: null });
const index = (name: string) => JSON.parse(fs.readFileSync(path.join(memoryDir, name), "utf-8")) as Array<Record<string, unknown>>;

const filesUnder = (root: string): Record<string, string> => Object.fromEntries(
  fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => {
    const file = path.join(entry.parentPath, entry.name);
    return [path.relative(root, file), `${fs.statSync(file).mtimeMs}:${fs.readFileSync(file, "utf-8")}`];
  }).sort(([a], [b]) => a!.localeCompare(b!)));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  fs.rmSync(memoryDir, { recursive: true, force: true });
  fs.rmSync(path.join(dataDir, "applications"), { recursive: true, force: true });
  agentRun(memoryDir, "platform_run");
  teamRun(memoryDir, "platform_team");
  agentRun(appMemory, "app_run");
  teamRun(appMemory, "app_team");
  put(path.join(memoryDir, "run_history_index.json"), [agentRow("platform_run"), agentRow("app_run")]);
  put(path.join(memoryDir, "team_run_history_index.json"), [teamRow("platform_team"), teamRow("app_team")]);
});
afterAll(() => {
  vi.restoreAllMocks();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

const run = async (migrationId: string) => new AppDataMigrationRegistry().getDefinition(migrationId)!.execute();

describe("earlier migrations run again after the move", () => {
  it.each(Object.keys(APPLICATION_MEMORY_FOLDERS_RUN_AGAIN))("%s changes no file in an application's memory", async (migrationId) => {
    const before = filesUnder(appMemory);

    await run(migrationId);

    expect(filesUnder(appMemory)).toEqual(before);
  });

  it("20260521_run_history_index_v2 keeps the row of a run in an application's memory", async () => {
    await run("20260521_run_history_index_v2");

    expect(index("run_history_index.json").map((row) => row.runId).sort()).toEqual(["app_run", "platform_run"]);
    expect(index("run_history_index.json").find((row) => row.runId === "app_run")).toEqual(agentRow("app_run"));
  });

  it("20260521_team_run_history_index_v2 keeps the row of a team run in an application's memory", async () => {
    await run("20260521_team_run_history_index_v2");

    expect(index("team_run_history_index.json").map((row) => row.teamRunId).sort()).toEqual(["app_team", "platform_team"]);
    expect(index("team_run_history_index.json").find((row) => row.teamRunId === "app_team")).toEqual(teamRow("app_team"));
  });
});
