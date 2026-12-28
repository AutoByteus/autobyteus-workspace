import { describe, expect, it } from 'vitest'
import type { ApplicationRequiredExtension, ApplicationRequiredExtensionState } from '@autobyteus/application-sdk-contracts'
import en from '~/localization/messages/en/applications'
import zh from '~/localization/messages/zh-CN/applications'
import { translateWith } from '~/test-support/applicationSetupFixtures'
import { buildRequiredExtensionsNotice } from '~/utils/application/applicationRequiredExtensionsNotice'

/** autobyteus-72: the words and links of "this application needs an extension", per state (design: Texts). */
const engine = (state: ApplicationRequiredExtensionState): ApplicationRequiredExtension => ({
  id: 'computer-engine', name: 'Computer Engine', nameTranslations: { 'zh-CN': '电脑引擎' }, state,
})
const voice = (state: ApplicationRequiredExtensionState): ApplicationRequiredExtension => ({
  id: 'voice-input', name: 'Voice Input', nameTranslations: null, state,
})

const build = (extensions: ApplicationRequiredExtension[], options: Partial<Parameters<typeof buildRequiredExtensionsNotice>[0]> = {}) =>
  buildRequiredExtensionsNotice({
    extensions, appName: 'Computer Desk', nodeName: null, linksToSettings: true, isEmbeddedWindow: true,
    locale: 'en', t: translateWith(en as Record<string, string>), ...options,
  })

const said = (model: ReturnType<typeof build>) => model!.lines.map((line) =>
  [line.sentence, line.link?.text ?? line.advice].filter(Boolean).join(line.gap))

const SETTINGS = '/settings?section=extensions&extension=computer-engine'

describe('buildRequiredExtensionsNotice', () => {
  it('says nothing when the application requires none or every one is ready', () => {
    expect(build([])).toBeNull()
    expect(build([engine('ready'), voice('ready')])).toBeNull()
  })

  it.each([
    ['notInstalled', 'Computer Engine isn\'t installed on this computer. Install it in Settings → Extensions', SETTINGS],
    ['off', 'Computer Engine is turned off. Turn it on in Settings → Extensions', SETTINGS],
    ['notReady', 'Computer Engine isn\'t ready yet. See it in Settings → Extensions', SETTINGS],
    ['needsNewerAutoByteus', 'Computer Engine needs a newer AutoByteus. Update AutoByteus', '/settings?section=updates'],
    ['notAvailable', 'Computer Engine isn\'t available on this computer.', null],
  ] as const)('in this computer\'s window, %s', (state, text, to) => {
    const model = build([engine(state)])
    expect(model).toMatchObject({ title: 'Computer Desk needs Computer Engine', effect: 'You can still use the rest of Computer Desk.' })
    expect(said(model)).toEqual([text])
    expect(model!.lines[0]!.link?.to ?? null).toBe(to)
    expect(model!.canCheckAgain).toBe(state !== 'notAvailable')
  })

  it('names the other node in the words, keeps the links, and updates that node from Nodes', () => {
    const options = { nodeName: 'Office Server', isEmbeddedWindow: false }
    expect(said(build([engine('notInstalled')], options)))
      .toEqual(['Computer Engine isn\'t installed on Office Server. Install it in Settings → Extensions'])
    expect(build([engine('off')], options)!.lines[0]!.link!.to).toBe(SETTINGS)
    expect(build([engine('needsNewerAutoByteus')], options)!.lines[0]!.link!.to).toBe('/nodes')
  })

  it.each([
    ['notInstalled', 'Computer Engine isn\'t installed on Office Mac. Install it there in Settings → Extensions.'],
    ['off', 'Computer Engine is turned off on Office Mac. Turn it on there in Settings → Extensions.'],
    ['notReady', 'Computer Engine isn\'t ready yet on Office Mac.'],
    ['needsNewerAutoByteus', 'Computer Engine needs a newer AutoByteus on Office Mac. Update AutoByteus there first.'],
    ['notAvailable', 'Computer Engine isn\'t available on Office Mac.'],
  ] as const)('says in words what to do where the screen has no Settings, %s', (state, text) => {
    const model = build([engine(state)], { nodeName: 'Office Mac', linksToSettings: false, isEmbeddedWindow: false })
    expect(said(model)).toEqual([text])
    expect(model!.lines.every((line) => line.link === null)).toBe(true)
  })

  it('names only the extensions that are missing, one line each, in the declared order', () => {
    const model = build([engine('off'), voice('notAvailable'), voice('ready')])
    expect(model!.title).toBe('Computer Desk needs Computer Engine and Voice Input')
    expect(model!.lines.map((line) => line.id)).toEqual(['computer-engine', 'voice-input'])
    expect(model!.canCheckAgain).toBe(true)
  })

  it('speaks Chinese with the extension\'s Chinese name, no space after a full stop, and an encoded id in the link', () => {
    const model = build(
      [engine('notInstalled'), { id: 'my extension', name: 'Mine', nameTranslations: null, state: 'off' }],
      { locale: 'zh-CN', t: translateWith(zh as Record<string, string>) },
    )
    expect(model!.title).toBe('Computer Desk 需要 电脑引擎和Mine')
    expect(said(model)).toEqual(['这台电脑上尚未安装 电脑引擎。在 设置 → 扩展 中安装', 'Mine 已关闭。在 设置 → 扩展 中开启'])
    expect(model!.lines[1]!.link!.to).toBe('/settings?section=extensions&extension=my%20extension')
  })
})
