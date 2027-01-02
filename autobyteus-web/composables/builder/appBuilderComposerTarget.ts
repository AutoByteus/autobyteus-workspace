import type { ComposerTarget } from '~/composables/agentInput/useComposerTarget'
import { launchAgentChat, launchTeamChat, type ChatLaunchNavigate, type DraftLaunchDeps } from '~/services/chat/chatLaunchService'
import { draftMessage } from '~/services/runSubmission/draftMessage'
import { appBuilderLastModel, useAppBuilderStore } from '~/stores/appBuilderStore'
import type { AgentContext } from '~/types/agent/AgentContext'
import type { RunDraft } from '~/types/chat/RunDraft'
import type { OutgoingUserMessage } from '~/types/workspace/outgoingUserMessage'
import { useBuiltAppsStore, type BuiltApp } from '~/stores/builtAppsStore'
import { withAppNote } from '~/utils/appBuilder/appMessageNote'
import { sendDraftToRun } from '~/services/chat/sendDraftToRun'
import { clearDraftStarting, markDraftStarting } from '~/stores/runDraftEditing'
import { buildAgentDraftContextFileOwner } from '~/utils/contextFiles/contextFileOwner'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

export function appBuilderMessage(context: AgentContext, app: BuiltApp | null): OutgoingUserMessage {
  const message = draftMessage(context)
  if (!app) return message
  const visible = app.name + localizationRuntime.translate('appBuilder.field.join') + message.text
  return { ...message, text: withAppNote(visible, app),
    draft: { ...message.draft!, requirement: visible, requestedMentions: [] } }
}

export const createAppBuilderComposerTarget = (
  draft: RunDraft,
  deps: { navigate: ChatLaunchNavigate },
): ComposerTarget => Object.freeze({
  key: draft.context.state.runId,
  context: draft.context,
  draftOwner: buildAgentDraftContextFileOwner(draft.context.state.runId),
  access: 'draft',
  send: async () => {
    if (draft.starting) return
    const store = useAppBuilderStore()
    const app = store.subject
    const finishSent = (sent: RunDraft) => store.finishSent(sent)
    if (app) {
      if (!draft.context.requirement.trim()) return
      markDraftStarting(draft)
      let runId: string | null
      try {
        runId = await useBuiltAppsStore().readOpenConversation(app.id)
      } finally {
        clearDraftStarting(draft)
      }
      if (runId) {
        return sendDraftToRun(draft, { runId, text: withAppNote(draft.context.requirement, app),
          navigate: deps.navigate, finishSent })
      }
    }
    const launch: DraftLaunchDeps = {
      navigate: deps.navigate,
      message: context => appBuilderMessage(context, app),
      builderStart: { page: 'appBuilder', title: app?.name ?? null },
      rememberModel: appBuilderLastModel.write,
      finishSent,
    }
    if (draft.target.kind === 'team') await launchTeamChat(draft, launch)
    else await launchAgentChat(draft, launch)
  },
})
