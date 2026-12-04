import { describe, expect, it } from 'vitest'
import { applicationSetupGateTexts, buildApplicationSetupHeader } from '../applicationSetupHeader'
import en from '~/localization/messages/en/applications'
import zhCN from '~/localization/messages/zh-CN/applications'

const KEY = 'applications.components.applications.ApplicationLaunchSetupPanel'

describe('buildApplicationSetupHeader (autobyteus-39 DEC-006)', () => {
  it('shows only the "App setup" pill until the setup has loaded', () => {
    expect(buildApplicationSetupHeader({ loaded: false, slotCount: 1, hasSettings: true }))
      .toEqual({ kind: 'loading', titleKey: `${KEY}.titleAppSetup`, headingKey: null, descriptionKey: null })
  })

  it('keeps the slots texts for a slots-only application, and for one with neither', () => {
    const slotsOnly = { kind: 'slots', titleKey: `${KEY}.title`, headingKey: `${KEY}.heading`, descriptionKey: `${KEY}.description` }
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 2, hasSettings: false })).toEqual(slotsOnly)
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 0, hasSettings: false })).toEqual(slotsOnly)
  })

  it('uses the settings texts for a settings-only application and the combined texts for both', () => {
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 0, hasSettings: true }))
      .toEqual({ kind: 'settings', titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingSettings`, descriptionKey: `${KEY}.descriptionSettings` })
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 1, hasSettings: true }))
      .toEqual({ kind: 'both', titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingBoth`, descriptionKey: `${KEY}.descriptionBoth` })
  })

  it('has the decided texts in English and Chinese', () => {
    const texts = (catalog: Record<string, string>, names: string[]) => names.map((name) => catalog[`${KEY}.${name}`])
    const names = ['title', 'heading', 'description', 'titleAppSetup', 'headingSettings', 'descriptionSettings', 'headingBoth', 'descriptionBoth']
    expect(texts(en, names)).toEqual([
      'Launch setup',
      'Saved resource and launch defaults',
      'Choose app-declared execution resources plus any supported runtime, model, or workspace defaults for later app-owned runs. Saving this form never starts a run.',
      'App setup',
      'Before you start',
      'Enter the settings this application needs. Saving never starts a run.',
      'Resources and settings',
      'Choose the agents or teams this application runs, with any runtime, model or workspace defaults, and enter its settings. Saving never starts a run.',
    ])
    expect(texts(zhCN, names.slice(3))).toEqual([
      '应用准备',
      '开始之前',
      '填写此应用所需的设置。保存不会启动运行。',
      '资源与设置',
      '选择此应用运行的智能体或团队，以及运行时、模型或工作区默认值，并填写其设置。保存不会启动运行。',
    ])
    for (const name of names.slice(0, 3)) expect(zhCN[`${KEY}.${name}` as keyof typeof zhCN], name).toBeTruthy()
  })
})

const SHELL = 'applications.components.applications.ApplicationShell'

describe('applicationSetupGateTexts (autobyteus-39 DEC-009)', () => {
  const resolved = (catalog: Record<string, string>, kind: Parameters<typeof applicationSetupGateTexts>[0]) => {
    const texts = applicationSetupGateTexts(kind)
    return [catalog[texts.pillKey], catalog[texts.gateTitleKey], catalog[texts.gateDescriptionKey]]
  }

  it('gives the card pill of the panel header, and the gate title and description of each kind, in English', () => {
    expect(resolved(en, 'slots')).toEqual([
      'Launch setup',
      'Confirm launch setup before opening the app',
      'Review or save the host-managed resource and launch defaults below, then enter the application. This gate never starts a run by itself.',
    ])
    expect(resolved(en, 'settings')).toEqual([
      'App setup',
      'Check the settings before opening the app',
      'Review or save the application settings below, then enter the application. This gate never starts a run by itself.',
    ])
    expect(resolved(en, 'both')).toEqual([
      'App setup',
      'Check the setup before opening the app',
      'Review or save the resources and settings below, then enter the application. This gate never starts a run by itself.',
    ])
    expect(resolved(en, 'loading').slice(0, 2)).toEqual(['App setup', 'Check the setup before opening the app'])
  })

  it('has the decided texts in Chinese', () => {
    expect(resolved(zhCN, 'settings')).toEqual([
      '应用准备',
      '进入应用前先检查设置',
      '请先查看或保存下方的应用设置，然后再进入应用程序。这个步骤本身不会启动运行。',
    ])
    expect(resolved(zhCN, 'both')).toEqual([
      '应用准备',
      '进入应用前先检查应用准备',
      '请先查看或保存下方的资源与设置，然后再进入应用程序。这个步骤本身不会启动运行。',
    ])
    expect(resolved(zhCN, 'loading').slice(0, 2)).toEqual(['应用准备', '进入应用前先检查应用准备'])
    expect(resolved(zhCN, 'slots')).toEqual([
      zhCN[`${KEY}.title` as keyof typeof zhCN],
      zhCN[`${SHELL}.preEntryGateTitle` as keyof typeof zhCN],
      zhCN[`${SHELL}.preEntryGateDescription` as keyof typeof zhCN],
    ])
  })

  it('the pill is always the panel header pill of the same kind', () => {
    const header = { loading: { loaded: false, slotCount: 0, hasSettings: false }, slots: { loaded: true, slotCount: 1, hasSettings: false },
      settings: { loaded: true, slotCount: 0, hasSettings: true }, both: { loaded: true, slotCount: 1, hasSettings: true } } as const
    for (const [kind, input] of Object.entries(header)) {
      const built = buildApplicationSetupHeader(input)
      expect(built.kind).toBe(kind)
      expect(applicationSetupGateTexts(built.kind).pillKey).toBe(built.titleKey)
    }
  })
})
