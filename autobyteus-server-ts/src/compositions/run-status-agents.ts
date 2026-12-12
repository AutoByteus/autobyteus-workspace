import type { DelegationIndex } from "../agent-collaboration/delegation/delegation-index.js";
import type { RootExecutionIdentity } from "../agent-collaboration/execution/domain/root-execution-identity.js";
import type { AgentMemoryLocationService } from "../agent-memory/services/agent-memory-location-service.js";
import type { RunOwnAgentsReader } from "../run-history/store/run-own-agents-reader.js";

type RootKind = "agent" | "agent_team" | "agent_org";

/**
 * The run status feed's offline list of a run (`RunStatusSources.agentsOf`, autobyteus-83): each local agent its rows show,
 * with the folder it keeps its memory in (an offline agent's open failure is read there). A Team's and an agent run's come
 * from the delegation census. An Org container hosts no agent in that census (its units' agents belong to their own runs),
 * yet its rows show them: its list is its tree's agents (SR-013), each with the folder its unit run's listing gives.
 */
export const createRunStatusAgentsOf = (deps: Readonly<{
  tree: Pick<DelegationIndex, "agentsOf">;
  ownFiles: Pick<RunOwnAgentsReader, "orgUnitAgentsOf">;
  memoryLocations: Pick<AgentMemoryLocationService, "listRootAgentMemoryDirs">;
}>) => {
  const dirsOf = (kind: RootKind, runId: string): Promise<ReadonlyMap<string, string>> => deps.memoryLocations.listRootAgentMemoryDirs({ kind, runId })
    .catch((error: unknown) => { console.warn(`Run '${runId}': its agents' folders could not be read: ${String(error)}`); return new Map<string, string>(); });

  return async (run: RootExecutionIdentity): Promise<readonly Readonly<{ agentRunId: string; memoryDir: string | null }>[]> => {
    if (run.rootSubjectKind === "agent_org") {
      // One listing per unit root: a Team unit's members share one.
      const units = new Map<string, Promise<ReadonlyMap<string, string>>>();
      return Promise.all((await deps.ownFiles.orgUnitAgentsOf(run.rootRunId)).map(async ({ agentRunId, unitRoot }) => {
        if (!units.has(unitRoot.rootRunId)) units.set(unitRoot.rootRunId, dirsOf(unitRoot.rootSubjectKind, unitRoot.rootRunId));
        return { agentRunId, memoryDir: (await units.get(unitRoot.rootRunId)!).get(agentRunId) ?? null };
      }));
    }
    const dirs = await dirsOf(run.rootSubjectKind, run.rootRunId);
    return (await deps.tree.agentsOf(run)).map((agent) => ({ agentRunId: agent.agentRunId, memoryDir: dirs.get(agent.agentRunId) ?? null }));
  };
};
