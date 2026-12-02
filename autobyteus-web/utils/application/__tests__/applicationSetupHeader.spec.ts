import { describe, expect, it } from 'vitest'
import { buildApplicationSetupHeader } from '../applicationSetupHeader'
import en from '~/localization/messages/en/applications'
import zhCN from '~/localization/messages/zh-CN/applications'

const KEY = 'applications.components.applications.ApplicationLaunchSetupPanel'

describe('buildApplicationSetupHeader (autobyteus-39 DEC-006)', () => {
  it('shows only the "App setup" pill until the setup has loaded', () => {
    expect(buildApplicationSetupHeader({ loaded: false, slotCount: 1, hasSettings: true }))
      .toEqual({ titleKey: `${KEY}.titleAppSetup`, headingKey: null, descriptionKey: null })
  })

  it('keeps the slots texts for a slots-only application, and for one with neither', () => {
    const slotsOnly = { titleKey: `${KEY}.title`, headingKey: `${KEY}.heading`, descriptionKey: `${KEY}.description` }
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 2, hasSettings: false })).toEqual(slotsOnly)
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 0, hasSettings: false })).toEqual(slotsOnly)
  })

  it('uses the settings texts for a settings-only application and the combined texts for both', () => {
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 0, hasSettings: true }))
      .toEqual({ titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingSettings`, descriptionKey: `${KEY}.descriptionSettings` })
    expect(buildApplicationSetupHeader({ loaded: true, slotCount: 1, hasSettings: true }))
      .toEqual({ titleKey: `${KEY}.titleAppSetup`, headingKey: `${KEY}.headingBoth`, descriptionKey: `${KEY}.descriptionBoth` })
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
