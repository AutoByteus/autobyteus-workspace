import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WORKING_CONTEXT_MEDIA_FOLDER_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";
import { memorySyncFoldersOf } from "../../../src/compositions/application-memory-composition.js";
import { LocalMemoryExportScanner } from "../../../src/memory-sync/source/local-memory-export-scanner.js";
import { shouldExcludeMemorySyncLeaf } from "../../../src/memory-sync/shared/memory-sync-path-policy.js";

/**
 * anthropic-thinking-prefix-binding AC-007 (REQ-006, DEC-004): the media a native run keeps for its history
 * (`working_context_media/`, screenshots and other pictures the agent looked at) stays on the node: Memory Sync never
 * exports that folder. Today only the paths in the message log sync, never the files; the pinned copies do not change
 * that. The run's own files, its snapshot included, still sync.
 */
const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true }))); });

describe("LocalMemoryExportScanner: working-context media", () => {
  it("names the folder `working_context_media`, the one the native runtime writes", () => {
    expect(WORKING_CONTEXT_MEDIA_FOLDER_NAME).toBe("working_context_media");
  });

  it("excludes the media folder by name, like received_files", () => {
    expect(shouldExcludeMemorySyncLeaf(WORKING_CONTEXT_MEDIA_FOLDER_NAME)).toBe(true);
    expect(shouldExcludeMemorySyncLeaf("received_files")).toBe(true);
    expect(shouldExcludeMemorySyncLeaf("working_context_snapshot.json")).toBe(false);
  });

  it("leaves out every agent's media folder, a standalone run's and a Team member's, and keeps the run's own files", async () => {
    const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "memory-scan-media-"));
    roots.push(memoryDir);
    const write = async (relative: string) => {
      const file = path.join(memoryDir, relative);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, "x");
    };
    await write("agents/cu_1/working_context_snapshot.json");
    await write("agents/cu_1/working_context_media/9f2ce1.png");
    await write("agents/cu_1/working_context_media/a77b02.m4a");
    await write("agent_teams/team_1/lead_1/raw_traces.jsonl");
    await write("agent_teams/team_1/lead_1/working_context_media/3b8d40.png");
    const { files } = await new LocalMemoryExportScanner(memorySyncFoldersOf(memoryDir)).scan();
    expect(files.map((file) => `${file.kind}/${file.relativePath}`)).toEqual([
      "agent_teams/team_1/lead_1/raw_traces.jsonl",
      "agents/cu_1/working_context_snapshot.json",
    ]);
  });
});
