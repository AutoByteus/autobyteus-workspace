import { it } from "vitest"; import fs from "node:fs";
import { AgentMemoryService } from "../../../src/agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../src/agent-memory/store/memory-file-store.js";
import { buildHistoricalReplayEvents } from "../../../src/run-history/projection/transformers/raw-trace-to-historical-replay-events.js";
import { historyEntries } from "../../helpers/history-entries.js";
it("replay", () => {
  const root = process.env.PROBE_ROOT!; const counts: any = {};
  for (const d of fs.readdirSync(root)) {
    const traces = new AgentMemoryService(new MemoryFileStore(root, { runRootSubdir: "" })).getRunMemoryView(d, { includeRawTraces: true, includeArchive: false }).rawTraces ?? [];
    const order = historyEntries(d, buildHistoricalReplayEvents(traces)).map((e: any) => e.content).filter((c: any) => ["one", "two", "text N", "text S"].includes(c)).join(" | ");
    const k = d[0] + ": " + order; counts[k] = (counts[k] ?? 0) + 1;
  }
  console.log("ORDERS " + JSON.stringify(counts));
});
