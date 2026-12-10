import { LiveAgentRoots } from "../agent-collaboration/execution/services/live-agent-roots.js";
import { getActiveCollaborationRootDirectory } from "../agent-collaboration/execution/services/active-collaboration-root-directory.js";
import { FailedTurnContinuation } from "../agent-execution/turn-failures/failed-turn-continuation.js";
import type { TurnFailureStore } from "../agent-execution/turn-failures/turn-failure-store.js";
import { AgentMemoryLocationService } from "../agent-memory/services/agent-memory-location-service.js";
import type { StandaloneRunCommandPort, StandaloneRunLifecyclePort } from "../agent-execution/services/standalone-run-ports.js";
import { ContinueTurnCommand } from "../services/agent-streaming/continue-turn-command.js";
import type { CollaborationRootResolver } from "./collaboration-root-resolver.js";
import { liveAgentRootOf } from "./live-agent-root-of.js";

/**
 * The user's Continue on a failed turn (autobyteus-83 DS-007), composed once for the three view streams: the continuation
 * over the live roots (`LiveAgentRoots`, which switches an agent in place and posts a notice to it) and the store's one
 * claim per failure, the agent stream's command, and the Org stream's way to name a member's folder (a Team's member
 * names its own through its root).
 */
export const composeFailedTurnContinuation = (input: Readonly<{
  memoryDir: string;
  store: TurnFailureStore;
  rootResolver: CollaborationRootResolver;
  standaloneRuns: Pick<StandaloneRunCommandPort, "inputRefusal"> & Pick<StandaloneRunLifecyclePort, "resolveRootAndEnsureAgent">;
}>) => {
  const roots = new LiveAgentRoots({
    roots: getActiveCollaborationRootDirectory(),
    liveRoot: (root) => {
      const resolved = input.rootResolver.resolveActive(root);
      return resolved ? liveAgentRootOf(resolved) : null;
    },
  });
  const continuation = new FailedTurnContinuation({ store: input.store, roots });
  const locations = new AgentMemoryLocationService({ memoryDir: input.memoryDir });
  return Object.freeze({
    continuation,
    agentStreamCommand: new ContinueTurnCommand({ standaloneRuns: input.standaloneRuns, continuation }),
    orgMemberMemoryDir: (orgRunId: string, agentRunId: string): Promise<string | null> =>
      locations.resolveRootAgentMemoryDir({ kind: "agent_org", runId: orgRunId }, agentRunId),
  });
};
