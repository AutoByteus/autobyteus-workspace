import { afterEach, describe, expect, it } from 'vitest'
import { useLocalization } from '~/composables/useLocalization'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import type { ExtensionDesktop, UserDesktop } from '~/types/extensions'
import { extensionDesktopText } from '~/utils/extensionDesktopText'

/** autobyteus-94: why an extension that needs a desktop is not available, in each language the app has. */
const GNOME_48: ExtensionDesktop = { name: 'GNOME', session: 'wayland', minVersion: '48' }
const KDE: UserDesktop = { name: 'KDE', version: null, session: 'wayland' }

const say = async (
  locale: 'en' | 'zh-CN', userDesktop: UserDesktop | null, required: ExtensionDesktop[] = [GNOME_48], onWindows = false,
) => {
  await localizationRuntime.setPreference(locale)
  return extensionDesktopText({ required, userDesktop, onWindows }, useLocalization().t, locale)
}

describe('extensionDesktopText', () => {
  afterEach(async () => localizationRuntime.setPreference('en'))

  it.each([
    ['another desktop', KDE,
      'This computer runs KDE with Wayland.', '本电脑运行的是使用 Wayland 的 KDE。'],
    ['an older GNOME', { name: 'GNOME', version: '46.0', session: 'wayland' },
      'This computer runs GNOME 46.0 with Wayland.', '本电脑运行的是使用 Wayland 的 GNOME 46.0。'],
    ['no desktop', null,
      'AutoByteus does not see a desktop here.', 'AutoByteus 在这里看不到桌面。'],
  ])('says what it works on and, for %s, what this computer runs', async (_name, userDesktop, english, chinese) => {
    expect(await say('en', userDesktop)).toBe(`Works on GNOME 48 or newer with Wayland. ${english}`)
    expect(await say('zh-CN', userDesktop)).toBe(`适用于使用 Wayland 的 GNOME 48 或更高版本。${chinese}`)
  })

  it('says the computer runs Windows in the Windows app\'s own window, where the node sees no desktop', async () => {
    expect(await say('en', null, [GNOME_48], true)).toBe('Works on GNOME 48 or newer with Wayland. This computer runs Windows.')
    expect(await say('zh-CN', null, [GNOME_48], true)).toBe('适用于使用 Wayland 的 GNOME 48 或更高版本。本电脑运行的是 Windows。')
  })

  it('names the desktop the node sees, when it sees one, in any window', async () => {
    expect(await say('en', KDE, [GNOME_48], true)).toContain('This computer runs KDE with Wayland.')
  })

  it('joins several desktops with "or"', async () => {
    const required: ExtensionDesktop[] = [GNOME_48, { name: 'KDE', session: 'x11', minVersion: null }]
    expect(await say('en', null, required)).toContain('Works on GNOME 48 or newer with Wayland or KDE with X11.')
    expect(await say('zh-CN', null, required)).toContain('适用于使用 Wayland 的 GNOME 48 或更高版本或使用 X11 的 KDE。')
  })

  it('leaves out a version or session type that is not said, and a session type other than Wayland or X11', async () => {
    const required: ExtensionDesktop[] = [{ name: 'GNOME', session: null, minVersion: null }]
    const seen: UserDesktop = { name: 'XFCE', version: null, session: 'tty' }
    expect(await say('en', seen, required)).toBe('Works on GNOME. This computer runs XFCE.')
    expect(await say('zh-CN', seen, required)).toBe('适用于 GNOME。本电脑运行的是 XFCE。')
  })
})
