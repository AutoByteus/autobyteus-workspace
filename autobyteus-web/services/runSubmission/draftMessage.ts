import type { AgentContext } from '~/types/agent/AgentContext'
import type { OutgoingUserMessage } from '~/types/workspace/outgoingUserMessage'
import { mentionsPresentInText } from '~/utils/collaborators/collaboratorMentionText'

/** Snapshot the box before delivery. Only the user's own words can mention a collaborator. */
export const draftMessage = (context: AgentContext): OutgoingUserMessage => ({
  text: context.requirement,
  attachments: [...context.contextFilePaths],
  draft: {
    requirement: context.requirement,
    requestedSkillNames: [...context.requestedSkillNames],
    requestedMentions: mentionsPresentInText(context.requirement, context.requestedMentions),
  },
})
