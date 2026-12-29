import { inject, type InjectionKey } from 'vue'
import { useRunTreeStore } from '~/stores/runTreeStore'
import type { MarkdownImageResourceResolver } from '~/utils/markdownImageResource'

/** "This file is on {{node}}, where this run runs." (autobyteus-471 REQ-003). */
export const FILE_ON_OTHER_NODE_MESSAGE_KEY =
  'workspace.components.conversation.segments.renderer.MarkdownRenderer.file_on_other_node'

/**
 * Where a run's file paths are when another node runs it (autobyteus-471 REQ-003): that node's name, and this window
 * reads none of them; null for a run of this node. The one decision for a conversation's file links, path attachments
 * and pictures, on the desktop and on the phone; the node is its tree row's (autobyteus-461 G-D1).
 */
export const remoteRunFileNode = (agentRunId: string | null | undefined): string | null =>
  useRunTreeStore().peerRunOf(agentRunId)?.nodeName ?? null

/**
 * The run view a conversation is shown in (`AgentEventMonitor`), for the files its messages name: `refuseRemoteRunPath`
 * shows the other-node message on the view's file status line and answers true when the view's run is a remote run (its
 * paths are not this window's node's), false otherwise; `imageResourceResolver` says how a message's pictures load
 * (autobyteus-1002).
 */
export type RunViewFiles = Readonly<{
  refuseRemoteRunPath: () => boolean
  imageResourceResolver: MarkdownImageResourceResolver
}>

export const RUN_VIEW_FILES_KEY: InjectionKey<RunViewFiles> = Symbol('runViewFiles')

/** The run view around this component; null outside one. */
export const useRunViewFiles = (): RunViewFiles | null => inject(RUN_VIEW_FILES_KEY, null)
