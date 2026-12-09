import type { AgentRunManager } from "../../src/agent-execution/services/agent-run-manager.js";
import { PublishedArtifactPublicationService } from "../../src/services/published-artifacts/published-artifact-publication-service.js";
import { PublishedArtifactProjectionStore } from "../../src/services/published-artifacts/published-artifact-projection-store.js";
import { PublishedArtifactSnapshotStore } from "../../src/services/published-artifacts/published-artifact-snapshot-store.js";
import { getWorkspaceManager, type WorkspaceManager } from "../../src/workspaces/workspace-manager.js";

/** A run manager's profiles in a test with no Application profile: no relay for a run no longer live. */
export const NO_RELAY_PROFILES: Pick<AgentRunManager, "executionProfile"> = {
  executionProfile: () => ({ artifactRelay: null }) as never,
};

/**
 * A publisher as the process supervisor builds it (autobyteus-80 SR-005), over the given live runs; a test that only
 * registers the tool, or publishes for runs it owns, passes those runs.
 */
export const testPublishedArtifactPublisher = (input: Readonly<{
  activeRunReader?: Pick<AgentRunManager, "getActiveRun">;
  profiles?: Pick<AgentRunManager, "executionProfile">;
  workspaceManager?: WorkspaceManager;
}> = {}): PublishedArtifactPublicationService => new PublishedArtifactPublicationService({
  activeRunReader: input.activeRunReader ?? { getActiveRun: () => null },
  profiles: input.profiles ?? NO_RELAY_PROFILES,
  workspaceManager: input.workspaceManager ?? getWorkspaceManager(),
  projectionStore: new PublishedArtifactProjectionStore(),
  snapshotStore: new PublishedArtifactSnapshotStore(),
});
