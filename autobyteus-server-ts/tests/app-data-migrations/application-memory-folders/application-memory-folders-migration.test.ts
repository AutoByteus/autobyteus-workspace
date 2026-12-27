import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { definitionFolderName } from "../../../src/agent-memory/store/definition-folder-name.js";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import { AppDataMigrationRunner } from "../../../src/app-data-migrations/app-data-migration-runner.js";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationRecordRepositoryLike,
  AppDataMigrationRecordSnapshot,
} from "../../../src/app-data-migrations/domain/app-data-migration-types.js";
import {
  APPLICATION_MEMORY_FOLDERS_MIGRATION_ID,
  ApplicationMemoryFoldersMigration,
} from "../../../src/app-data-migrations/migrations/application-memory-folders/application-memory-folders-migration.js";
import {
  APPLICATION_MEMORY_FOLDERS_PREDECESSORS,
  APPLICATION_MEMORY_FOLDERS_PREREQUISITES,
  APPLICATION_MEMORY_FOLDERS_RUN_AGAIN,
} from "../../../src/app-data-migrations/migrations/application-memory-folders/application-memory-folders-predecessors.js";
import {
  buildCanonicalApplicationId,
  buildCanonicalApplicationOwnedAgentId,
  buildCanonicalApplicationOwnedTeamId,
} from "../../../src/application-bundles/utils/application-bundle-identity.js";

/**
 * `20261227_application_memory_folders` (autobyteus-978, AC-011, AC-012) on made-up data roots only: the shapes F-1 to
 * F-12 of the ticket's inventory. Never user data.
 */
const BRIEF = buildCanonicalApplicationId("studio-package", "brief-studio");
const RADAR = buildCanonicalApplicationId("studio-package", "lead-radar");
const GONE = buildCanonicalApplicationId("gone-package", "proofline");
const BRIEF_AGENT = buildCanonicalApplicationOwnedAgentId("studio-package", "brief-studio", "researcher");
const RADAR_TEAM = buildCanonicalApplicationOwnedTeamId("studio-package", "lead-radar", "crew");
const RADAR_WORKER = buildTeamLocalAgentDefinitionId(RADAR_TEAM, "worker");
/** Long enough that its folder name is shortened, as an application of a local package's is. */
const LONG_PACKAGE = `application-local:${encodeURIComponent(`/made/up/${"a-long-folder-name/".repeat(8)}brief-studio/dist`)}`;
const LONG = buildCanonicalApplicationId(LONG_PACKAGE, "brief-studio");
const longAgent = (name: string) => buildTeamLocalAgentDefinitionId(buildCanonicalApplicationOwnedTeamId(LONG_PACKAGE, "brief-studio", "team"), name);

let appDataDir: string;
let memoryDir: string;
const memory = (...parts: string[]) => path.join(memoryDir, ...parts);
const apps = (...parts: string[]) => path.join(appDataDir, "applications", ...parts);
const appMemory = (folder: string, ...parts: string[]) => apps(folder, "memory", ...parts);
const isThere = (target: string) => fs.existsSync(target);

const write = (file: string, content: string): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};
const agentRun = (runDir: string, runId: string, agentDefinitionId: string, applicationId: string | null = null): void => {
  write(path.join(runDir, "run_metadata.json"), JSON.stringify({ runId, agentDefinitionId, memoryDir: runDir,
    ...(applicationId ? { applicationExecutionContext: { applicationId, launchSource: "application" } } : {}) }));
  write(path.join(runDir, "raw_traces_active.jsonl"), `{"run":"${runId}"}\n`);
};
const teamRun = (runDir: string, runId: string, teamDefinitionId: string, memberDefinitionId: string, applicationId: string | null = null): void => {
  write(path.join(runDir, "team_run_execution_tree.json"), JSON.stringify({ teamRunId: runId,
    rootTeam: { teamDefinitionId, members: [{ kind: "agent", agentDefinitionId: memberDefinitionId, agentRunId: `${runId}-member` }] },
    ...(applicationId ? { applicationBinding: { applicationId, bindingId: "binding-1" } } : {}) }));
  write(path.join(runDir, `${runId}-member`, "raw_traces_active.jsonl"), `{"run":"${runId}"}\n`);
};

/** Every file under a folder with its content, by path. */
const filesUnder = (root: string): Record<string, string> => {
  const files: Record<string, string> = {};
  const walk = (folder: string): void => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const target = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(target);
      else files[path.relative(root, target).split(path.sep).join("/")] = fs.readFileSync(target, "utf-8");
    }
  };
  if (fs.existsSync(root)) walk(root);
  return files;
};
/** Everything the migration may move or must keep; record A is checked by its rows. */
const allMemory = () => Object.fromEntries(Object.entries(filesUnder(appDataDir)).filter(([file]) => !file.startsWith("applications/_global/")));

const recordRow = (applicationId: string, folderName: string): void => {
  const file = apps("_global", "db", "orchestration.sqlite");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec("CREATE TABLE IF NOT EXISTS __autobyteus_application_folders (application_id TEXT PRIMARY KEY, folder_name TEXT NOT NULL UNIQUE)");
    db.prepare("INSERT INTO __autobyteus_application_folders VALUES (?, ?)").run(applicationId, folderName);
  } finally {
    db.close();
  }
};
const recordRows = (): Record<string, string> => {
  const file = apps("_global", "db", "orchestration.sqlite");
  if (!fs.existsSync(file)) return {};
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return Object.fromEntries((db.prepare("SELECT application_id, folder_name FROM __autobyteus_application_folders").all() as
      Array<{ application_id: string; folder_name: string }>).map((row) => [row.application_id, row.folder_name]));
  } finally {
    db.close();
  }
};

const changed = vi.fn();
const migrate = () => new ApplicationMemoryFoldersMigration(appDataDir, memoryDir, { memoryHomesChanged: changed }).execute();
const warned = (result: Awaited<ReturnType<typeof migrate>>) =>
  result.summary.details.filter((detail) => detail.status === "SKIPPED").map((detail) => detail.itemId).sort();

beforeEach(() => {
  appDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "application-memory-folders-"));
  memoryDir = path.join(appDataDir, "memory");
  changed.mockClear();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(appDataDir, { recursive: true, force: true });
});

describe("runs move to the memory folder of the application that has them", () => {
  beforeEach(() => {
    recordRow(BRIEF, "brief-studio");
    recordRow(RADAR, "lead-radar");
  });

  it("moves an application's Agent and Team runs with every file unchanged (F-1, F-2)", async () => {
    agentRun(memory("agents", "app-agent-run"), "app-agent-run", BRIEF_AGENT, BRIEF);
    write(memory("agents", "app-agent-run", "context_files", "brief.pdf"), "made-up attachment\n");
    teamRun(memory("agent_teams", "app-team-run"), "app-team-run", RADAR_TEAM, RADAR_WORKER, RADAR);
    const agentFiles = filesUnder(memory("agents", "app-agent-run"));
    const teamFiles = filesUnder(memory("agent_teams", "app-team-run"));

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED");
    expect(result.summary).toMatchObject({ migratedCount: 2, skippedCount: 0, failedCount: 0 });
    expect(filesUnder(appMemory("brief-studio", "agents", "app-agent-run"))).toEqual(agentFiles);
    expect(filesUnder(appMemory("lead-radar", "agent_teams", "app-team-run"))).toEqual(teamFiles);
    expect(isThere(memory("agents", "app-agent-run"))).toBe(false);
    expect(isThere(memory("agent_teams", "app-team-run"))).toBe(false);
    expect(changed).toHaveBeenCalledWith(memoryDir);
  });

  it("moves a run of an application's definition started by hand, and an application's run of a platform agent (F-3, F-4)", async () => {
    agentRun(memory("agents", "owned-agent-by-hand"), "owned-agent-by-hand", BRIEF_AGENT);
    teamRun(memory("agent_teams", "owned-team-by-hand"), "owned-team-by-hand", RADAR_TEAM, RADAR_WORKER);
    agentRun(memory("agents", "shared-agent-for-app"), "shared-agent-for-app", "article-writer", RADAR);
    teamRun(memory("agent_teams", "shared-team-for-app"), "shared-team-for-app", "content-team", "content-editor", BRIEF);

    expect((await migrate()).status).toBe("SUCCEEDED");

    expect(isThere(appMemory("brief-studio", "agents", "owned-agent-by-hand"))).toBe(true);
    expect(isThere(appMemory("lead-radar", "agent_teams", "owned-team-by-hand"))).toBe(true);
    expect(isThere(appMemory("lead-radar", "agents", "shared-agent-for-app"))).toBe(true);
    expect(isThere(appMemory("brief-studio", "agent_teams", "shared-team-for-app"))).toBe(true);
  });

  it("gives a removed application without a record a folder of its own, beside one already on disk (F-5)", async () => {
    write(apps("proofline", "db", "app.sqlite"), "another application's data\n");
    agentRun(memory("agents", "removed-app-run"), "removed-app-run", "article-writer", GONE);

    expect((await migrate()).status).toBe("SUCCEEDED");

    expect(recordRows()).toEqual({ [BRIEF]: "brief-studio", [RADAR]: "lead-radar", [GONE]: "proofline-2" });
    expect(isThere(appMemory("proofline-2", "agents", "removed-app-run"))).toBe(true);
    expect(isThere(apps("proofline", "memory"))).toBe(false);
  });

  it("leaves platform, Org and delegated runs, the platform's knowledge and runs without a record where they are (F-6, F-7)", async () => {
    agentRun(memory("agents", "platform-run"), "platform-run", "article-writer");
    agentRun(memory("agents", "delegated-run"), "delegated-run", "article-writer");
    write(memory("agents", "delegated-run", "context_files", "handed-over.txt"), "attachment\n");
    teamRun(memory("agent_teams", "platform-team"), "platform-team", "content-team", "content-editor");
    write(memory("agent_orgs", "org-run", "org_run_metadata.json"), "{}\n");
    write(memory("agent_orgs", "org-run", "unit-run", "raw_traces_active.jsonl"), "{}\n");
    write(memory("semantic", "article-writer", "style.md"), "# Style\n");
    write(memory("semantic-global", "product.md"), "# Product\n");
    write(memory("episodic", "article-writer", "catalog.md"), "# Catalog\n");
    write(memory("episodic", "index.md"), "# Index\n");
    write(memory("agents", "no-record", "raw_traces_active.jsonl"), "{}\n");
    const before = allMemory();

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED");
    expect(result.summary).toMatchObject({ scannedCount: 0, migratedCount: 0 });
    expect(allMemory()).toEqual(before);
    expect(recordRows()).toEqual({ [BRIEF]: "brief-studio", [RADAR]: "lead-radar" });
  });

  it("leaves a run whose record cannot be read, with a warning, and moves the others (F-7, DESIGN.md rule 7)", async () => {
    write(memory("agents", "broken", "run_metadata.json"), "{ not json");
    write(memory("agent_teams", "nameless", "team_run_execution_tree.json"), "{}");
    agentRun(memory("agents", "app-agent-run"), "app-agent-run", BRIEF_AGENT, BRIEF);

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(warned(result)).toEqual(["memory/agent_teams/nameless", "memory/agents/broken"]);
    expect(isThere(memory("agents", "broken", "run_metadata.json"))).toBe(true);
    expect(isThere(appMemory("brief-studio", "agents", "app-agent-run"))).toBe(true);
  });
});

describe("then each application agent's knowledge and episodic folder moves", () => {
  beforeEach(() => {
    recordRow(BRIEF, "brief-studio");
    recordRow(RADAR, "lead-radar");
  });

  it("moves the folders an application's definition ID names, full or shortened (F-8, F-9)", async () => {
    recordRow(LONG, "local-brief-studio");
    const shortened = definitionFolderName(longAgent("researcher"));
    expect(shortened).toContain("#");
    agentRun(memory("agents", "long-run"), "long-run", longAgent("researcher"));
    write(memory("semantic", definitionFolderName(BRIEF_AGENT), "sources.md"), "# Sources\n");
    write(memory("episodic", definitionFolderName(BRIEF_AGENT), "catalog.md"), "# Catalog\n");
    write(memory("semantic", definitionFolderName(RADAR_WORKER), "leads.md"), "# Leads\n");
    write(memory("semantic", shortened, "notes.md"), "# Notes\n");
    write(memory("episodic", shortened, "catalog.md"), "# Catalog\n");

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED");
    expect(filesUnder(appMemory("brief-studio", "semantic"))).toEqual({ [`${definitionFolderName(BRIEF_AGENT)}/sources.md`]: "# Sources\n" });
    expect(isThere(appMemory("brief-studio", "episodic", definitionFolderName(BRIEF_AGENT), "catalog.md"))).toBe(true);
    expect(isThere(appMemory("lead-radar", "semantic", definitionFolderName(RADAR_WORKER), "leads.md"))).toBe(true);
    expect(isThere(appMemory("local-brief-studio", "semantic", shortened, "notes.md"))).toBe(true);
    expect(isThere(appMemory("local-brief-studio", "episodic", shortened, "catalog.md"))).toBe(true);
    expect(filesUnder(memory("semantic"))).toEqual({});
  });

  it("leaves a shortened name no run record explains, with a warning, and says nothing of the platform's (F-10)", async () => {
    const unexplained = definitionFolderName(longAgent("never-ran"));
    const platform = definitionFolderName(`platform-${"long".repeat(80)}`);
    write(memory("semantic", unexplained, "notes.md"), "# Notes\n");
    write(memory("semantic", platform, "notes.md"), "# Notes\n");
    const before = allMemory();

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(warned(result)).toEqual([`memory/semantic/${unexplained}`]);
    expect(allMemory()).toEqual(before);
  });

  it("tells apart two local applications whose folder names begin alike, one removed and without a record (F-11)", async () => {
    const packageOf = (app: string) => `application-local:${encodeURIComponent(`/made/up/${"a-long-folder-name/".repeat(8)}${app}/dist`)}`;
    const agentOf = (app: string) => buildTeamLocalAgentDefinitionId(buildCanonicalApplicationOwnedTeamId(packageOf(app), app, "team"), "researcher");
    const [first, second] = [definitionFolderName(agentOf("alpha-studio")), definitionFolderName(agentOf("omega-studio"))];
    expect(first.slice(0, 120)).toBe(second.slice(0, 120));
    recordRow(buildCanonicalApplicationId(packageOf("alpha-studio"), "alpha-studio"), "alpha-studio");
    agentRun(memory("agents", "alpha-run"), "alpha-run", agentOf("alpha-studio"));
    agentRun(memory("agents", "omega-run"), "omega-run", agentOf("omega-studio"));
    write(memory("semantic", first, "alpha.md"), "alpha\n");
    write(memory("semantic", second, "omega.md"), "omega\n");

    expect((await migrate()).status).toBe("SUCCEEDED");

    expect(filesUnder(appMemory("alpha-studio", "semantic"))).toEqual({ [`${first}/alpha.md`]: "alpha\n" });
    expect(filesUnder(appMemory("omega-studio", "semantic"))).toEqual({ [`${second}/omega.md`]: "omega\n" });
  });

  it("explains a shortened name after an attempt that ended with the runs already moved (F-12)", async () => {
    recordRow(LONG, "local-brief-studio");
    const shortened = definitionFolderName(longAgent("researcher"));
    agentRun(appMemory("local-brief-studio", "agents", "long-run"), "long-run", longAgent("researcher"));
    write(memory("semantic", shortened, "notes.md"), "# Notes\n");

    expect((await migrate()).status).toBe("SUCCEEDED");

    expect(isThere(appMemory("local-brief-studio", "semantic", shortened, "notes.md"))).toBe(true);
  });
});

describe("running again", () => {
  const researcher = definitionFolderName(BRIEF_AGENT);
  beforeEach(() => recordRow(BRIEF, "brief-studio"));

  it("changes nothing the second time", async () => {
    agentRun(memory("agents", "app-agent-run"), "app-agent-run", BRIEF_AGENT, BRIEF);
    agentRun(memory("agents", "platform-run"), "platform-run", "article-writer");
    write(memory("semantic", researcher, "sources.md"), "# Sources\n");
    await migrate();
    const after = allMemory();

    const again = await migrate();

    expect(again.status).toBe("SUCCEEDED");
    expect(again.summary).toMatchObject({ scannedCount: 0, migratedCount: 0 });
    expect(allMemory()).toEqual(after);
  });

  it("fails the attempt for a folder that cannot be renamed, moves the others, and the next one joins what a run made since", async () => {
    agentRun(memory("agents", "app-agent-run"), "app-agent-run", BRIEF_AGENT, BRIEF);
    write(memory("semantic", researcher, "sources.md"), "released\n");
    write(memory("semantic", researcher, "topics", "ai.md"), "released topic\n");
    write(memory("episodic", researcher, "catalog.md"), "old catalog\n");
    const rename = fs.renameSync.bind(fs);
    const failing = vi.spyOn(fs, "renameSync").mockImplementation((source, target) => {
      if (String(source).includes(`${path.sep}semantic${path.sep}`) || String(source).includes(`${path.sep}episodic${path.sep}`)) {
        throw Object.assign(new Error("EPERM: operation not permitted"), { code: "EPERM" });
      }
      rename(source, target);
    });

    const first = await migrate();

    expect(first.status).toBe("FAILED");
    expect(first.summary).toMatchObject({ migratedCount: 1, failedCount: 2 });
    expect(first.errorMessage).toContain("2 memory folder(s) could not be moved");
    expect(isThere(memory("semantic", researcher, "sources.md"))).toBe(true);
    expect(changed).toHaveBeenCalledWith(memoryDir);
    failing.mockRestore();
    // A run since then: the application has its own folders already.
    write(appMemory("brief-studio", "semantic", researcher, "sources.md"), "new\n");
    write(appMemory("brief-studio", "semantic", researcher, "topics", "web.md"), "new topic\n");
    write(appMemory("brief-studio", "episodic", researcher, "catalog.md"), "new catalog\n");

    const second = await migrate();

    expect(second.status).toBe("SUCCEEDED");
    expect(filesUnder(appMemory("brief-studio", "semantic", researcher))).toEqual({
      "sources.md": "new\n", "sources-2.md": "released\n", "topics/web.md": "new topic\n", "topics/ai.md": "released topic\n",
    });
    expect(filesUnder(appMemory("brief-studio", "episodic", researcher))).toEqual({ "catalog.md": "new catalog\n" });
    expect(isThere(memory("semantic", researcher))).toBe(false);
    expect(isThere(memory("episodic", researcher))).toBe(false);
  });

  it("leaves what it would have to overwrite or delete, with a warning", async () => {
    agentRun(memory("agents", "same-run"), "same-run", BRIEF_AGENT, BRIEF);
    agentRun(appMemory("brief-studio", "agents", "same-run"), "same-run", BRIEF_AGENT, BRIEF);
    write(memory("episodic", researcher, "notes.md"), "not a catalog\n");
    write(appMemory("brief-studio", "episodic", researcher, "catalog.md"), "catalog\n");
    const before = allMemory();

    const result = await migrate();

    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(warned(result)).toEqual([`memory/agents/same-run`, `memory/episodic/${researcher}`]);
    expect(allMemory()).toEqual(before);
  });
});

describe("its place in the registry", () => {
  const registry = () => new AppDataMigrationRegistry().listDefinitions();

  it("classifies every earlier migration, and waits for each one that reads or writes run folders", () => {
    const definitions = registry();
    const at = definitions.findIndex((definition) => definition.id === APPLICATION_MEMORY_FOLDERS_MIGRATION_ID);

    expect(Object.keys(APPLICATION_MEMORY_FOLDERS_PREDECESSORS).sort()).toEqual(definitions.slice(0, at).map((each) => each.id).sort());
    expect(definitions[at]).toMatchObject({ requiredOnStartup: true, executionPolicy: "STARTUP_ONLY", holdsBackCapabilities: ["application_memory"] });
    expect(definitions[at]!.prerequisiteMigrationIds).toEqual(APPLICATION_MEMORY_FOLDERS_PREREQUISITES);
    expect(APPLICATION_MEMORY_FOLDERS_PREREQUISITES).toContain("20261204_application_short_folders");
  });

  it("says what a second run of each earlier migration that Settings can run again does after the move (D-8)", () => {
    const runnableAgain = registry()
      .filter((definition) => (definition.executionPolicy ?? "ANYTIME") === "ANYTIME"
        && APPLICATION_MEMORY_FOLDERS_PREDECESSORS[definition.id] === "run-folders")
      .map((definition) => definition.id);

    expect(Object.keys(APPLICATION_MEMORY_FOLDERS_RUN_AGAIN).sort()).toEqual(runnableAgain.sort());
  });

  it("moves nothing while a prerequisite has not succeeded, and the capability stays off (AC-012)", async () => {
    agentRun(memory("agents", "app-agent-run"), "app-agent-run", BRIEF_AGENT, BRIEF);
    const records = new Map<string, AppDataMigrationRecordSnapshot>();
    const save = (input: { migrationId: string; displayName: string } & Partial<AppDataMigrationRecordSnapshot>) => {
      const record = { attempts: 1, startedAt: new Date(), completedAt: null, summary: null, errorMessage: null, logPath: null,
        ...records.get(input.migrationId), ...input } as AppDataMigrationRecordSnapshot;
      records.set(record.migrationId, record);
      return record;
    };
    const repository: AppDataMigrationRecordRepositoryLike = {
      getRecord: async (id) => records.get(id) ?? null,
      listRecords: async () => [...records.values()],
      markRunning: async (input) => save({ ...input, status: "RUNNING" }),
      complete: async (input) => save(input),
      markFailed: async (input) => save({ ...input, status: "FAILED" }),
    };
    let prerequisiteStatus: "FAILED" | "SUCCEEDED" = "FAILED";
    const prerequisites: AppDataMigrationDefinition[] = APPLICATION_MEMORY_FOLDERS_PREREQUISITES.map((id, index) => ({
      id, displayName: id, description: id, requiredOnStartup: true,
      execute: async () => ({ status: index === 0 ? prerequisiteStatus : "SUCCEEDED",
        summary: { scannedCount: 0, migratedCount: 0, skippedCount: 0, failedCount: 0, details: [] } }),
    }));
    const runner = () => new AppDataMigrationRunner(new AppDataMigrationRegistry([
      ...prerequisites, new ApplicationMemoryFoldersMigration(appDataDir, memoryDir, { memoryHomesChanged: changed }),
    ]), repository, { logsDir: path.join(appDataDir, "logs") });

    const held = (await runner().runPending()).at(-1)!;

    expect(held.status).toBe("NOT_RUN");
    expect(held.errorMessage).toContain(APPLICATION_MEMORY_FOLDERS_PREREQUISITES[0]);
    expect(isThere(memory("agents", "app-agent-run"))).toBe(true);
    expect((await runner().capabilityReadiness()).application_memory).toBe(false);

    prerequisiteStatus = "SUCCEEDED";
    expect((await runner().runPending()).at(-1)!.status).toBe("SUCCEEDED");
    expect(isThere(appMemory("brief-studio", "agents", "app-agent-run"))).toBe(true);
    expect((await runner().capabilityReadiness()).application_memory).toBe(true);
  });
});
