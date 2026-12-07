import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as vue from 'vue'
import { config, flushPromises, mount } from '@vue/test-utils'
import type { ApplicationLaunchIssue, ApplicationLaunchReadiness } from '@autobyteus/application-sdk-contracts'
import ApplicationLaunchReadinessNotice from '../ApplicationLaunchReadinessNotice.vue'
import { buildLaunchReadinessNotice } from '~/utils/application/applicationLaunchReadinessNotice'
import { createFakeAgentRuntimes, slotViewFixture, tEn, useEnglishTemplateTexts } from '~/test-support/applicationSetupFixtures'

vi.mock('~/composables/useLocalization', async () => {
  const { tEn: translate } = await import('~/test-support/applicationSetupFixtures')
  return { useLocalization: () => ({ t: translate, resolvedLocale: { value: 'en' } }) }
})
const runtimes = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import('~/test-support/applicationSetupFixtures').createFakeAgentRuntimes> }))
vi.mock('~/composables/settings/useAgentRuntimes', () => ({ useAgentRuntimes: () => runtimes.fake!.state }))
useEnglishTemplateTexts({ beforeAll, afterAll }, config as never)

/**
 * The notice as the user reads it (autobyteus-55 REQ-004..REQ-006): grouped problems in plain words, what they affect, the
 * fixes in order with their links, and "Check again" (busy while it reads, a plain line when it fails). It never carries an
 * internal identifier or the server's text.
 */

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const views = [slotViewFixture('team', 'Brief Studio team', { kind: 'AGENT_TEAM' })]
const issue = (overrides: Partial<ApplicationLaunchIssue>): ApplicationLaunchIssue => ({
  severity: 'blocking', scope: 'HOST_CAPABILITY', code: 'RUNTIME_AUTHENTICATION_UNAVAILABLE', slotKey: 'team', memberAddress: null,
  message: 'Codex App Server authentication is unavailable: no logged-in account.', ...overrides,
} as ApplicationLaunchIssue)

const mountNotice = (issues: ApplicationLaunchIssue[], extra: { checking?: boolean; checkFailed?: boolean } = {}) => {
  const readiness = { status: 'HOST_REQUIREMENT_MISSING', issues } as ApplicationLaunchReadiness
  const notice = buildLaunchReadinessNotice({ readiness, views, appName: 'Brief Studio', t: tEn })!
  return mount(ApplicationLaunchReadinessNotice, { props: { notice, checking: false, checkFailed: false, ...extra }, global: { stubs: { NuxtLink } } })
}

describe('ApplicationLaunchReadinessNotice', () => {
  beforeEach(() => { runtimes.fake = createFakeAgentRuntimes(vue, vi) })

  it('says what cannot run, why, and what it means, once for three members that share the problem', () => {
    const wrapper = mountNotice(['/', '/researcher', '/writer'].map((memberAddress) => issue({ memberAddress, cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })))
    expect(wrapper.get('[data-testid="application-launch-readiness-title"]').text()).toBe("Brief Studio can't run yet")
    expect(wrapper.findAll('[data-testid="application-launch-readiness-problem"]').map((row) => row.text()))
      .toEqual(["Brief Studio is set to use Codex App Server, which isn't signed in on this computer."])
    expect(wrapper.get('[data-testid="application-launch-readiness-effect"]').text()).toBe("Until this is fixed, Brief Studio can't start its agents, so you can't enter it yet.")
  })

  it('lists the fixes in order: choose another, then sign in', () => {
    const wrapper = mountNotice([issue({ cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })])
    expect(wrapper.findAll('[data-testid="application-launch-readiness-fixes"] > li').map((row) => row.attributes('data-fix'))).toEqual(['CHOOSE', 'SIGN_IN'])
    expect(wrapper.get('[data-fix="CHOOSE"]').text()).toContain('Choose another runtime or model below')
    expect(wrapper.find('[data-testid="application-runtime-sign-in-fix"]').exists()).toBe(true)
  })

  it('links a missing API key to Settings → API Keys and a missing runtime to Settings → Agent Runtimes', () => {
    const key = mountNotice([issue({ cause: { kind: 'API_KEY_REQUIRED', runtimeKind: 'autobyteus', providerName: 'OpenAI' } })])
    expect(key.get('[data-fix="API_KEY"]').text()).toBe('Or save the OpenAI API key in Settings → API Keys, then press Check again.')
    expect(key.get('[data-fix="API_KEY"] a').attributes('href')).toBe('/settings?section=api-keys')

    const missing = mountNotice([issue({ code: 'RUNTIME_UNAVAILABLE', cause: { kind: 'RUNTIME_NOT_AVAILABLE', runtimeKind: 'claude_agent_sdk' } })])
    expect(missing.get('[data-fix="INSTALL"] a').attributes('href')).toBe('/settings?section=agent-runtimes')
  })

  it('has no identifier, code or server text in what it says, and no technical-details control', () => {
    const wrapper = mountNotice([issue({ memberAddress: '/writer', cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })])
    expect(wrapper.text()).not.toMatch(/RUNTIME_AUTHENTICATION_UNAVAILABLE|HOST_CAPABILITY|codex_app_server|\/writer|no logged-in account/)
    expect(wrapper.text()).not.toMatch(/technical details/i)
  })

  it('has a Check again button that asks the page to check, and is busy while the page reads', async () => {
    const idle = mountNotice([issue({ cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })])
    const button = idle.get('[data-testid="application-launch-readiness-check-again"]')
    expect(button.text()).toBe('Check again')
    await button.trigger('click')
    expect(idle.emitted('check-again')).toHaveLength(1)

    const busy = mountNotice([issue({ cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })], { checking: true })
    const busyButton = busy.get('[data-testid="application-launch-readiness-check-again"]')
    expect(busyButton.text()).toBe('Checking…')
    expect(busyButton.attributes('disabled')).toBeDefined()
  })

  it('says plainly, politely, that the check failed and keeps the button to try again', () => {
    const wrapper = mountNotice([issue({ cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })], { checkFailed: true })
    const failed = wrapper.get('[data-testid="application-launch-readiness-check-failed"]')
    expect(failed.text()).toBe("Couldn't check again. Try once more in a moment.")
    expect(failed.attributes('role')).toBe('status')
    expect(wrapper.get('[data-testid="application-launch-readiness-check-again"]').attributes('disabled')).toBeUndefined()
    expect(mountNotice([issue({ cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })]).find('[data-testid="application-launch-readiness-check-failed"]').exists()).toBe(false)
  })

  it('asks the page to check again when a sign-in started here finishes', async () => {
    const wrapper = mountNotice([issue({ cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })])
    await flushPromises()
    runtimes.fake!.announceSignedIn('codex_app_server')
    await flushPromises()
    expect(wrapper.emitted('check-again')).toHaveLength(1)
  })
})
