import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as vue from 'vue'
import { config, flushPromises, mount } from '@vue/test-utils'
import ApplicationRuntimeSignInFix from '../ApplicationRuntimeSignInFix.vue'
import { createFakeAgentRuntimes, useEnglishTemplateTexts, type FakeRuntimeRow } from '~/test-support/applicationSetupFixtures'

vi.mock('~/composables/useLocalization', async () => {
  const { tEn: translate } = await import('~/test-support/applicationSetupFixtures')
  return { useLocalization: () => ({ t: translate, resolvedLocale: { value: 'en' } }) }
})
const runtimes = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import('~/test-support/applicationSetupFixtures').createFakeAgentRuntimes> }))
vi.mock('~/composables/settings/useAgentRuntimes', () => ({ useAgentRuntimes: () => runtimes.fake!.state }))
useEnglishTemplateTexts({ beforeAll, afterAll }, config as never)

/**
 * The notice's sign-in fix (autobyteus-55 DS-005, CRR-001): Studio's own sign-in for the runtime, a button when this window
 * can sign it in, else the exact command with Copy; it reads the runtimes before offering the button; a finished sign-in
 * tells the notice to check again.
 */

const props = { runtimeKind: 'codex_app_server', runtimeName: 'Codex App Server', command: 'codex login' }
const mountFix = async (overrides: Partial<typeof props> = {}) => {
  const wrapper = mount(ApplicationRuntimeSignInFix, { props: { ...props, ...overrides } })
  await flushPromises()
  return wrapper
}

describe('ApplicationRuntimeSignInFix', () => {
  beforeEach(() => { runtimes.fake = createFakeAgentRuntimes(vue, vi) })

  it('reads the runtimes once when it appears, without waiting for a click', async () => {
    await mountFix()
    expect(runtimes.fake!.calls).toEqual(['refresh'])
  })

  it('offers the sign-in button when this window can sign the runtime in; pressing it signs in after the first reading, never before', async () => {
    const wrapper = await mountFix()
    runtimes.fake!.report([{ runtimeKind: 'codex_app_server', signInRoute: 'BROWSER' }])
    await flushPromises()
    expect(wrapper.text()).toContain('Or sign in to Codex App Server here:')
    expect(wrapper.text()).toContain("Sign in to Codex App Server. The setup is checked again when you're done.")
    expect(wrapper.get('[data-testid="application-sign-in-button"]').text()).toBe('Sign in to Codex App Server')
    expect(runtimes.fake!.calls).toEqual(['refresh'])

    await wrapper.get('[data-testid="application-sign-in-button"]').trigger('click')
    await flushPromises()
    expect(runtimes.fake!.calls).toEqual(['refresh', 'signIn:codex_app_server'])
  })

  it('shows the wait with a Cancel while the sign-in runs', async () => {
    const wrapper = await mountFix()
    runtimes.fake!.report([{ runtimeKind: 'codex_app_server', signInRoute: 'BROWSER', operation: { kind: 'SIGN_IN', state: 'RUNNING' } }])
    await flushPromises()
    expect(wrapper.get('[data-testid="application-sign-in-waiting"]').text()).toBe('Finish signing in to Codex App Server in your browser.')

    await wrapper.get('[data-testid="application-sign-in-cancel"]').trigger('click')
    expect(runtimes.fake!.calls.at(-1)).toBe('cancel:codex_app_server')
  })

  const browserRow: FakeRuntimeRow = { runtimeKind: 'codex_app_server', signInRoute: 'BROWSER' }
  const mountWithButton = async (overrides: Partial<typeof props> = {}) => {
    const wrapper = await mountFix(overrides)
    runtimes.fake!.report([browserRow])
    await flushPromises()
    return wrapper
  }
  const press = async (wrapper: Awaited<ReturnType<typeof mountFix>>) => {
    await wrapper.get('[data-testid="application-sign-in-button"]').trigger('click')
    await flushPromises()
  }

  it('takes no second press while the node is still starting the sign-in', async () => {
    const wrapper = await mountWithButton()
    let answer!: (started: boolean) => void
    runtimes.fake!.state.signIn.mockImplementationOnce(() => new Promise<boolean>((resolve) => { answer = resolve }))
    const button = () => wrapper.get('[data-testid="application-sign-in-button"]')

    await button().trigger('click')
    expect(button().attributes('disabled')).toBeDefined()
    await button().trigger('click')
    expect(runtimes.fake!.state.signIn).toHaveBeenCalledTimes(1)

    answer(true)
    await flushPromises()
    expect(button().attributes('disabled')).toBeUndefined()
  })

  it('says a refused sign-in could not start and gives the command, keeping the button (CR-005)', async () => {
    const wrapper = await mountWithButton()
    expect(wrapper.find('[data-testid="application-sign-in-problem"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-sign-in-command"]').exists()).toBe(false)

    runtimes.fake!.state.signIn.mockResolvedValueOnce(false)
    await press(wrapper)

    expect(wrapper.get('[data-testid="application-sign-in-problem"]').text()).toBe("Couldn't start signing in to Codex App Server. Try again in a moment.")
    expect(wrapper.get('[data-testid="application-sign-in-problem"]').attributes('role')).toBe('alert')
    expect(wrapper.text()).toContain('Or sign in to Codex App Server: open a terminal on this computer, run this command, then press Check again:')
    expect(wrapper.get('[data-testid="application-sign-in-command"]').text()).toBe('codex login')
    expect(wrapper.find('[data-testid="application-sign-in-copy"]').exists()).toBe(true)

    // The next press that the node accepts takes the lines away.
    await press(wrapper)
    expect(wrapper.find('[data-testid="application-sign-in-problem"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-sign-in-command"]').exists()).toBe(false)
  })

  it('says a refused sign-in could not start also for a runtime with no command', async () => {
    const wrapper = await mountWithButton({ command: null as never })
    runtimes.fake!.state.signIn.mockResolvedValueOnce(false)
    await press(wrapper)
    expect(wrapper.get('[data-testid="application-sign-in-problem"]').text()).toContain("Couldn't start signing in to Codex App Server.")
    expect(wrapper.find('[data-testid="application-sign-in-command"]').exists()).toBe(false)
  })

  it('drops the refusal when a sign-in turns out to be running already', async () => {
    const wrapper = await mountWithButton()
    runtimes.fake!.state.signIn.mockResolvedValueOnce(false)
    await press(wrapper)
    runtimes.fake!.report([{ ...browserRow, operation: { kind: 'SIGN_IN', state: 'RUNNING' } }])
    await flushPromises()
    expect(wrapper.find('[data-testid="application-sign-in-waiting"]').exists()).toBe(true)

    runtimes.fake!.report([browserRow])
    await flushPromises()
    expect(wrapper.find('[data-testid="application-sign-in-problem"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="application-sign-in-command"]').exists()).toBe(false)
  })

  it("says a sign-in didn't finish, with the button to try again (CR-004)", async () => {
    const wrapper = await mountWithButton()
    runtimes.fake!.report([{ ...browserRow, operation: { kind: 'SIGN_IN', state: 'DID_NOT_FINISH' } }])
    await flushPromises()

    expect(wrapper.get('[data-testid="application-sign-in-problem"]').text()).toBe("Sign-in didn't finish. Try again.")
    expect(wrapper.find('[data-testid="application-sign-in-command"]').exists()).toBe(false)
    await press(wrapper)
    expect(runtimes.fake!.calls.at(-1)).toBe('signIn:codex_app_server')
  })

  it("says nothing about a failed update under the sign-in button", async () => {
    const wrapper = await mountWithButton()
    runtimes.fake!.report([{ ...browserRow, operation: { kind: 'UPDATE', state: 'FAILED' } }])
    await flushPromises()
    expect(wrapper.find('[data-testid="application-sign-in-problem"]').exists()).toBe(false)
  })

  it('tells the notice to check again when this runtime is announced signed in, and for no other runtime', async () => {
    const wrapper = await mountFix()
    runtimes.fake!.announceSignedIn('claude_agent_sdk')
    await flushPromises()
    expect(wrapper.emitted('signed-in')).toBeUndefined()

    runtimes.fake!.announceSignedIn('codex_app_server')
    await flushPromises()
    expect(wrapper.emitted('signed-in')).toHaveLength(1)
  })

  it('gives the exact command with Copy when the runtime signs in from a terminal', async () => {
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const wrapper = await mountFix({ runtimeKind: 'claude_agent_sdk', runtimeName: 'Claude Agent SDK', command: 'claude auth login' })
    runtimes.fake!.report([{ runtimeKind: 'claude_agent_sdk', signInRoute: 'COMMAND' }])
    await flushPromises()

    expect(wrapper.text()).toContain('Or sign in to Claude Agent SDK: open a terminal on this computer, run this command, then press Check again:')
    expect(wrapper.get('[data-testid="application-sign-in-command"]').text()).toBe('claude auth login')
    await wrapper.get('[data-testid="application-sign-in-copy"]').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('claude auth login')
    expect(wrapper.get('[data-testid="application-sign-in-copy"]').text()).toBe('Copied')
  })

  it('says "this node\'s computer" when the window cannot reach the browser sign-in', async () => {
    runtimes.fake = createFakeAgentRuntimes(vue, vi)
    runtimes.fake.state.signInBrowserAvailable.value = false
    const wrapper = await mountFix()
    runtimes.fake.report([{ runtimeKind: 'codex_app_server', signInRoute: 'BROWSER' }])
    await flushPromises()
    expect(wrapper.text()).toContain('open a terminal on the computer that runs this node')
    expect(wrapper.get('[data-testid="application-sign-in-command"]').text()).toBe('codex login')
  })

  it('shows nothing to press for a runtime with no command and no sign-in', async () => {
    const wrapper = await mountFix({ command: null as never })
    runtimes.fake!.report([{ runtimeKind: 'codex_app_server', signInRoute: null }])
    await flushPromises()
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
