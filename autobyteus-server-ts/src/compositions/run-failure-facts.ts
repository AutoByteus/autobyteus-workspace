import { AgentMemoryLocationService } from "../agent-memory/services/agent-memory-location-service.js";
import { AgentOrgExecutionTreeLocationService } from "../agent-org-execution/services/agent-org-execution-tree-location-service.js";
import type { RunFailureFacts, RunRootRef } from "../model-routing/services/switch-proposals.js";
import { AgentRunMetadataStore } from "../run-history/store/agent-run-metadata-store.js";
import { createStoredTeamRunExecutionTreeLocationService } from "../run-history/services/team-run-execution-tree-location-service.js";

/**
 * The read-only facts of a failed run for its card (autobyteus-771 AR-007), whether its agent is active or not: its memory
 * folder (where its failed turns are), its agent definition, whether an application owns it, and its workspace. A
 * standalone or application run's folder is the one its record is in (`getStandaloneLocation`, the continuation's rule:
 * it holds before the agent is ready); a Team or Org member's comes from its root's stored tree, with its definition and workspace
 * from its node there. The listener and card share the live ownership fact; only a stopped run uses its stored
 * application binding. Null when the root does not hold the run.
 */
export const createRunFailureFacts = (memoryDir: string, liveApplicationOwned: (agentRunId: string) => boolean | null): RunFailureFacts => {
  const metadata = new AgentRunMetadataStore(memoryDir);
  const locations = new AgentMemoryLocationService({ memoryDir });
  const teams = createStoredTeamRunExecutionTreeLocationService(memoryDir);
  const orgs = new AgentOrgExecutionTreeLocationService({ memoryDir });
  const of = async (root: RunRootRef, agentRunId: string) => {
    if (root.kind === "agent") {
      if (root.runId !== agentRunId) return null;
      const stored = await metadata.readMetadata(agentRunId);
      if (!stored) return null;
      return Object.freeze({
        memoryDir: locations.getStandaloneLocation({ agentRunId, storedMemoryDir: stored.memoryDir }).memoryDir,
        agentDefinitionId: stored.agentDefinitionId,
        applicationOwned: liveApplicationOwned(agentRunId) ?? Boolean(stored.applicationExecutionContext),
        workspaceRootPath: stored.workspaceRootPath || null,
      });
    }
    const located = root.kind === "agent_team"
      ? await teams.findAgent({ rootTeamRunId: root.runId, agentRunId })
      : await orgs.findAgent({ rootRunId: root.runId, agentRunId });
    const node = located?.configuredPlacement;
    if (!located || !node) return null;
    return Object.freeze({
      memoryDir: located.memoryDir,
      agentDefinitionId: node.agentDefinitionId,
      applicationOwned: liveApplicationOwned(agentRunId) ?? Boolean(located.tree.applicationBinding),
      workspaceRootPath: node.launchConfiguration.workspaceRootPath ?? null,
    });
  };
  return Object.freeze({ of });
};
