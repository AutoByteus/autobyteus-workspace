import type {
  ApplicationRequiredExtension,
  ApplicationRequiredExtensionState,
} from '@autobyteus/application-sdk-contracts'
import type { ApplicationLaunchSetupTranslate } from '~/utils/application/applicationLaunchProfile'
import { autobyteusUpdateLink } from '~/utils/autobyteusUpdateLink'
import { joinNames } from '~/utils/joinNames'

const KEY = 'applications.components.applications.ApplicationRequiredExtensions'

type Missing = ApplicationRequiredExtension & Readonly<{ state: Exclude<ApplicationRequiredExtensionState, 'ready'> }>

/** What the user can do about each state: the link's words, and the same in words where the screen has no link. */
const ACTIONS: Readonly<Record<Missing['state'], Readonly<{ link: string | null; advice: string | null }>>> = {
  notInstalled: { link: 'installLink', advice: 'installThere' },
  off: { link: 'turnOnLink', advice: 'turnOnThere' },
  notReady: { link: 'seeLink', advice: null },
  needsNewerAutoByteus: { link: 'updateLink', advice: 'updateThere' },
  notAvailable: { link: null, advice: null },
}

export type ApplicationRequiredExtensionLine = Readonly<{
  id: string
  sentence: string
  /** Between the sentence and what follows it: nothing after a full-width full stop. */
  gap: '' | ' '
  link: Readonly<{ text: string; to: string }> | null
  /** What to do, in words, where the screen has no link. */
  advice: string | null
}>

export type ApplicationRequiredExtensionsNoticeModel = Readonly<{
  title: string
  lines: readonly ApplicationRequiredExtensionLine[]
  effect: string
  /** False when checking again cannot change anything: every extension named is not available. */
  canCheckAgain: boolean
}>

/**
 * The words of "this application needs an extension" (autobyteus-72): one line for each required extension that is not
 * ready. `null` when none is missing. It only informs: nothing is blocked by it.
 */
export const buildRequiredExtensionsNotice = (input: {
  extensions: readonly ApplicationRequiredExtension[]
  appName: string
  /** The node's name when the screen shows another computer's node; `null`: this computer. Decides the words only. */
  nodeName: string | null
  /** Whether this screen has Settings to link to. Decides the links only. */
  linksToSettings: boolean
  /** Whether this window is this computer's own: where "Update AutoByteus" leads. */
  isEmbeddedWindow: boolean
  locale: string
  t: ApplicationLaunchSetupTranslate
}): ApplicationRequiredExtensionsNoticeModel | null => {
  const missing = input.extensions.filter((extension): extension is Missing => extension.state !== 'ready')
  if (!missing.length) return null
  const { t, appName, nodeName, locale } = input
  const nameOf = (extension: Missing): string => extension.nameTranslations?.[locale] ?? extension.name
  const settingsLink = (extension: Missing): string => (extension.state === 'needsNewerAutoByteus'
    ? autobyteusUpdateLink(input.isEmbeddedWindow)
    : `/settings?section=extensions&extension=${encodeURIComponent(extension.id)}`)

  const lines = missing.map((extension): ApplicationRequiredExtensionLine => {
    const params = { extension: nameOf(extension) }
    const sentence = nodeName
      ? t(`${KEY}.${extension.state}Node`, { ...params, node: nodeName })
      : t(`${KEY}.${extension.state}`, params)
    const actions = ACTIONS[extension.state]
    return {
      id: extension.id,
      sentence,
      gap: sentence.endsWith('。') ? '' : ' ',
      link: input.linksToSettings && actions.link
        ? { text: t(`${KEY}.${actions.link}`), to: settingsLink(extension) }
        : null,
      advice: !input.linksToSettings && actions.advice ? t(`${KEY}.${actions.advice}`) : null,
    }
  })
  return {
    title: t(`${KEY}.title`, { app: appName, extensions: joinNames(missing.map(nameOf), locale) }),
    lines,
    effect: t(`${KEY}.effect`, { app: appName }),
    canCheckAgain: missing.some((extension) => extension.state !== 'notAvailable'),
  }
}
