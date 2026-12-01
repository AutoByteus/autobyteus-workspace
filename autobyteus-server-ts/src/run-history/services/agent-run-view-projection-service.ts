import { RootRunPackageReadinessIndex } from "./root-run-package-readiness-index.js";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { RuntimeKind, runtimeKindFromString } from "../../runtime-management/runtime-kind-enum.js";
import { LocalMemoryRunViewProjectionProvider } from "../projection/providers/local-memory-run-view-projection-provider.js";
import {
  dedupeRunProjectionActivityEntries,
  dedupeRunProjectionConversationEntries,
} from "../projection/run-projection-dedupe.js";
import type {
  RunHistoryWindow,
  RunProjectionProvider,
  RunProjectionProviderInput,
  RunProjection,
  RunProjectionSourceDescriptor,
} from "../projection/run-projection-types.js";
import { buildRunProjectionBundle } from "../projection/run-projection-utils.js";
import { buildActiveTraceSubjectFingerprint } from "../projection/active-trace-event-page-policy.js";
import type { EventMonitorActiveTracePage } from "../projection/event-monitor-active-trace-page-types.js";
import { AgentRunMetadataStore } from "../store/agent-run-metadata-store.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

const dedupeProjectionBundle = (projection: RunProjection): RunProjection => {
  const bundle = buildRunProjectionBundle(
    projection.runId,
    dedupeRunProjectionConversationEntries(projection.conversation),
    dedupeRunProjectionActivityEntries(projection.activities),
  );
  return {
    ...bundle,
    summary: bundle.summary ?? projection.summary,
    lastActivityAt: bundle.lastActivityAt ?? projection.lastActivityAt,
    hasEarlierActiveTraceEvents: projection.hasEarlierActiveTraceEvents,
  };
};

export class AgentRunViewProjectionService {
  private readonly readiness: RootRunPackageReadinessIndex;
  private readonly metadataStore: AgentRunMetadataStore;
  private readonly localProjectionProvider: RunProjectionProvider;

  constructor(
    memoryDir: string,
    options: {
      metadataStore?: AgentRunMetadataStore;
      localProjectionProvider?: RunProjectionProvider;
    } = {},
  ) {
    this.readiness = new RootRunPackageReadinessIndex(memoryDir);
    this.metadataStore = options.metadataStore ?? new AgentRunMetadataStore(memoryDir);
    this.localProjectionProvider =
      options.localProjectionProvider ?? new LocalMemoryRunViewProjectionProvider(memoryDir);
  }

  async getProjection(runId: string): Promise<RunProjection> {
    await this.readiness.assertAdmitted("agent", runId);
    const metadata = await this.metadataStore.readMetadata(runId);
    return this.getProjectionFromMetadata({
      runId,
      metadata,
    });
  }

  async getActiveTracePage(runId: string, beforeCursor?: string | null): Promise<EventMonitorActiveTracePage> {
    await this.readiness.assertAdmitted("agent", runId);
    const metadata = await this.metadataStore.readMetadata(runId);
    return this.getActiveTracePageFromMetadata({
      runId,
      metadata,
      beforeCursor,
      canonicalSubject: `run:${runId.trim()}`,
    });
  }

  async getActiveTracePageFromMetadata(input: {
    runId: string;
    metadata: AgentRunMetadata | null;
    beforeCursor?: string | null;
    canonicalSubject: string;
  }): Promise<EventMonitorActiveTracePage> {
    const source = this.buildSourceDescriptor(input.runId, input.metadata);
    const provider = this.localProjectionProvider as RunProjectionProvider & {
      buildActiveTracePage?: (pageInput: RunProjectionProviderInput & {
        beforeCursor?: string | null;
        subjectFingerprint: string;
      }) => Promise<EventMonitorActiveTracePage>;
    };
    if (!provider.buildActiveTracePage) {
      throw new Error("The local run projection provider does not support active-trace paging.");
    }
    return provider.buildActiveTracePage({
      source,
      beforeCursor: input.beforeCursor,
      subjectFingerprint: buildActiveTraceSubjectFingerprint(input.canonicalSubject),
    });
  }

  /** The run's stored window as replay events, for its agent stream snapshot (autobyteus-688 C-1). */
  async getHistoryWindow(runId: string): Promise<RunHistoryWindow> {
    await this.readiness.assertAdmitted("agent", runId);
    return this.getHistoryWindowFromMetadata({ runId, metadata: await this.metadataStore.readMetadata(runId) });
  }

  async getHistoryWindowFromMetadata(input: { runId: string; metadata: AgentRunMetadata | null }): Promise<RunHistoryWindow> {
    const provider = this.localProjectionProvider;
    if (!provider.buildHistoryWindow) throw new Error("The local run projection provider does not read history windows.");
    return provider.buildHistoryWindow({ source: this.buildSourceDescriptor(input.runId, input.metadata) });
  }

  async getProjectionFromMetadata(input: {
    runId: string;
    metadata: AgentRunMetadata | null;
  }): Promise<RunProjection> {
    const { runId, metadata } = input;
    const source = this.buildSourceDescriptor(runId, metadata);
    const providerInput: RunProjectionProviderInput = { source };
    const localProjection = await this.tryBuildProjection(
      this.localProjectionProvider,
      providerInput,
    );
    return localProjection ?? buildRunProjectionBundle(runId, [], []);
  }

  /** Strict consumers must distinguish an unavailable projection from a genuine empty trace. */
  async getRequiredProjectionFromMetadata(input: {
    runId: string;
    metadata: AgentRunMetadata;
  }): Promise<RunProjection> {
    const projection = await this.localProjectionProvider.buildProjection({
      source: this.buildSourceDescriptor(input.runId, input.metadata),
    });
    if (!projection) throw new Error(`Run projection '${input.runId}' is unavailable.`);
    return dedupeProjectionBundle(projection);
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

  private async tryBuildProjection(
    provider: RunProjectionProvider,
    input: RunProjectionProviderInput,
  ): Promise<RunProjection | null> {
    try {
      const projection = await provider.buildProjection(input);
      return projection ? dedupeProjectionBundle(projection) : null;
    } catch (error) {
      logger.warn(
        `[AgentRunViewProjectionService] local replay projection failed for run '${input.source.runId}' (${provider.runtimeKind ?? RuntimeKind.AUTOBYTEUS}): ${String(error)}`,
      );
      return null;
    }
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

export type { RunProjection } from "../projection/run-projection-types.js";
