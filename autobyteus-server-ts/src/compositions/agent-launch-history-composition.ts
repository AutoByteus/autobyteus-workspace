import { AgentMemoryLayout } from "../agent-memory/store/agent-memory-layout.js";
import { AgentLaunchHistory } from "../run-history/services/agent-launch-history.js";
import { AgentRunHistoryIndexStore } from "../run-history/store/agent-run-history-index-store.js";
import { AgentRunMetadataStore } from "../run-history/store/agent-run-metadata-store.js";
import { TeamRunExecutionTreeStore } from "../run-history/store/team-run-execution-tree-store.js";
import { TeamRunHistoryIndexStore } from "../run-history/store/team-run-history-index-store.js";

/** C-8's sources: the agent and Team history indexes, an Agent run's metadata and a Team's tree, read when needed. */
export const createAgentLaunchHistory = (memoryDir: string): AgentLaunchHistory => {
  const layout = new AgentMemoryLayout(memoryDir);
  const metadata = new AgentRunMetadataStore(memoryDir);
  const trees = new TeamRunExecutionTreeStore();
  return new AgentLaunchHistory({
    agentRows: () => new AgentRunHistoryIndexStore(memoryDir).listRows(),
    agentLaunch: async (runId) => {
      const stored = await metadata.readMetadata(runId);
      return stored ? { runtimeKind: stored.runtimeKind, llmModelIdentifier: stored.llmModelIdentifier } : null;
    },
    teamRows: async () => (await new TeamRunHistoryIndexStore(memoryDir).readIndexStrict()).rows,
    teamMembers: async (teamRunId) => {
      const tree = await trees.read(layout.getTeamDirPath({ rootTeamRunId: teamRunId, ancestorTeamRunIds: [] }), teamRunId);
      return (tree?.rootTeam.members ?? []).flatMap((member) => member.agentDefinitionId && member.launchConfiguration.runtimeKind
        && member.launchConfiguration.llmModelIdentifier
        ? [{ agentDefinitionId: member.agentDefinitionId, runtimeKind: member.launchConfiguration.runtimeKind,
          llmModelIdentifier: member.launchConfiguration.llmModelIdentifier }]
        : []);
    },
  });
};

