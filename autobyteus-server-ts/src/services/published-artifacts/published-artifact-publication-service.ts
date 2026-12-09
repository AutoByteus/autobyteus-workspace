import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { AgentRunEventType } from "../../agent-execution/domain/agent-run-event.js";
import type { AgentRunManager } from "../../agent-execution/services/agent-run-manager.js";
import { profileKindOf } from "../../agent-execution/runtime/agent-run-execution-profile.js";
import type { WorkspaceManager } from "../../workspaces/workspace-manager.js";
import { inferArtifactType } from "../../utils/artifact-utils.js";
import {
  buildPublishedArtifactIdentity,
  resolvePublishedArtifactSourcePath,
} from "./published-artifact-path-identity.js";
import type { PublishedArtifactProjectionStore } from "./published-artifact-projection-store.js";
import type { PublishedArtifactSnapshotStore } from "./published-artifact-snapshot-store.js";
import type {
  PublishedArtifactPublicationFallbackRuntimeContext,
  PublishedArtifactPublisher,
  PublishedArtifactPublicationRequest,
} from "./published-artifact-publisher.js";
import {
  EMPTY_PUBLISHED_ARTIFACT_PROJECTION,
  normalizePublishedArtifactType,
  type PublishedArtifactProjection,
  type PublishedArtifactRevision,
  type PublishedArtifactSummary,
} from "./published-artifact-types.js";

const normalizeOptionalDescription = (value: string | null | undefined): string | null => {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const cloneProjection = (
  projection: PublishedArtifactProjection,
): PublishedArtifactProjection => structuredClone(projection);

const normalizeOptionalNonEmptyString = (value: string | null | undefined): string | null => {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

/**
 * The process's one publisher of runs' artifacts (autobyteus-80): built by the process run supervisor for every run, a
 * person's or an application's. A live run's artifacts reach its application through the run's resource attachment; a
 * run no longer live is relayed through the profile its record names (`profileKindOf`).
 */
export class PublishedArtifactPublicationService
implements PublishedArtifactPublisher {
  private readonly activeRunReader: Pick<AgentRunManager, "getActiveRun">;
  private readonly profiles: Pick<AgentRunManager, "executionProfile">;
  private readonly workspaceManager: WorkspaceManager;
  private readonly projectionStore: PublishedArtifactProjectionStore;
  private readonly snapshotStore: PublishedArtifactSnapshotStore;

  constructor(dependencies: Readonly<{
    activeRunReader: Pick<AgentRunManager, "getActiveRun">;
    profiles: Pick<AgentRunManager, "executionProfile">;
    workspaceManager: WorkspaceManager;
    projectionStore: PublishedArtifactProjectionStore;
    snapshotStore: PublishedArtifactSnapshotStore;
  }>) {
    for (const field of ["activeRunReader", "profiles", "workspaceManager", "projectionStore", "snapshotStore"] as const) {
      if (!dependencies?.[field]) throw new Error(`PublishedArtifactPublicationService ${field} is required.`);
    }
    this.activeRunReader = dependencies.activeRunReader;
    this.profiles = dependencies.profiles;
    this.workspaceManager = dependencies.workspaceManager;
    this.projectionStore = dependencies.projectionStore;
    this.snapshotStore = dependencies.snapshotStore;
  }

  async publishForRun(input: {
    runId: string;
    path: string;
    description?: string | null;
    fallbackRuntimeContext?: PublishedArtifactPublicationFallbackRuntimeContext | null;
  }): Promise<PublishedArtifactSummary> {
    const run = this.activeRunReader.getActiveRun(input.runId);
    const fallbackRuntimeContext = input.fallbackRuntimeContext ?? null;
    const emitArtifactPersisted = fallbackRuntimeContext?.emitArtifactPersisted ?? null;
    if (!run && !emitArtifactPersisted) {
      throw new Error(`Run '${input.runId}' is not active.`);
    }

    const memoryDir = run?.config.memoryDir?.trim()
      || normalizeOptionalNonEmptyString(fallbackRuntimeContext?.memoryDir)
      || null;
    if (!memoryDir) {
      throw new Error(`Run '${input.runId}' is missing a durable memory directory.`);
    }

    const workspaceRootPath = run?.config.workspaceId?.trim()
      ? normalizeOptionalNonEmptyString(
          (await this.workspaceManager.getOrCreateRunWorkspace(run.config.workspaceId)).getBasePath(),
        )
      : normalizeOptionalNonEmptyString(fallbackRuntimeContext?.workspaceRootPath);

    const applicationExecutionContext = run?.config.applicationExecutionContext
      ?? fallbackRuntimeContext?.applicationExecutionContext
      ?? null;

    const pathResolution = await resolvePublishedArtifactSourcePath(input.path, workspaceRootPath);
    if (!pathResolution.ok) {
      throw new Error(pathResolution.message);
    }
    const { canonicalPath, sourceAbsolutePath } = pathResolution;

    const sourceStat = await fs.stat(sourceAbsolutePath).catch(() => null);
    if (!sourceStat?.isFile()) {
      throw new Error(`Published artifact path '${canonicalPath}' does not resolve to a readable regular file.`);
    }

    const projection = await this.projectionStore.readProjection(memoryDir);
    const publishedAt = new Date().toISOString();
    const revisionId = randomUUID();
    const { artifactId } = buildPublishedArtifactIdentity(input.runId, canonicalPath);
    const description = normalizeOptionalDescription(input.description);
    const artifactType = normalizePublishedArtifactType(inferArtifactType(canonicalPath));

    const snapshot = await this.snapshotStore.snapshotArtifact({
      memoryDir,
      revisionId,
      sourceAbsolutePath,
    }).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Published artifact path '${canonicalPath}' could not be snapshotted: ${message}`);
    });

    let projectionPersisted = false;
    let clonedSummary: PublishedArtifactSummary;
    try {
      const nextProjection = this.buildNextProjection({
        projection,
        artifactId,
        runId: input.runId,
        canonicalPath,
        description,
        artifactType,
        revisionId,
        publishedAt,
        snapshotRelativePath: snapshot.snapshotRelativePath,
        sourceFileName: snapshot.sourceFileName,
      });
      await this.projectionStore.writeProjection(memoryDir, nextProjection);
      projectionPersisted = true;
      const summary = nextProjection.summaries.find((candidate) => candidate.id === artifactId);
      if (!summary) {
        throw new Error(`Published artifact '${artifactId}' was not persisted.`);
      }

      clonedSummary = structuredClone(summary);
    } catch (error) {
      if (!projectionPersisted) {
        await this.snapshotStore.deleteRevisionSnapshot(
          memoryDir,
          snapshot.snapshotRelativePath,
        ).catch(() => undefined);
      }
      throw error;
    }

    if (run) {
      await run.publishEvent({
        eventType: AgentRunEventType.ARTIFACT_PERSISTED,
        runId: run.runId,
        statusHint: null,
        payload: structuredClone(clonedSummary) as Record<string, unknown>,
      });
    } else if (emitArtifactPersisted) {
      await emitArtifactPersisted(structuredClone(clonedSummary));
    } else {
      throw new Error(`Run '${input.runId}' is not active.`);
    }

    const relay = !run && applicationExecutionContext
      ? this.profiles.executionProfile(profileKindOf({ applicationExecutionContext })).artifactRelay
      : null;
    if (relay && applicationExecutionContext) {
      await relay.relayArtifactForExecutionContext({
        runId: input.runId,
        applicationExecutionContext,
        artifact: structuredClone(clonedSummary),
      });
    }

    return clonedSummary;
  }


  async publishManyForRun(
    input: PublishedArtifactPublicationRequest,
  ): Promise<PublishedArtifactSummary[]> {
    if (!Array.isArray(input.artifacts) || input.artifacts.length === 0) {
      throw new Error("At least one published artifact is required.");
    }

    const summaries: PublishedArtifactSummary[] = [];
    for (const artifact of input.artifacts) {
      const publishedArtifact = await this.publishForRun({
        runId: input.runId,
        path: artifact.path,
        description: artifact.description ?? null,
        fallbackRuntimeContext: input.fallbackRuntimeContext ?? null,
      });
      summaries.push(publishedArtifact);
    }
    return summaries;
  }

  private buildNextProjection(input: {
    projection: PublishedArtifactProjection;
    artifactId: string;
    runId: string;
    canonicalPath: string;
    description: string | null;
    artifactType: PublishedArtifactSummary["type"];
    revisionId: string;
    publishedAt: string;
    snapshotRelativePath: string;
    sourceFileName: string;
  }): PublishedArtifactProjection {
    const nextProjection = cloneProjection(input.projection);
    const existingSummaryIndex = nextProjection.summaries.findIndex((summary) => summary.id === input.artifactId);
    const existingSummary = existingSummaryIndex >= 0 ? nextProjection.summaries[existingSummaryIndex] : null;

    const nextSummary: PublishedArtifactSummary = {
      id: input.artifactId,
      runId: input.runId,
      path: input.canonicalPath,
      type: input.artifactType,
      status: "available",
      description: input.description,
      revisionId: input.revisionId,
      createdAt: existingSummary?.createdAt ?? input.publishedAt,
      updatedAt: input.publishedAt,
    };

    const nextRevision: PublishedArtifactRevision = {
      revisionId: input.revisionId,
      artifactId: input.artifactId,
      runId: input.runId,
      path: input.canonicalPath,
      type: input.artifactType,
      description: input.description,
      createdAt: input.publishedAt,
      snapshotRelativePath: input.snapshotRelativePath,
      sourceFileName: input.sourceFileName,
    };

    if (existingSummaryIndex >= 0) {
      nextProjection.summaries.splice(existingSummaryIndex, 1, nextSummary);
    } else {
      nextProjection.summaries.push(nextSummary);
    }
    nextProjection.revisions.push(nextRevision);
    return nextProjection;
  }
}
