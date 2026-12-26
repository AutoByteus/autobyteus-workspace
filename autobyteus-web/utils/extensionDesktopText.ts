import type { TranslationKey, TranslationParams } from '~/localization/runtime/types'
import type { ExtensionDesktop, UserDesktop } from '~/types/extensions'

type Translate = (key: TranslationKey, params?: TranslationParams) => string

/** A session type the sentence names; another value of the system's is left out. */
const SESSION_NAMES: Readonly<Record<string, string>> = { wayland: 'Wayland', x11: 'X11' }

/**
 * Why an extension that needs a desktop is not available here, in the app's language (autobyteus-94): the desktops it
 * works on, then what this computer runs. Whether a desktop fits is the node's answer (`notAvailableReason`), not made
 * here. In the Windows app's own window the node sees no desktop, and the sentence says the computer runs Windows.
 */
export const extensionDesktopText = (
  input: Readonly<{ required: readonly ExtensionDesktop[]; userDesktop: UserDesktop | null; onWindows: boolean }>,
  t: Translate, locale: string,
): string => {
  const withSession = (desktop: string, session: string | null): string => {
    const shown = session ? SESSION_NAMES[session] : undefined
    return shown ? t('extensions.card.desktop.withSession', { desktop, session: shown }) : t('extensions.card.desktop.plain', { desktop })
  }
  const required = input.required.map(({ name, session, minVersion }) =>
    withSession(minVersion ? t('extensions.card.desktop.minVersion', { name, version: minVersion }) : name, session))
  const seen = input.userDesktop
  const computer = seen
    ? t('extensions.card.desktop.runs', { desktop: withSession(seen.version ? `${seen.name} ${seen.version}` : seen.name, seen.session) })
    : t(input.onWindows ? 'extensions.card.desktop.windows' : 'extensions.card.desktop.none')
  const desktops = new Intl.ListFormat(locale, { type: 'disjunction' }).format(required)
  return t('extensions.card.desktop.sentence', { worksOn: t('extensions.card.desktop.worksOn', { desktops }), computer })
}
