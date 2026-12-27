import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ApplicationMemoryFoldersMigration } from "../../../src/app-data-migrations/migrations/application-memory-folders/application-memory-folders-migration.js";
import { memoryHomesChanged } from "../../../src/agent-memory/store/memory-homes.js";
import { buildCanonicalApplicationId } from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { memorySyncFoldersOf } from "../../../src/compositions/application-memory-composition.js";
import { LocalMemoryExportScanner } from "../../../src/memory-sync/source/local-memory-export-scanner.js";

/**
 * Memory Sync copies an application's memory as before it moved (autobyteus-978 AC-010): the same kind and relative
 * path for every file, so a hub holds one copy.
 */
const APPLICATION = buildCanonicalApplicationId("studio-package", "brief-studio");

describe("LocalMemoryExportScanner: applications' memory homes", () => {
  const dirs: string[] = [];
  afterEach(async () => { await Promise.all(dirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });
  const write = async (file: string, content: string) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content);
  };

  it("lists the same files by kind and relative path before and after the application's memory moves", async () => {
    const data = await fs.mkdtemp(path.join(os.tmpdir(), "memory-sync-homes-"));
    dirs.push(data);
    const memoryDir = path.join(data, "memory");
    const started = { applicationExecutionContext: { applicationId: APPLICATION } };
    await write(path.join(memoryDir, "agents", "app_run", "run_metadata.json"), JSON.stringify({ runId: "app_run", agentDefinitionId: "writer", ...started }));
    await write(path.join(memoryDir, "agents", "app_run", "raw_traces_active.jsonl"), "{}\n");
    await write(path.join(memoryDir, "agents", "by_hand", "run_metadata.json"), JSON.stringify({ runId: "by_hand", agentDefinitionId: "writer" }));
    await write(path.join(memoryDir, "agent_teams", "app_team", "team_run_execution_tree.json"),
      JSON.stringify({ rootTeam: { teamDefinitionId: "content" }, applicationBinding: { applicationId: APPLICATION } }));
    await write(path.join(memoryDir, "agent_teams", "app_team", "member", "raw_traces_active.jsonl"), "{}\n");
    const scan = async () => (await new LocalMemoryExportScanner(memorySyncFoldersOf(memoryDir)).scan()).files;
    const listed = (files: Awaited<ReturnType<typeof scan>>) => files.map((file) => [file.kind, file.relativePath, file.size, file.mtimeMs]);

    const before = await scan();
    const migration = new ApplicationMemoryFoldersMigration(data, memoryDir, { memoryHomesChanged });
    expect((await migration.execute()).status).toBe("SUCCEEDED");
    const after = await scan();

    expect(listed(after)).toEqual(listed(before));
    expect(before.map((file) => `${file.kind}/${file.relativePath}`)).toContain("agent_teams/app_team/member/raw_traces_active.jsonl");
    expect(after.filter((file) => file.absolutePath.startsWith(path.join(data, "applications"))).map((file) => file.relativePath).sort())
      .toEqual(["app_run/raw_traces_active.jsonl", "app_run/run_metadata.json", "app_team/member/raw_traces_active.jsonl", "app_team/team_run_execution_tree.json"]);
  });
});
