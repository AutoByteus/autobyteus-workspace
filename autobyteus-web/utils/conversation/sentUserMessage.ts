import { parseCollaboratorMentionNote } from '@autobyteus/agent-presentation-contracts'
import { skillRequestInstruction } from '~/utils/skills/skillRequestInstruction'

import { withoutAppNote } from '~/utils/appBuilder/appMessageNote'
import { readAnswers } from '~/utils/userActionRequests/answerMessage'
import type { AnswerPart } from '~/types/userActionRequests'

export type SentUserMessagePresentation = Readonly<{
  answers: readonly AnswerPart[]
  skillNames: readonly string[]
  /** The user's own words, without the skill instruction or the server's mention note. */
  text: string
  mentionNames: readonly string[]
}>

/**
 * How a sent user message reads: the skill instruction prefix and the server-composed
 * `[Mentioned agents]` note (or the earlier `[Mentioned collaborators]` form) are wrapper text, not the user's words.
 */
export const presentSentUserMessage = (
  content: string,
  localMentionNames: readonly string[] = [],
): SentUserMessagePresentation => {
  const skill = skillRequestInstruction.parse(content)
  const afterSkill = skill ? skill.text : content
  const note = parseCollaboratorMentionNote(afterSkill)
  return Object.freeze({
    skillNames: skill?.skillNames ?? [],
    ...readAnswers(withoutAppNote(note ? note.text : afterSkill)),
    mentionNames: [...new Set([...(note?.collaborators.map((entry) => entry.name) ?? []), ...localMentionNames])],
  })
}
