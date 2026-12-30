import type { ContextFilePath } from '~/types/conversation'
import type { RequestedCollaboratorMention } from '~/utils/collaborators/collaboratorMentionText'

export type ReturnableDraft = Readonly<{
  requirement: string
  requestedSkillNames: readonly string[]
  requestedMentions: readonly RequestedCollaboratorMention[]
}>

export type OutgoingUserMessage = Readonly<{
  text: string
  attachments: readonly ContextFilePath[]
  /** What comes back to the composer on failed delivery. A card leaves the composer alone. */
  draft: ReturnableDraft | null
}>

export type SendOutcome = 'delivered' | 'not_delivered'
