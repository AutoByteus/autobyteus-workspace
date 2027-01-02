import type { ComposerTarget } from '~/composables/agentInput/useComposerTarget'
import { launchAgentChat, launchTeamChat, type ChatLaunchNavigate, type DraftLaunchDeps } from '~/services/chat/chatLaunchService'
import { draftMessage } from '~/services/runSubmission/draftMessage'
import { agentBuilderLastModel, useAgentBuilderStore } from '~/stores/agentBuilderStore'
import type { AgentContext } from '~/types/agent/AgentContext'
import type { RunDraft } from '~/types/chat/RunDraft'
import type { OutgoingUserMessage } from '~/types/workspace/outgoingUserMessage'
import { builderOrder, type BuilderSubject } from '~/utils/builder/builderOrder'
import { buildAgentDraftContextFileOwner } from '~/utils/contextFiles/contextFileOwner'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

/**
 * The first message of a conversation of the Agent Builder: the composed order, which also comes back to the field of the
 * conversation if it does not arrive. It names no collaborator: a mention there would hand the work to the agent named.
 */
export const agentBuilderMessage = (context: AgentContext, subject: BuilderSubject | null): OutgoingUserMessage => {
  const message = draftMessage(context)
  const text = builderOrder({ subject, ownText: context.requirement }, (key, params) => localizationRuntime.translate(key, params))
  return { ...message, text, draft: { ...message.draft!, requirement: text, requestedMentions: [] } }
}

/** The Agent Builder's composer target: the page's draft, and a send that starts a conversation of the builder. */
export const createAgentBuilderComposerTarget = (
  draft: RunDraft,
  deps: { navigate: ChatLaunchNavigate },
): ComposerTarget => Object.freeze({
  key: draft.context.state.runId,
  context: draft.context,
  draftOwner: buildAgentDraftContextFileOwner(draft.context.state.runId),
  access: 'draft',
  send: async () => {
    if (draft.starting) return
    // Who is in the field is read now: the chip can be taken out while the run is being prepared.
    const subject = useAgentBuilderStore().subject
    const launch: DraftLaunchDeps = {
      navigate: deps.navigate,
      message: (context) => agentBuilderMessage(context, subject),
      builderStart: { page: 'agentBuilder', title: subject?.name ?? null },
      rememberModel: agentBuilderLastModel.write,
      finishSent: (sent) => useAgentBuilderStore().finishSent(sent),
    }
    if (draft.target.kind === 'team') {
      await launchTeamChat(draft, launch)
      return
    }
    await launchAgentChat(draft, launch)
  },
})
