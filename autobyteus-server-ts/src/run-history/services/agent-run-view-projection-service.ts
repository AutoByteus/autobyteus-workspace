import { RootRunPackageReadinessIndex } from "./root-run-package-readiness-index.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { RuntimeKind, runtimeKindFromString } from "../../runtime-management/runtime-kind-enum.js";
import { LocalMemoryRunViewProjectionProvider } from "../projection/providers/local-memory-run-view-projection-provider.js";
import type { RunHistoryProvider, RunProjectionSourceDescriptor } from "../projection/run-projection-types.js";
import type { HistoryPageAt, HistoryRead, HistorySubject } from "../projection/history-window.js";
import { AgentRunMetadataStore } from "../store/agent-run-metadata-store.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";

/**
 * An agent run's stored history for its views (autobyteus-688 C-4, C-5): the window its agent stream snapshot shows and
 * the earlier pages before it, by whole turns, from its stored trace. A member's read comes here from its root's
 * location (`getHistoryFromMetadata`).
 */
export class AgentRunViewProjectionService {
  private readonly readiness: RootRunPackageReadinessIndex;
  private readonly metadataStore: AgentRunMetadataStore;
  private readonly localProjectionProvider: RunHistoryProvider;

  constructor(
    memoryDir: string,
    options: {
      metadataStore?: AgentRunMetadataStore;
      localProjectionProvider?: RunHistoryProvider;
    } = {},
  ) {
    this.readiness = new RootRunPackageReadinessIndex(memoryDir);
    this.metadataStore = options.metadataStore ?? new AgentRunMetadataStore(memoryDir);
    this.localProjectionProvider =
      options.localProjectionProvider ?? new LocalMemoryRunViewProjectionProvider(memoryDir);
  }

  /** A standalone or delegated run's history: its window (no `page`), or the whole turns before the page's turn. */
  async getHistory(runId: string, page: HistoryPageAt | null = null): Promise<HistoryRead> {
    await this.readiness.assertAdmitted("agent", runId);
    return this.getHistoryFromMetadata({ runId, metadata: await this.metadataStore.readMetadata(runId),
      subject: { agentRunId: runId, root: null }, page });
  }

  async getHistoryFromMetadata(input: { runId: string; metadata: AgentRunMetadata | null; subject: HistorySubject;
    page?: HistoryPageAt | null }): Promise<HistoryRead> {
    return this.localProjectionProvider.readHistory({ source: this.buildSourceDescriptor(input.runId, input.metadata),
      subject: input.subject, page: input.page ?? null });
  }

  private buildSourceDescriptor(runId: string, metadata: AgentRunMetadata | null): RunProjectionSourceDescriptor {
    const runtimeKind = runtimeKindFromString(metadata?.runtimeKind, RuntimeKind.AUTOBYTEUS)
      ?? RuntimeKind.AUTOBYTEUS;
    return {
      runId,
      runtimeKind,
      workspaceRootPath: metadata?.workspaceRootPath ?? null,
      memoryDir: metadata?.memoryDir ?? null,
      platformRunId: metadata?.platformAgentRunId ?? null,
      metadata,
    };
  }
}

let cachedAgentRunViewProjectionService: AgentRunViewProjectionService | null = null;

export const getAgentRunViewProjectionService = (): AgentRunViewProjectionService => {
  if (!cachedAgentRunViewProjectionService) {
    cachedAgentRunViewProjectionService = new AgentRunViewProjectionService(
      appConfigProvider.config.getMemoryDir(),
    );
  }
  return cachedAgentRunViewProjectionService;
};
