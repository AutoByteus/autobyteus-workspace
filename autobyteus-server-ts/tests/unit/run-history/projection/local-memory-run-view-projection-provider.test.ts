import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalMemoryRunViewProjectionProvider } from "../../../../src/run-history/projection/providers/local-memory-run-view-projection-provider.js";
import { RAW_TRACES_ACTIVE_MEMORY_FILE_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";
import {
  RAW_TRACES_ARCHIVE_DIR_NAME,
  RAW_TRACES_MANIFEST_FILE_NAME,
} from "autobyteus-ts/memory/store/raw-trace-archive-manifest.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import { historyEntries, windowEntries } from "../../../helpers/history-entries.js";

const tempDirs = new Set<string>();

const createMetadata = (
  overrides: Partial<AgentRunMetadata> = {},
): AgentRunMetadata => ({
  runId: "server-run-1",
  agentDefinitionId: "agent-def-1",
  workspaceRootPath: "/tmp/workspace",
  memoryDir: null as never,
  llmModelIdentifier: "model-1",
  llmConfig: null,
  autoExecuteTools: true,
  runtimeKind: RuntimeKind.AUTOBYTEUS,
  platformAgentRunId: "native-agent-1",
  lastKnownStatus: "IDLE",
  ...overrides,
});

afterEach(async () => {
  await Promise.all([...tempDirs].map((dir) => fs.rm(dir, { recursive: true, force: true })));
  tempDirs.clear();
});

/** A source of the server run `server-run-1`, reading its memory at `memoryDir` (its default folder when null). */
const sourceOf = (memoryDir: string | null = null) => ({
  runId: "server-run-1", runtimeKind: RuntimeKind.AUTOBYTEUS, workspaceRootPath: "/tmp/workspace", memoryDir,
  platformRunId: null, metadata: createMetadata({ memoryDir: memoryDir as never, platformAgentRunId: null }),
});
const SUBJECT = { agentRunId: "server-run-1", root: null };
/** A run directory that does not exist: these cases read the traces they are given only (autobyteus-83). */
const NO_RUN_DIR = () => path.join(os.tmpdir(), "no-such-run-directory");
const snapshotOf = (rawTraces: unknown[]) => ({ rawTraces, records: [], device: "1", inode: "2", manifestGeneration: "3:boundary" });

/** autobyteus-688 C-4, C-5: a run's stored history from its local memory, read by whole turns. */
describe("LocalMemoryRunViewProjectionProvider", () => {
  it("reads the server run's default memory: its rows, a tool call with its result", async () => {
    const getChatRawTraceSnapshot = vi.fn().mockReturnValue(snapshotOf([
      { traceType: "user", content: "hello", turnId: "t1", seq: 1, ts: 1 },
      { traceType: "tool_call", toolCallId: "call-1", toolName: "run_bash", toolArgs: { command: "pwd" }, turnId: "t1", seq: 2, ts: 2 },
      { traceType: "tool_result", toolCallId: "call-1", toolResult: { stdout: "/tmp" }, turnId: "t1", seq: 3, ts: 3 },
    ]));
    const provider = new LocalMemoryRunViewProjectionProvider("/tmp/memory", { getChatRawTraceSnapshot, getRunDir: NO_RUN_DIR } as never);

    const entries = await windowEntries(provider, { source: sourceOf() });

    expect(getChatRawTraceSnapshot).toHaveBeenCalledWith("server-run-1");
    expect(entries).toEqual([
      expect.objectContaining({ role: "user", content: "hello" }),
      expect.objectContaining({ kind: "tool_call", invocationId: "call-1", toolName: "run_bash", toolStatus: "success", toolResult: { stdout: "/tmp" } }),
    ]);
  });

  it("uses an explicit memoryDir's basename, not the platform run id", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "local-memory-provider-"));
    tempDirs.add(root);
    const explicitMemoryDir = path.join(root, "local-run-id");
    await fs.mkdir(explicitMemoryDir, { recursive: true });
    await fs.writeFile(path.join(explicitMemoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), JSON.stringify({
      id: "rt-1", trace_type: "user", content: "from local memory", turn_id: "t1", seq: 1, ts: 1, source_event: "test",
    }) + "\n", "utf-8");

    const entries = await windowEntries(new LocalMemoryRunViewProjectionProvider("/unused"), { source: sourceOf(explicitMemoryDir) });

    expect(entries).toEqual([expect.objectContaining({ content: "from local memory", role: "user" })]);
  });

  it("reads a historical user message carrying unknown extra metadata as an ordinary user message", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "local-memory-provider-opaque-metadata-"));
    tempDirs.add(root);
    const memoryDir = path.join(root, "historical-run");
    await fs.mkdir(memoryDir, { recursive: true });
    const legacySourceMetadata = { schemaVersion: 1, source: "retired-integration", peerId: "peer-1" };
    await fs.writeFile(path.join(memoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), [
      { id: "rt-user", trace_type: "user", content: "question sent before the upgrade", turn_id: "t1", seq: 1, ts: 1,
        source_event: "LLMUserMessageReadyEvent", metadata: { legacySourceMetadata }, legacySourceMetadata },
      { id: "rt-assistant", trace_type: "assistant", content: "answer", turn_id: "t1", seq: 2, ts: 2,
        source_event: "LLMCompleteResponseReceivedEvent" },
    ].map((record) => JSON.stringify(record)).join("\n") + "\n", "utf-8");
    const provider = new LocalMemoryRunViewProjectionProvider("/unused");

    const read = await provider.readHistory({ source: sourceOf(memoryDir), subject: SUBJECT });

    expect(historyEntries("server-run-1", read.replay)).toEqual([
      expect.objectContaining({ role: "user", content: "question sent before the upgrade" }),
      expect.objectContaining({ role: "assistant", content: "answer" }),
    ]);
    expect(JSON.stringify(read)).not.toContain("legacySourceMetadata");
  });

  it("keeps the run's exact system instructions in its window, never in a page or the conversation", async () => {
    const rows = Array.from({ length: 120 }, (_, index) => ({ id: `u-${index}`, traceType: "user", content: `m-${index}`, turnId: `t${index}`, seq: index, ts: index + 2 }));
    const getChatRawTraceSnapshot = vi.fn().mockReturnValue(snapshotOf([
      { scope: "run", id: "raw-system-id", traceType: "system_instruction", sourceEvent: "SYSTEM_INSTRUCTIONS_SUPPLIED",
        content: "  exact\nactive prompt  ", turnId: null, seq: null, ts: 1 },
      ...rows,
    ]));
    const provider = new LocalMemoryRunViewProjectionProvider("/tmp/memory", { getChatRawTraceSnapshot, getRunDir: NO_RUN_DIR } as never);

    const window = await provider.readHistory({ source: sourceOf(), subject: SUBJECT });
    expect(window.replay[0]).toMatchObject({ kind: "system_instruction", activityId: "raw-system-id", content: "  exact\nactive prompt  " });
    expect(historyEntries("server-run-1", window.replay).every((entry) => entry.role === "user")).toBe(true);
    const page = await provider.readHistory({ source: sourceOf(), subject: SUBJECT, page: { before: window.earlier!, beforeTurnId: "t20" } });
    expect(page.replay.some((event) => event.kind === "system_instruction")).toBe(false);
  });

  it("reconstructs a tool call's whole lifecycle before choosing the window, then reads whole turns", async () => {
    const rawTraces = [
      { traceType: "user", content: "oldest", turnId: "old", seq: 1, ts: 1 },
      { traceType: "tool_call", toolCallId: "call-before-window", toolName: "run_bash", toolArgs: { command: "pwd" }, turnId: "t0", seq: 2, ts: 2 },
      ...Array.from({ length: 98 }, (_, index) => ({ traceType: "user", content: `message-${index}`, turnId: `t${index + 1}`, seq: index + 3, ts: index + 3 })),
      { traceType: "tool_result", toolCallId: "call-before-window", toolResult: { stdout: "/tmp" }, turnId: "t0", seq: 101, ts: 101 },
      { traceType: "user", content: "newest", turnId: "t101", seq: 102, ts: 102 },
    ];
    const provider = new LocalMemoryRunViewProjectionProvider("/tmp/memory", { getChatRawTraceSnapshot: vi.fn().mockReturnValue(snapshotOf(rawTraces)), getRunDir: NO_RUN_DIR } as never);

    const read = await provider.readHistory({ source: sourceOf(), subject: SUBJECT });
    const entries = historyEntries("server-run-1", read.replay);

    expect(entries).toHaveLength(100);
    expect(entries[0]).toEqual(expect.objectContaining({ invocationId: "call-before-window", toolName: "run_bash", toolResult: { stdout: "/tmp" } }));
    expect(entries.at(-1)).toEqual(expect.objectContaining({ content: "newest" }));
    expect(read.earlier).toEqual(expect.any(String));
  });

  it("pages the active snapshot by whole turns before the view's first turn, to its beginning", async () => {
    const rawTraces = Array.from({ length: 160 }, (_, index) => ({ id: `raw-${index}`, traceType: "assistant", content: `event-${index}`,
      turnId: `turn-${index}`, seq: index, ts: index }));
    const getChatRawTraceSnapshot = vi.fn().mockReturnValue(snapshotOf(rawTraces));
    const provider = new LocalMemoryRunViewProjectionProvider("/tmp/memory", { getChatRawTraceSnapshot, getRunDir: NO_RUN_DIR } as never);

    const window = await provider.readHistory({ source: sourceOf(), subject: SUBJECT });
    expect(window.replay.map((event) => event.eventId)[0]).toBe("raw:v1:6:raw-60");
    const page = await provider.readHistory({ source: sourceOf(), subject: SUBJECT, page: { before: window.earlier!, beforeTurnId: "turn-60" } });
    expect(page.replay).toHaveLength(60);
    expect(page.earlier).toBeNull();
    expect(getChatRawTraceSnapshot).toHaveBeenCalledWith("server-run-1");
  });

  it("reads a row's images: the user's as its files, the agent's as its media", async () => {
    const getChatRawTraceSnapshot = vi.fn().mockReturnValue(snapshotOf([
      { id: "user-1", traceType: "user", content: "look", media: { images: ["images/user.png"] }, turnId: "turn-1", seq: 1, ts: 1 },
      { id: "assistant-1", traceType: "assistant", content: "seen", media: { images: ["images/assistant.png"] }, turnId: "turn-1", seq: 2, ts: 2 },
    ]));
    const provider = new LocalMemoryRunViewProjectionProvider("/tmp/memory", { getChatRawTraceSnapshot, getRunDir: NO_RUN_DIR } as never);

    expect(await windowEntries(provider, { source: sourceOf() })).toEqual([
      expect.objectContaining({ role: "user", content: "look", fileAttachments: [{ uri: "images/user.png", fileType: "image", fileName: null }] }),
      expect.objectContaining({ role: "assistant", content: "seen", media: { images: ["images/assistant.png"] } }),
    ]);
  });

  it("never opens an archive segment: it reads the active trace", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "history-provider-archive-"));
    tempDirs.add(root);
    const explicitMemoryDir = path.join(root, "local-run-id");
    const archiveDir = path.join(explicitMemoryDir, RAW_TRACES_ARCHIVE_DIR_NAME);
    await fs.mkdir(archiveDir, { recursive: true });
    await fs.writeFile(path.join(explicitMemoryDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), Array.from({ length: 151 }, (_, index) => JSON.stringify({
      id: `active-${index}`, trace_type: "assistant", content: `active-${index}`, turn_id: `turn-${index}`, seq: index, ts: index,
    })).join("\n") + "\n", "utf8");
    await fs.writeFile(path.join(explicitMemoryDir, RAW_TRACES_MANIFEST_FILE_NAME), JSON.stringify({
      schema_version: 1, next_segment_index: 2,
      segments: [{ index: 1, file_name: "raw_traces_000001.jsonl", boundary_type: "native_compaction",
        boundary_key: "archive-only", archived_at: 1, record_count: 1, status: "complete" }],
    }), "utf8");
    await fs.writeFile(path.join(archiveDir, "raw_traces_000001.jsonl"), "this archive sentinel is deliberately not valid JSONL\n", "utf8");

    const read = await new LocalMemoryRunViewProjectionProvider("/unused").readHistory({ source: sourceOf(explicitMemoryDir), subject: SUBJECT });

    expect(read.replay).toHaveLength(100);
    expect(read.replay.every((event) => event.eventId.includes("active-"))).toBe(true);
    expect(read.earlier).toEqual(expect.any(String));
  });
});
