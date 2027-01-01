import type { ComposerTarget } from '~/composables/agentInput/useComposerTarget'
import { useChatDraftStore, type ChatDraft } from '~/stores/chatDraftStore'
import { launchAgentChat, launchTeamChat, type ChatLaunchNavigate, type DraftLaunchDeps } from '~/services/chat/chatLaunchService'
import { draftMessage } from '~/services/runSubmission/draftMessage'
import { writeChatLastModel } from '~/utils/chat/chatLastModelPreference'
import { buildAgentDraftContextFileOwner } from '~/utils/contextFiles/contextFileOwner'

/**
 * The New chat composer target: the unregistered draft context, uploads under
 * `agent_draft(<draft id>)`, and a send that launches the chat.
 */
export const createChatDraftComposerTarget = (
  draft: ChatDraft,
  deps: { navigate: ChatLaunchNavigate },
): ComposerTarget => {
  const launch: DraftLaunchDeps = {
    navigate: deps.navigate,
    message: draftMessage,
    agentBuilder: null,
    rememberModel: writeChatLastModel,
    finishSent: (sent) => useChatDraftStore().finishSentDraft(sent),
  }
  return Object.freeze({
    key: draft.context.state.runId,
    context: draft.context,
    draftOwner: buildAgentDraftContextFileOwner(draft.context.state.runId),
    access: 'draft',
    send: async () => {
      if (draft.target.kind === 'team') {
        await launchTeamChat(draft, launch)
        return
      }
      await launchAgentChat(draft, launch)
    },
  })
}
