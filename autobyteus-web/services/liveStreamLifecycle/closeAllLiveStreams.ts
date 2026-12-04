import { useAgentRunStore } from '~/stores/agentRunStore'
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore'
import { useAgentRunCollaborationStore } from '~/stores/agentRunCollaborationStore'
import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore'
import { useWorkspaceStore } from '~/stores/workspace'
import { useRunStatusStore } from '~/stores/runStatusStore'
import { useDelegatedRunsStore } from '~/stores/delegatedRunsStore'
import { releaseAllMemberStreams } from '~/services/agentStreaming/memberAgentStreams'

/**
 * Closes every live stream this page holds, and the reconnection of each: agent runs, Team runs, collaboration hosts,
 * Orgs, Team and Org members' own streams (autobyteus-688 C-6, F-API-9: delegated Teams' members too), peer runs (G-D1),
 * file explorers and the run-status connection (autobyteus-435 REQ-010 (b); autobyteus-461 CR-461-096). The phone calls it when its session ends, so a page whose
 * credential is gone sends nothing more to the node. Each registry closes its own streams; nothing here reaches a
 * service. Stores never import this file.
 */
export const closeAllLiveStreams = (): void => {
  useAgentRunStore().disconnectAllAgentStreams()
  useAgentTeamRunStore().disconnectAllTeamStreams()
  useAgentRunCollaborationStore().releaseAll()
  useAgentOrgContextsStore().releaseAll()
  releaseAllMemberStreams()
  useDelegatedRunsStore().releasePeers()
  useWorkspaceStore().disconnectAllFileExplorerLiveStreams()
  useRunStatusStore().suspend()
}
