import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MESSAGE_SENDER_MARKS_MIGRATION_ID,
  MESSAGE_SENDER_MARKS_PREREQUISITES,
  MessageSenderMarksMigration,
} from "../../../src/app-data-migrations/migrations/message-sender-marks/message-sender-marks-app-data-migration.js";
import { MESSAGE_SENDER_MARKS_PREDECESSORS } from "../../../src/app-data-migrations/migrations/message-sender-marks/message-sender-marks-predecessors.js";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";

/**
 * `20261130_message_sender_marks` (autobyteus-677 S-6, REQ-004, AC-004; N-3 … N-6) on a synthesized data root built from
 * the frozen released-shape fixtures (`fixtures/README.md`), never from user data.
 */
const FIXTURES = path.join(path.dirname(new URL(import.meta.url).pathname), "fixtures");
const fixture = (name: string) => fs.readFileSync(path.join(FIXTURES, name), "utf8");
const records = (text: string) => text.split("\n").filter(Boolean).map((line) => JSON.parse(line) as Record<string, unknown>);

let root = "";
let appDataDir = "";
let memoryDir = "";
/** Every scanned place: a standalone run, a Team member, an Org member, archived segments, the released active name. */
const PLACES = {
  agentNative: "agents/writer_run_1/raw_traces_active.jsonl",
  agentExternal: "agents/claude_run_2/raw_traces_active.jsonl",
  teamMember: "agent_teams/crew_team_1/editor_run_3/raw_traces_active.jsonl",
  orgMember: "agent_orgs/studio_org_1/review_team_2/reviewer_run_4/raw_traces_active.jsonl",
  archived: "agents/writer_run_1/raw_traces_000001.jsonl",
  oldArchiveLayout: "agents/claude_run_2/raw_traces_archive/segment_1/raw_traces_000001.jsonl",
  releasedActiveName: "agents/old_run_5/raw_traces.jsonl",
  delegatedUnderDelegator: "agents/lead_run_6/collaboration/task_run_7/raw_traces_active.jsonl",
} as const;
const IMPORTED = "imports/node-b/agents/remote_run/raw_traces_active.jsonl";
const CONTENT: Record<keyof typeof PLACES, string> = {
  agentNative: fixture("native-conversation.jsonl"),
  agentExternal: fixture("external-conversation.jsonl"),
  teamMember: fixture("native-task-packets.jsonl"),
  orgMember: fixture("external-task-packets.jsonl"),
  archived: fixture("external-task-packets.jsonl"),
  oldArchiveLayout: fixture("native-task-packets.jsonl"),
  releasedActiveName: fixture("native-conversation.jsonl"),
  delegatedUnderDelegator: fixture("external-conversation.jsonl"),
};
const write = (relative: string, text: string) => {
  const file = path.join(memoryDir, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};
const read = (relative: string) => fs.readFileSync(path.join(memoryDir, relative), "utf8");
const backups = () => path.join(appDataDir, "app-data-migration-backups", MESSAGE_SENDER_MARKS_MIGRATION_ID);
const migration = () => new MessageSenderMarksMigration(appDataDir, memoryDir);

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "message-sender-marks-"));
  appDataDir = path.join(root, "app-data");
  memoryDir = path.join(appDataDir, "memory");
  for (const [place, relative] of Object.entries(PLACES)) write(relative, CONTENT[place as keyof typeof PLACES]);
  write(IMPORTED, fixture("native-conversation.jsonl"));
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(root, { recursive: true, force: true });
});

describe("20261130_message_sender_marks", () => {
  it("converts every released packet into a New task notice and marks every peer owner message, everywhere stored; every other line keeps its bytes", async () => {
    const result = await migration().execute();
    expect(result.status).toBe("SUCCEEDED");
    expect(result.summary).toMatchObject({ scannedCount: Object.keys(PLACES).length, migratedCount: Object.keys(PLACES).length, failedCount: 0 });

    // A conversation: packet → notice; own, near miss and the delivery stay; the peer's message names its node.
    for (const place of ["agentNative", "agentExternal", "releasedActiveName", "delegatedUnderDelegator"] as const) {
      const before = records(CONTENT[place]);
      const after = records(read(PLACES[place]));
      expect(after.map((record) => record.trace_type), place).toEqual(["system_task_notification", "user", "user", "user", "user"]);
      const { trace_type: _type, media: _media, dedupe_key: _dedupe, ...kept } = before[0]!;
      expect(after[0], place).toEqual({ ...kept, trace_type: "system_task_notification", sender_id: "system.task_delegation" });
      expect(after[3], place).toEqual({ ...before[3], peer_owner_node: "studio" });
      const lines = read(PLACES[place]).split("\n");
      const originalLines = CONTENT[place].split("\n");
      expect(lines.length, place).toBe(originalLines.length);
      for (const index of [1, 2, 4]) expect(lines[index], `${place} line ${index}`).toBe(originalLines[index]);
    }
    // Every released packet header converts: a saved Task's, both node replies, the 1.4.9x header.
    for (const place of ["teamMember", "orgMember", "archived", "oldArchiveLayout"] as const) {
      expect(records(read(PLACES[place])).map((record) => [record.trace_type, record.sender_id]), place).toEqual(
        Array.from({ length: 4 }, () => ["system_task_notification", "system.task_delegation"]));
      expect(records(read(PLACES[place])).map((record) => record.content)).toEqual(records(CONTENT[place]).map((record) => record.content));
    }
    // Memory Sync's mirror is the other node's to convert.
    expect(read(IMPORTED)).toBe(fixture("native-conversation.jsonl"));
    // Every copy was deleted once its file verified, and the folder is gone (the shared one too, left empty).
    expect(fs.existsSync(backups())).toBe(false);
    expect(fs.existsSync(path.dirname(backups()))).toBe(false);
  });

  it("a second attempt finds every file current and changes nothing (no backup, no rewrite)", async () => {
    await migration().execute();
    const after = Object.fromEntries(Object.values(PLACES).map((relative) => [relative, read(relative)]));
    const renames = vi.spyOn(fsp, "rename");
    const again = await migration().execute();
    expect(again).toMatchObject({ status: "SUCCEEDED", summary: { migratedCount: 0, failedCount: 0 } });
    expect(renames).not.toHaveBeenCalled();
    for (const [relative, text] of Object.entries(after)) expect(read(relative)).toBe(text);
  });

  it("N-3: what an interrupted attempt left (a copy of a now current file, a temporary file) is never restored, and goes", async () => {
    await migration().execute();
    const converted = read(PLACES.agentNative);
    const leftCopy = path.join(backups(), "memory", PLACES.agentNative);
    fs.mkdirSync(path.dirname(leftCopy), { recursive: true });
    fs.writeFileSync(leftCopy, CONTENT.agentNative);
    const leftTemporary = path.join(memoryDir, path.dirname(PLACES.agentNative), `.raw_traces_active.jsonl.${MESSAGE_SENDER_MARKS_MIGRATION_ID}.tmp`);
    fs.writeFileSync(leftTemporary, "partial");
    expect((await migration().execute()).status).toBe("SUCCEEDED");
    expect(read(PLACES.agentNative)).toBe(converted);
    expect(fs.existsSync(backups())).toBe(false);
    expect(fs.existsSync(leftTemporary)).toBe(false);
  });

  it("N-4: a file that cannot be parsed is left exactly as it is, counted, and the attempt succeeds with warnings", async () => {
    const broken = `${CONTENT.agentNative.split("\n")[0]}\n{"id":"cut-off","trace_type":"us`;
    write(PLACES.agentNative, broken);
    const result = await migration().execute();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(read(PLACES.agentNative)).toBe(broken);
    expect(result.summary.details.find((detail) => detail.itemId === "PRESERVED_UNPARSEABLE")?.message).toContain("1 trace file(s)");
    expect(records(read(PLACES.agentExternal))[0]!.trace_type).toBe("system_task_notification");
  });

  it("a failed rewrite restores the original byte for byte, fails the attempt with no copy left, and the next start converts it", async () => {
    const target = path.join(memoryDir, PLACES.teamMember);
    const rename = fsp.rename.bind(fsp);
    vi.spyOn(fsp, "rename").mockImplementation(async (from, to) => {
      if (to === target && String(from).endsWith(`${MESSAGE_SENDER_MARKS_MIGRATION_ID}.tmp`)) throw Object.assign(new Error("injected write error"), { code: "EIO" });
      return rename(from, to);
    });
    const failed = await migration().execute();
    expect(failed.status).toBe("FAILED");
    expect(failed.summary.details.filter((detail) => detail.status === "FAILED").map((detail) => detail.itemId)).toEqual([PLACES.teamMember]);
    expect(read(PLACES.teamMember)).toBe(CONTENT.teamMember);
    expect(fs.existsSync(path.join(backups(), "memory", PLACES.teamMember))).toBe(false);
    expect(records(read(PLACES.orgMember))[0]!.trace_type).toBe("system_task_notification");
    vi.restoreAllMocks();
    const retried = await migration().execute();
    expect(retried).toMatchObject({ status: "SUCCEEDED", summary: { migratedCount: 1 } });
    expect(records(read(PLACES.teamMember))[0]!.trace_type).toBe("system_task_notification");
    expect(fs.existsSync(backups())).toBe(false);
  });

  it("a rewrite that does not read back as written is restored too", async () => {
    const target = path.join(memoryDir, PLACES.orgMember);
    const readFile = fsp.readFile.bind(fsp);
    let reads = 0;
    vi.spyOn(fsp, "readFile").mockImplementation((async (file: string, options?: unknown) => {
      if (file === target && options === "utf8" && reads++ === 0) return "torn";
      return readFile(file, options as never);
    }) as never);
    const result = await migration().execute();
    expect(result.status).toBe("FAILED");
    expect(read(PLACES.orgMember)).toBe(CONTENT.orgMember);
  });

  it("is registered after the four that read a run's first user trace (its prerequisites); every earlier migration is classified", () => {
    const ids = new AppDataMigrationRegistry().listDefinitions().map((definition) => definition.id);
    // Released in v1.5.15-beta.5; later migrations are appended after it (guideline §4) and are not its predecessors.
    const at = ids.indexOf(MESSAGE_SENDER_MARKS_MIGRATION_ID);
    expect(at).toBeGreaterThan(0);
    const earlier = ids.slice(0, at);
    expect(Object.keys(MESSAGE_SENDER_MARKS_PREDECESSORS).sort()).toEqual([...earlier].sort());
    expect(Object.entries(MESSAGE_SENDER_MARKS_PREDECESSORS).filter(([, kind]) => kind === "reader").map(([id]) => id).sort())
      .toEqual([...MESSAGE_SENDER_MARKS_PREREQUISITES].sort());
    const definition = new AppDataMigrationRegistry().getDefinition(MESSAGE_SENDER_MARKS_MIGRATION_ID)!;
    expect(definition).toMatchObject({ requiredOnStartup: true, executionPolicy: "STARTUP_ONLY" });
    expect(definition.holdsBackCapabilities ?? []).toEqual([]);
  });
});
