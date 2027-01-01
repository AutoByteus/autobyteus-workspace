import { MessageNotDeliveredError } from '~/services/runSubmission/messageNotDelivered'
import type { OutgoingUserMessage, ReturnableDraft } from '~/types/workspace/outgoingUserMessage'

export const outgoing = (
  text: string,
  attachments: OutgoingUserMessage['attachments'] = [],
  requestedMentions: ReturnableDraft['requestedMentions'] = [],
): OutgoingUserMessage => ({
  text, attachments, draft: { requirement: text, requestedSkillNames: [], requestedMentions },
})

/** The transport results a card can get, with a different message still in the box. */
export const cardSendCases = [
  ['delivered', null],
  ['not_sent', new MessageNotDeliveredError('not_sent', 'not bound')],
  ['unknown', new MessageNotDeliveredError('unknown', 'connection lost')],
  ['refused', new Error('Node refused the answer')],
] as const

export const boxBesideCard = () => ({
  requirement: 'Keep this for @Writer',
  requestedSkillNames: ['editor'],
  requestedMentions: [{ kind: 'agent', name: 'Writer', definitionId: 'writer' }],
  contextFilePaths: [{ kind: 'workspace_path', id: 'notes', locator: '/notes', displayName: 'notes', type: 'Text' }],
  messageNotDelivered: 'not_sent',
})
