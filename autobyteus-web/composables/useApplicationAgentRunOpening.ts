// autobyteus-732 (DEC-013): open a run an application started in the normal run view, by the product's one run route
// (an agent in the chat view, a team in the workspace Team view). The run view shows it read-only (G); leaving the
// entered app this way keeps it running (REQ-002).
import { buildWorkspaceExecutionRoute } from '~/services/workspace/workspaceNavigationService'

export const useApplicationAgentRunOpening = () => {
  const openRun = (runId: string, runKind: 'AGENT' | 'AGENT_TEAM') => navigateTo(buildWorkspaceExecutionRoute(
    runKind === 'AGENT' ? { kind: 'agent', runId } : { kind: 'team', teamRunId: runId, agentRunId: null },
  ))
  return { openRun }
}
