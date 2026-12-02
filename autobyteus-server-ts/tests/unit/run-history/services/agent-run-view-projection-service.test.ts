import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RAW_TRACES_ACTIVE_MEMORY_FILE_NAME } from "autobyteus-ts/memory/store/memory-file-names.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import type { RunHistoryProvider } from "../../../../src/run-history/projection/run-projection-types.js";
import { historyEntries } from "../../../helpers/history-entries.js";
import { AgentRunViewProjectionService } from "../../../../src/run-history/services/agent-run-view-projection-service.js";
import { AgentRunMetadataStore } from "../../../../src/run-history/store/agent-run-metadata-store.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";

const createMetadata = (
  runtimeKind: RuntimeKind,
  runId: string,
  overrides: Partial<AgentRunMetadata> = {},
): AgentRunMetadata => ({
  runId,
  agentDefinitionId: "agent-definition-1",
  workspaceRootPath: "/tmp/workspace",
  memoryDir: null,
  llmModelIdentifier: "gpt-5.2-codex",
  llmConfig: null,
  autoExecuteTools: false,
  runtimeKind,
  platformAgentRunId: runtimeKind === RuntimeKind.CODEX_APP_SERVER ? "thread-1" : runId,
  lastKnownStatus: "IDLE",
  ...overrides,
});

/**
 * autobyteus-688 C-4, C-5: a run's stored history for its views, read through the one local history provider for every
 * runtime (its stored trace), never a runtime-native read.
 */
describe("AgentRunViewProjectionService", () => {
  const tempDirs = new Set<string>();

  afterEach(async () => {
    for (const dir of tempDirs) await fs.rm(dir, { recursive: true, force: true });
    tempDirs.clear();
  });

  const createTempMemoryDir = async (): Promise<string> => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "run-history-service-"));
    tempDirs.add(dir);
    return dir;
  };

  it.each([RuntimeKind.CODEX_APP_SERVER, RuntimeKind.CLAUDE_AGENT_SDK, RuntimeKind.AUTOBYTEUS])(
    "reads a %s run through the local history provider at its own folder, as a standalone subject",
    async (runtimeKind) => {
      const memoryDir = await createTempMemoryDir();
      const runId = `run-${runtimeKind}`;
      const metadataStore = new AgentRunMetadataStore(memoryDir);
      await metadataStore.writeMetadata(runId, createMetadata(runtimeKind, runId));
      const provider: RunHistoryProvider = { readHistory: vi.fn(async () => ({ replay: [], earlier: null })) };
      const service = new AgentRunViewProjectionService(memoryDir, { metadataStore, localProjectionProvider: provider });

      const page = { before: "cursor", beforeTurnId: "turn-3" };
      await expect(service.getHistory(runId, page)).resolves.toEqual({ replay: [], earlier: null });

      expect(provider.readHistory).toHaveBeenCalledWith({
        source: expect.objectContaining({ runId, runtimeKind, memoryDir: path.join(memoryDir, "agents", runId),
          platformRunId: runtimeKind === RuntimeKind.CODEX_APP_SERVER ? "thread-1" : runId }),
        subject: { agentRunId: runId, root: null },
        page,
      });
    },
  );

  it("reads an empty window when the run has no stored history", async () => {
    const memoryDir = await createTempMemoryDir();
    const service = new AgentRunViewProjectionService(memoryDir);
    await expect(service.getHistoryFromMetadata({ runId: "run-missing", metadata: createMetadata(RuntimeKind.CODEX_APP_SERVER, "run-missing"),
      subject: { agentRunId: "run-missing", root: null } })).resolves.toEqual({ replay: [], earlier: null });
  });

  it("reads a Codex run's stored rows in order: its input, reasoning, a tool call with its result, its answer", async () => {
    const memoryDir = await createTempMemoryDir();
    const runId = "run-codex-local-traces";
    const metadataStore = new AgentRunMetadataStore(memoryDir);
    await metadataStore.writeMetadata(runId, createMetadata(RuntimeKind.CODEX_APP_SERVER, runId));
    const runDir = path.join(memoryDir, "agents", runId);
    await fs.mkdir(runDir, { recursive: true });
    await fs.writeFile(path.join(runDir, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), [
      { trace_type: "user", content: "inspect workspace", turn_id: "turn-1", seq: 1, ts: 1 },
      { trace_type: "reasoning", content: "I should list files first.", turn_id: "turn-1", seq: 2, ts: 2 },
      { trace_type: "tool_call", tool_call_id: "call-1", tool_name: "run_bash", tool_args: { command: "ls" }, turn_id: "turn-1", seq: 3, ts: 3 },
      { trace_type: "tool_result", tool_call_id: "call-1", tool_name: "run_bash", tool_args: { command: "ls" },
        tool_result: { stdout: "README.md\n" }, turn_id: "turn-1", seq: 4, ts: 4 },
      { trace_type: "assistant", content: "README.md exists.", turn_id: "turn-1", seq: 5, ts: 5 },
    ].map((row) => JSON.stringify(row)).join("\n"), "utf-8");

    const read = await new AgentRunViewProjectionService(memoryDir, { metadataStore }).getHistory(runId);
    const entries = historyEntries(runId, read.replay);

    expect(entries.map((entry) => entry.kind)).toEqual(["message", "reasoning", "tool_call", "message"]);
    expect(entries[0]).toMatchObject({ role: "user", content: "inspect workspace" });
    expect(entries[1]).toMatchObject({ content: "I should list files first." });
    expect(entries[2]).toMatchObject({ invocationId: "call-1", toolName: "run_bash", toolArgs: { command: "ls" },
      toolResult: { stdout: "README.md\n" }, toolStatus: "success" });
    expect(entries[3]).toMatchObject({ role: "assistant", content: "README.md exists." });
  });
});
