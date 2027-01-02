import { openAgentRun } from '~/services/runOpen/agentRunOpenCoordinator'
import { buildAgentRunChatRoute } from '~/services/workspace/workspaceNavigationService'
import { draftMessage } from '~/services/runSubmission/draftMessage'
import { useAgentRunStore } from '~/stores/agentRunStore'
import { useWorkspaceStore } from '~/stores/workspace'
import { markDraftStarting, clearDraftStarting } from '~/stores/runDraftEditing'
import type { RunDraft } from '~/types/chat/RunDraft'
import { buildAgentDraftContextFileOwner } from '~/utils/contextFiles/contextFileOwner'
import { skillRequestInstruction } from '~/utils/skills/skillRequestInstruction'
import type { ChatLaunchNavigate } from './chatLaunchService'

/** Outside the run's composer. Neither opening it nor submitting files may take over its draft. */
export async function sendDraftToRun(draft: RunDraft, input: {
  runId: string; text: string; navigate: ChatLaunchNavigate; finishSent: (sent: RunDraft) => void
}) {
  const { runId } = input
  const message = draftMessage(draft.context)
  const text = skillRequestInstruction.compose(draft.context.requestedSkillNames, input.text)
  markDraftStarting(draft)
  try {
    await openAgentRun({ runId, selectRun: false, fallbackAgentName: null,
      resolveWorkspaceMetadataByRootPath: path => useWorkspaceStore().resolveWorkspaceMetadataByRootPath(path) })
    await useAgentRunStore().sendUserInputAndSubscribe({ text, attachments: message.attachments, draft: null }, runId,
      { attachmentDraftOwner: buildAgentDraftContextFileOwner(draft.context.state.runId) })
  } catch (error) {
    clearDraftStarting(draft)
    throw error
  }
  input.finishSent(draft)
  await input.navigate(buildAgentRunChatRoute(runId))
}
