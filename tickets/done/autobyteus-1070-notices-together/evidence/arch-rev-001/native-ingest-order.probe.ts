import { it } from "vitest";
import fs from "node:fs/promises"; import os from "node:os"; import path from "node:path";
import { AgentConfig } from "autobyteus-ts/agent/context/agent-config.js";
import { AgentContext } from "autobyteus-ts/agent/context/agent-context.js";
import { AgentRuntimeState } from "autobyteus-ts/agent/context/agent-runtime-state.js";
import { AgentTurn } from "autobyteus-ts/agent/agent-turn.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { MemoryIngestInputProcessor } from "autobyteus-ts/agent/input-processor/memory-ingest-input-processor.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { MemoryManager } from "autobyteus-ts/memory/memory-manager.js";
import { FileMemoryStore } from "autobyteus-ts/memory/store/file-store.js";
import { AgentMemoryService } from "../../../src/agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../src/agent-memory/store/memory-file-store.js";
import { buildHistoricalReplayEvents } from "../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { historyEntries } from "../../helpers/history-entries.js";
import { combinePrefaces } from "../../../src/agent-execution/domain/agent-run-input-preface-dispatch.js";
const preface = (id: string) => ({ id, text: `text ${id}`, presentation: { senderId: `system.${id}`, content: `text ${id}` } });
it("two inputs of one batch, the first with a notice", async () => {
  const counts: Record<string, number> = {};
  for (let i = 0; i < 200; i += 1) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "batch-"));
    const mm = new MemoryManager({ store: new FileMemoryStore(dir, "r", { agentRootSubdir: "" }) });
    const context = { agentId: "r", state: { memoryManager: mm, activeTurn: new AgentTurn("turn_0001") } } as any;
    const ingest = (m: AgentInputUserMessage) => new MemoryIngestInputProcessor().process(m, context, { agentInputUserMessage: m } as never);
    const u = (t: string) => new AgentInputUserMessage(t, SenderType.USER, null, {});
    await ingest(combinePrefaces({ kind: "start_turn", message: u("one") } as any, [preface("N")] as any).message);
    await ingest(u("two"));
    const traces = new AgentMemoryService(new MemoryFileStore(path.dirname(dir), { runRootSubdir: "" })).getRunMemoryView(path.basename(dir), { includeRawTraces: true, includeArchive: false }).rawTraces ?? [];
    const order = historyEntries("r", buildHistoricalReplayEvents(traces)).map((e: any) => e.content).join(" | ");
    counts[order] = (counts[order] ?? 0) + 1;
    await fs.rm(dir, { recursive: true, force: true });
  }
  console.log("ORDERS " + JSON.stringify(counts));
});
