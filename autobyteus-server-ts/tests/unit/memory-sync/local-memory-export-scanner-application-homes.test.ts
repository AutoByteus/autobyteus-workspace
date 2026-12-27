import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ApplicationMemoryFoldersMigration } from "../../../src/app-data-migrations/migrations/application-memory-folders/application-memory-folders-migration.js";
import { memoryHomesChanged } from "../../../src/agent-memory/store/memory-homes.js";
import { buildCanonicalApplicationId } from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { memorySyncFoldersOf } from "../../../src/compositions/application-memory-composition.js";
import { LocalMemoryExportScanner } from "../../../src/memory-sync/source/local-memory-export-scanner.js";
import { MemoryFileChangePlanner } from "../../../src/memory-sync/source/memory-file-change-planner.js";
import { toMemorySyncFileKey } from "../../../src/memory-sync/shared/memory-sync-path-policy.js";

/**
 * Memory Sync copies an application's memory as before it moved (autobyteus-978 AC-010): the same kind and relative
 * path for every file, so a hub holds one copy. A file is uploaded again only when the move corrected a path it stores
 * (UC-009): it is longer, its modification time stays.
 */
const APPLICATION = buildCanonicalApplicationId("studio-package", "brief-studio");

describe("LocalMemoryExportScanner: applications' memory homes", () => {
  const dirs: string[] = [];
  afterEach(async () => { await Promise.all(dirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });
  const write = async (file: string, content: string) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content);
  };

  it("lists the same files by kind and relative path before and after the move, and uploads only the corrected ones again", async () => {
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
    const pictureOf = (...run: string[]) => path.join(memoryDir, ...run, "context_files", "picture.png");
    await write(path.join(memoryDir, "agents", "app_run", "working_context_snapshot.json"),
      JSON.stringify({ messages: [{ role: "user", content: "look", image_urls: [pictureOf("agents", "app_run")] }] }));
    await write(path.join(memoryDir, "agent_teams", "app_team", "member", "raw_traces_000001.jsonl"),
      `${JSON.stringify({ media: { images: [pictureOf("agent_teams", "app_team", "member")] } })}\n`);
    const scan = async () => (await new LocalMemoryExportScanner(memorySyncFoldersOf(memoryDir)).scan()).files;
    const listed = (files: Awaited<ReturnType<typeof scan>>) => files.map((file) => [file.kind, file.relativePath, Math.trunc(file.mtimeMs)]);

    const before = await scan();
    const migration = new ApplicationMemoryFoldersMigration(data, memoryDir, { memoryHomesChanged });
    expect((await migration.execute()).status).toBe("SUCCEEDED");
    const after = await scan();

    expect(listed(after)).toEqual(listed(before));
    // What a hub was last sent, as the source's state records it.
    const sent = Object.fromEntries(before.map((file) => [toMemorySyncFileKey(file.kind, file.relativePath), { size: file.size, mtimeMs: file.mtimeMs }]));
    const plan = await new MemoryFileChangePlanner().planChangedFiles(after, { files: sent as never, fileFailures: {} }, "manual", new Date());
    expect(plan.changed.map((file) => `${file.kind}/${file.relativePath}`).sort()).toEqual([
      "agent_teams/app_team/member/raw_traces_000001.jsonl", "agents/app_run/working_context_snapshot.json"]);
    expect(plan.unchangedCount).toBe(after.length - 2);
    expect(before.map((file) => `${file.kind}/${file.relativePath}`)).toContain("agent_teams/app_team/member/raw_traces_active.jsonl");
    expect(after.filter((file) => file.absolutePath.startsWith(path.join(data, "applications"))).map((file) => file.relativePath).sort())
      .toEqual(["app_run/raw_traces_active.jsonl", "app_run/run_metadata.json", "app_run/working_context_snapshot.json",
        "app_team/member/raw_traces_000001.jsonl", "app_team/member/raw_traces_active.jsonl", "app_team/team_run_execution_tree.json"]);
  });
});
