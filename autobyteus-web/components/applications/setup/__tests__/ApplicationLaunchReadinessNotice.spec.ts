import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { config, mount } from '@vue/test-utils'
import type { ApplicationLaunchIssue, ApplicationLaunchReadiness } from '@autobyteus/application-sdk-contracts'
import ApplicationLaunchReadinessNotice from '../ApplicationLaunchReadinessNotice.vue'
import { buildLaunchReadinessNotice } from '~/utils/application/applicationLaunchReadinessNotice'
import { slotViewFixture, tEn, tZh, useEnglishTemplateTexts } from '~/test-support/applicationSetupFixtures'

vi.mock('~/composables/useLocalization', async () => {
  const { tEn: translate } = await import('~/test-support/applicationSetupFixtures')
  return { useLocalization: () => ({ t: translate, resolvedLocale: { value: 'en' } }) }
})
useEnglishTemplateTexts({ beforeAll, afterAll }, config as never)

/**
 * The notice as the user reads it (autobyteus-55 REQ-004): the problem in plain words, what it affects and the fix. It
 * never carries an internal identifier or the server's text, and it says nothing about a runtime: no sign-in, no install
 * or key link and no "Check again" (autobyteus-68 AC-010).
 */

const views = [slotViewFixture('team', 'Brief Studio team', { kind: 'AGENT_TEAM' })]
const unreadableSave: ApplicationLaunchIssue = {
  severity: 'blocking', scope: 'HOST_OVERRIDE', code: 'SAVED_OVERRIDE_MALFORMED', slotKey: 'team', memberAddress: '/writer',
  message: 'The saved override for this slot is not readable: unexpected token.',
}
const packageIssue: ApplicationLaunchIssue = {
  severity: 'blocking', scope: 'PACKAGE', code: 'PACKAGE_RESOURCE_UNAVAILABLE', slotKey: 'team', memberAddress: null,
  message: "Agent definition 'deleted-agent-42' was not found.",
}

const mountNotice = (issues: ApplicationLaunchIssue[], t: typeof tEn = tEn) => {
  const readiness = { status: 'HOST_REQUIREMENT_MISSING', issues } as ApplicationLaunchReadiness
  const notice = buildLaunchReadinessNotice({ readiness, views, appName: 'Brief Studio', t })!
  return mount(ApplicationLaunchReadinessNotice, { props: { notice } })
}

describe('ApplicationLaunchReadinessNotice', () => {
  it('says what cannot run, why, what it means and how to fix a saved choice', () => {
    const wrapper = mountNotice([unreadableSave])
    expect(wrapper.get('[data-testid="application-launch-readiness-title"]').text()).toBe("Brief Studio can't run yet")
    expect(wrapper.findAll('[data-testid="application-launch-readiness-problem"]').map((row) => row.text()))
      .toEqual(['Your saved choice for Brief Studio team no longer works with this version of Brief Studio.'])
    expect(wrapper.get('[data-testid="application-launch-readiness-effect"]').text()).toBe("Until this is fixed, Brief Studio can't start its agents, so you can't enter it yet.")
    expect(wrapper.text()).toContain('Fix it in one of these ways:')
    expect(wrapper.findAll('[data-testid="application-launch-readiness-fixes"] > li').map((row) => [row.attributes('data-fix'), row.text()]))
      .toEqual([['SAVED', 'Press Reset to defaults, or choose again and press Save.']])
  })

  it('shows no list of fixes when there is none to offer', () => {
    const wrapper = mountNotice([packageIssue])
    expect(wrapper.find('[data-testid="application-launch-readiness-fixes"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Fix it in one of these ways')
  })

  it('offers no sign-in, no link and no Check again', () => {
    for (const wrapper of [mountNotice([unreadableSave]), mountNotice([packageIssue])]) {
      expect(wrapper.find('button').exists()).toBe(false)
      expect(wrapper.find('a').exists()).toBe(false)
      expect(wrapper.text()).not.toMatch(/sign in|signed in|Check again|Settings →|API key/i)
    }
  })

  it('has no identifier, code or server text in what it says', () => {
    const text = `${mountNotice([unreadableSave]).text()} ${mountNotice([packageIssue]).text()}`
    expect(text).not.toMatch(/SAVED_OVERRIDE_MALFORMED|PACKAGE_RESOURCE_UNAVAILABLE|HOST_OVERRIDE|\/writer|unexpected token|deleted-agent-42/)
  })

  it('reads in Chinese, with the same fix and no other control', () => {
    const wrapper = mountNotice([unreadableSave], tZh)
    expect(wrapper.get('[data-testid="application-launch-readiness-title"]').text()).toBe('Brief Studio 暂时还不能运行')
    expect(wrapper.get('[data-fix="SAVED"]').text()).toBe('点击“恢复默认”，或重新选择后点击“保存”。')
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('a').exists()).toBe(false)
  })
})
