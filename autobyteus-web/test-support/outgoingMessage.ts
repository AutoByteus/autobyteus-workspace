import type { OutgoingUserMessage, ReturnableDraft } from '~/types/workspace/outgoingUserMessage'

export const outgoing = (
  text: string,
  attachments: OutgoingUserMessage['attachments'] = [],
  requestedMentions: ReturnableDraft['requestedMentions'] = [],
): OutgoingUserMessage => ({
  text, attachments, draft: { requirement: text, requestedSkillNames: [], requestedMentions },
})
