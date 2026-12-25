import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { config, flushPromises, mount } from '@vue/test-utils'
import { useEnglishTemplateTexts } from '~/test-support/applicationSetupFixtures'
import ApplicationRequiredExtensionsNotice from '../setup/ApplicationRequiredExtensionsNotice.vue'

/** autobyteus-72 AC-003..AC-005, AC-010: the notice over the node's status route. */
const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

vi.mock('~/composables/useLocalization', async () => {
  const { tEn } = await import('~/test-support/applicationSetupFixtures')
  return { useLocalization: () => ({ t: tEn, resolvedLocale: { value: 'en' } }) }
})
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ isEmbeddedWindow: true, getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))

const URL = 'http://127.0.0.1:43123/rest/applications/computer-desk/required-extensions'
const answer = (...states: string[]) => new Response(JSON.stringify({
  requiredExtensions: states.map((state) => ({ id: 'computer-engine', name: 'Computer Engine', nameTranslations: null, state })),
}), { status: 200, headers: { 'content-type': 'application/json' } })
const refusal = () => new Response(JSON.stringify({ detail: 'no such route' }), { status: 404 })

const render = async () => {
  const wrapper = mount(ApplicationRequiredExtensionsNotice, {
    props: { applicationId: 'computer-desk', appName: 'Computer Desk', nodeName: null, linksToSettings: true },
    global: { stubs: { NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } },
  })
  await flushPromises()
  return wrapper
}
const notice = '[data-testid="application-required-extensions-notice"]'
const checkAgain = '[data-testid="application-required-extensions-check-again"]'

describe('ApplicationRequiredExtensionsNotice', () => {
  useEnglishTemplateTexts({ beforeAll, afterAll }, config)
  beforeEach(() => { fetchMock.mockReset() })

  it('says which extension is missing, with a link to it', async () => {
    fetchMock.mockResolvedValueOnce(answer('notInstalled'))
    const wrapper = await render()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([URL])
    expect(wrapper.get('[data-testid="application-required-extensions-title"]').text()).toBe('Computer Desk needs Computer Engine')
    expect(wrapper.get('[data-testid="application-required-extensions-line"]').text())
      .toBe('Computer Engine isn\'t installed on this computer. Install it in Settings → Extensions')
    expect(wrapper.get('a').attributes('href')).toBe('/settings?section=extensions&extension=computer-engine')
    expect(wrapper.get('[data-testid="application-required-extensions-effect"]').text()).toBe('You can still use the rest of Computer Desk.')
    expect(wrapper.get(checkAgain).text()).toBe('Check again')
  })

  it.each([
    ['every extension is ready', () => answer('ready')],
    ['the application requires none', () => answer()],
    ['the status cannot be read (an older node)', () => refusal()],
  ])('shows nothing when %s', async (_name, response) => {
    fetchMock.mockResolvedValueOnce(response())
    const wrapper = await render()
    expect(wrapper.find(notice).exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })

  it('has no Check again when nothing can change', async () => {
    fetchMock.mockResolvedValueOnce(answer('notAvailable'))
    const wrapper = await render()
    expect(wrapper.find(notice).exists()).toBe(true)
    expect(wrapper.find(checkAgain).exists()).toBe(false)
    expect(wrapper.find('a').exists()).toBe(false)
  })

  it('keeps the keyboard where it was on Check again, so Esc still closes the panel around it', async () => {
    const panel = document.createElement('div')
    panel.setAttribute('role', 'dialog')
    panel.tabIndex = -1
    document.body.appendChild(panel)
    fetchMock.mockResolvedValueOnce(answer('off'))
    const wrapper = mount(ApplicationRequiredExtensionsNotice, {
      attachTo: panel.appendChild(document.createElement('div')),
      props: { applicationId: 'computer-desk', appName: 'Computer Desk', nodeName: null, linksToSettings: true },
      global: { stubs: { NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' } } },
    })
    await flushPromises()
    const press = async (response: Response): Promise<void> => {
      const button = wrapper.get(checkAgain).element as HTMLButtonElement
      button.focus()
      fetchMock.mockResolvedValueOnce(response)
      button.click()
      button.blur() // as a browser does when the focused button is disabled
      await flushPromises()
    }

    await press(answer('off'))
    expect(document.activeElement).toBe(wrapper.get(checkAgain).element)

    await press(answer('ready'))
    expect(wrapper.find(notice).exists()).toBe(false)
    expect(document.activeElement).toBe(panel)
    wrapper.unmount()
    panel.remove()
  })

  it('reads again on Check again: busy meanwhile, a failure keeps the notice and says so, ready removes it', async () => {
    fetchMock.mockResolvedValueOnce(answer('off'))
    const wrapper = await render()

    let settle!: (response: Response) => void
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => { settle = resolve }))
    await wrapper.get(checkAgain).trigger('click')
    expect(wrapper.get(checkAgain).text()).toBe('Checking…')
    expect(wrapper.get(checkAgain).attributes('disabled')).toBeDefined()
    settle(refusal())
    await flushPromises()
    expect(wrapper.find(notice).exists()).toBe(true)
    expect(wrapper.get('[data-testid="application-required-extensions-check-failed"]').text())
      .toBe('Couldn\'t check again. Try once more in a moment.')

    fetchMock.mockResolvedValueOnce(answer('ready'))
    await wrapper.get(checkAgain).trigger('click')
    await flushPromises()
    expect(wrapper.find(notice).exists()).toBe(false)
  })
})
