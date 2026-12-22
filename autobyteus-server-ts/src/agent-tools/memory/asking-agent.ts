import { AgentRunManager } from "../../agent-execution/services/agent-run-manager.js";

/** The agent a tool call comes from. */
export type AskingAgent = Readonly<{ runId: string; agentDefinitionId: string }>;

/** Read from the active run on each call, never stored and never sent by the agent, so it cannot ask as another. */
export const askingAgentOf = (runId: string | null): AskingAgent => {
  const run = runId ? AgentRunManager.getInstance().getActiveRun(runId) : null;
  if (!run) throw new Error(`Agent run '${runId ?? ""}' is not active.`);
  return { runId: run.runId, agentDefinitionId: run.config.agentDefinitionId };
};
