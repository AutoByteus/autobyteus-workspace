import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ApplicationAvailableCard from '../ApplicationAvailableCard.vue'
import type { ApplicationListingItem } from '~/types/applicationListing'
import { tApplicationsPage } from '~/test-support/applicationsPageTexts'

vi.mock('~/composables/useLocalization', async () => {
  const { ref } = await import('vue')
  const { tApplicationsPage: t } = await import('~/test-support/applicationsPageTexts')
  return { useLocalization: () => ({ t, resolvedLocale: ref('zh-CN') }) }
})

const item = (fields: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'todo', name: 'Todo', description: 'Lists to do.', publisher: 'AutoByteus', version: '1.0.0', icon: null, translations: null,
  minimumAutoByteus: null, madeForOlderAutoByteus: false, needsNewerAutoByteus: false, installedPackageId: null, installedVersion: null, updateAvailable: false, busy: false, ...fields,
})
const render = (fields: Partial<ApplicationListingItem> = {}, props: { canInstall?: boolean; pending?: string | null; failure?: string | null } = {}) =>
  mount(ApplicationAvailableCard, {
    props: { item: item(fields), canInstall: true, pending: null, failure: null, ...props },
    global: { mocks: { $t: tApplicationsPage } },
  })
const has = (wrapper: ReturnType<typeof render>, id: string) => wrapper.find(`[data-testid="${id}"]`).exists()

/** autobyteus-774 (REQ-001, REQ-002): an application of the signed list that this node has not installed. */
describe('ApplicationAvailableCard', () => {
  it('shows the version and publisher, and Install emits the listing', async () => {
    const wrapper = render()
    expect(wrapper.get('[data-testid="application-available-meta"]').text()).toBe('1.0.0 · by AutoByteus')
    await wrapper.get('[data-testid="application-available-install"]').trigger('click')
    expect(wrapper.emitted('install')).toEqual([['todo']])
  })

  it('shows the name and description in the app\'s language when the list has them', () => {
    const wrapper = render({ translations: { 'zh-CN': { name: '待办', description: '列出要做的事。' } } as never })
    expect(wrapper.get('h3').text()).toBe('待办')
    expect(wrapper.get('h3').attributes('lang')).toBe('zh-CN')
  })

  it('shows Installing… while this window installs, and Working… for another window', () => {
    expect(render({}, { pending: 'install' }).get('[data-testid="application-available-busy"]').text()).toBe('Installing…')
    const other = render({ busy: true })
    expect(other.get('[data-testid="application-available-busy"]').text()).toBe('Working…')
    expect(has(other, 'application-available-install')).toBe(false)
  })

  it('shows the node\'s reason after a failure, with Install again', () => {
    const wrapper = render({}, { failure: 'The package signature did not verify.' })
    expect(wrapper.get('[data-testid="application-available-failed"]').text()).toContain('The package signature did not verify.')
    expect(has(wrapper, 'application-available-install')).toBe(true)
  })

  it('labels older releases without suggesting a host upgrade or offering Install', () => {
    const wrapper = render({ madeForOlderAutoByteus: true })
    const reason = wrapper.get('[data-testid="application-available-made-for-older"]')
    expect(reason.text()).toBe('Made for an older AutoByteus')
    expect(reason.attributes('title')).toBe('Todo was made for an older AutoByteus.')
    expect(has(wrapper, 'application-available-install')).toBe(false)
    expect(has(wrapper, 'application-available-needs-newer')).toBe(false)
  })

  it('names the known minimum on an unavailable release', () => {
    const wrapper = render({ needsNewerAutoByteus: true, minimumAutoByteus: '9.9.9' })
    expect(wrapper.get('[data-testid="application-available-needs-newer"]').text()).toBe('Needs AutoByteus 9.9.9+')
    expect(has(wrapper, 'application-available-install')).toBe(false)
  })

  it('says it needs a newer AutoByteus in place of Install', () => {
    const wrapper = render({ needsNewerAutoByteus: true })
    expect(wrapper.get('[data-testid="application-available-needs-newer"]').text()).toBe('Needs a newer AutoByteus')
    expect(has(wrapper, 'application-available-install')).toBe(false)
  })

  it('disables Install when this window may not install', () => {
    expect(render({}, { canInstall: false }).get('[data-testid="application-available-install"]').attributes('disabled')).toBeDefined()
  })
})
