import type { ApplicationConversationSwitches } from '@autobyteus/agent-presentation-contracts'
import type { ApplicationLaunchSetupTranslate } from '~/utils/application/applicationLaunchProfile'

const KEY = 'applications.components.applications.ApplicationLaunchSetupPanel'

/** What an agent's or team's entry says after its Save or Reset. */
export type ApplicationSaveMessage = Readonly<{
  text: string
  /** A conversation could not switch: the message is not shown as a success. */
  failed: boolean
  /** It tells of conversations already there, not only that the choice is stored. */
  aboutConversations: boolean
}>

/** Autobyteus-98: that the choice is stored (`stored`), then what happened to the conversations already there. */
export const buildApplicationSaveMessage = (
  stored: string,
  switches: ApplicationConversationSwitches,
  t: ApplicationLaunchSetupTranslate,
): ApplicationSaveMessage => {
  const sentence = (name: string, count: number, params: Record<string, string> = {}): string =>
    t(`${KEY}.${name}${count === 1 ? 'One' : 'Many'}`, { count, ...params })
  const sentences = [
    ...(switches.switched ? [sentence('conversationsSwitched', switches.switched)] : []),
    ...(switches.waiting ? [sentence('conversationsWaiting', switches.waiting)] : []),
    ...switches.notSwitched.map(({ count, reason }) =>
      // The sentence around the reason ends it.
      sentence('conversationsNotSwitched', count, { reason: reason.trim().replace(/[.。]+$/, '') })),
  ]
  return {
    // A Chinese full stop needs no space after it.
    text: [stored, ...sentences].reduce((text, next) => `${text}${text.endsWith('。') ? '' : ' '}${next}`),
    failed: switches.notSwitched.length > 0,
    aboutConversations: sentences.length > 0,
  }
}
