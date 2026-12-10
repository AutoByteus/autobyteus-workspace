import path from "node:path";
import { AgentMemoryService } from "../../../agent-memory/services/agent-memory-service.js";
import { MemoryFileStore } from "../../../agent-memory/store/memory-file-store.js";
import type { RunHistoryProvider, RunProjectionProviderInput } from "../run-projection-types.js";
import { readTurnFailures } from "../../../agent-execution/turn-failures/turn-failure-records.js";
import { buildHistoricalReplayEvents } from "../transformers/raw-trace-to-historical-replay-events.js";
import { mergeTurnFailuresIntoReplay } from "../transformers/turn-failures-into-replay.js";
import { readHistoryByTurns, type HistoryPageAt, type HistoryRead, type HistorySubject } from "../history-window.js";

const asString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

/**
 * A run's stored history from its local memory (every runtime's trace is kept here), read by whole turns
 * (autobyteus-688 C-4, C-5): the agent stream snapshot's window and every earlier page.
 */
export class LocalMemoryRunViewProjectionProvider implements RunHistoryProvider {
  private readonly defaultMemoryService: AgentMemoryService;

  constructor(
    memoryDir: string,
    memoryService?: AgentMemoryService,
  ) {
    this.defaultMemoryService =
      memoryService ?? new AgentMemoryService(new MemoryFileStore(memoryDir));
  }

  async readHistory(input: RunProjectionProviderInput & { subject: HistorySubject; page?: HistoryPageAt | null }): Promise<HistoryRead> {
    const { memoryService, localRunId } = this.resolveMemorySource(input);
    const snapshot = memoryService.getChatRawTraceSnapshot(localRunId);
    return readHistoryByTurns({
      // The run's failed turns are its own file, not its agent's memory: each is placed at the end of its turn (autobyteus-83).
      replay: mergeTurnFailuresIntoReplay(
        buildHistoricalReplayEvents(snapshot.rawTraces),
        readTurnFailures(memoryService.getRunDir(localRunId)),
      ),
      subject: input.subject,
      generation: { device: snapshot.device, inode: snapshot.inode, manifestGeneration: snapshot.manifestGeneration },
      page: input.page ?? null,
    });
  }

  private resolveMemorySource(input: RunProjectionProviderInput): {
    localRunId: string;
    memoryService: AgentMemoryService;
  } {
    const explicitMemoryDir = asString(input.source.memoryDir);
    const localRunId = explicitMemoryDir ? path.basename(explicitMemoryDir) : input.source.runId;
    const memoryService = explicitMemoryDir
      ? new AgentMemoryService(
          new MemoryFileStore(path.dirname(explicitMemoryDir), { runRootSubdir: "" }),
        )
      : this.defaultMemoryService;
    return { localRunId, memoryService };
  }
}
