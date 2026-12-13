import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ApplicationUnavailableCard from '../ApplicationUnavailableCard.vue'
import ApplicationIconTile from '../ApplicationIconTile.vue'
import type { UnavailableApplication } from '~/stores/applicationStore'
import type { ApplicationListingItem } from '~/types/applicationListing'
import { tApplicationsPage } from '~/test-support/applicationsPageTexts'

vi.mock('~/composables/useLocalization', async () => {
  const { tApplicationsPage: t } = await import('~/test-support/applicationsPageTexts')
  return { useLocalization: () => ({ t, resolvedLocale: 'en' }) }
})
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ rest: 'http://127.0.0.1:43123/rest' }) }),
}))

const refused = (fields: Partial<UnavailableApplication> = {}): UnavailableApplication => ({
  id: 'application-listing:lead-radar__lead-radar', packageId: 'application-listing:lead-radar', name: 'Lead Radar',
  installedVersion: '1.1.0', sourceKind: 'LISTING', removable: true, listingId: 'autobyteus/lead-radar', fileName: null,
  refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: "Unsupported ui.frontendSdkContractVersion '6'.", ...fields,
})
const listed = (fields: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'autobyteus/lead-radar', name: 'Lead Radar', description: null, publisher: 'AutoByteus', version: '1.2.0', icon: null,
  translations: null, needsNewerAutoByteus: false, installedPackageId: 'application-listing:lead-radar', installedVersion: '1.1.0',
  updateAvailable: true, busy: false, ...fields,
})
const render = (props: Record<string, unknown> = {}) => mount(ApplicationUnavailableCard, {
  props: { application: refused(), owner: true, listState: 'verified', ...props },
  global: { mocks: { $t: tApplicationsPage }, stubs: { Teleport: true } },
})
type Wrapper = ReturnType<typeof render>
const find = (wrapper: Wrapper, id: string) => wrapper.find(`[data-testid="${id}"]`)
const reason = (wrapper: Wrapper) => find(wrapper, 'application-unavailable-reason').text().replace(/\s+/g, ' ')
const remedy = (wrapper: Wrapper) => find(wrapper, 'application-unavailable-remedy')
const NEEDS_UPDATE = 'Needs an update. This version was made for an older AutoByteus.'

/** autobyteus-816: every row of the design's Words table (desktop), the update action and Remove. */
describe('ApplicationUnavailableCard', () => {
  it('mutes the card and icon without dimming the reason or Update (DEC-008)', () => {
    const wrapper = render({ listingItem: listed() })
    const surface = find(wrapper, 'application-unavailable-card')
    expect(surface.classes()).toEqual(expect.arrayContaining(['bg-slate-50', 'shadow-none']))
    expect(surface.classes()).not.toContainEqual(expect.stringMatching(/^(opacity-|grayscale)/))
    expect(wrapper.getComponent(ApplicationIconTile).classes()).toEqual(expect.arrayContaining(['grayscale', 'opacity-60']))
    expect(wrapper.get('h3').classes()).toContain('text-slate-500')
    expect(find(wrapper, 'application-unavailable-version').classes()).toContain('text-slate-500')
    expect(find(wrapper, 'application-unavailable-reason').classes()).toContain('text-amber-800')
    expect(find(wrapper, 'application-unavailable-update').classes()).toContain('bg-blue-600')
  })

  it('names the application with its version and a neutral tile; it has no Open and no running state', () => {
    const wrapper = render()
    expect(wrapper.get('h3').text()).toBe('Lead Radar')
    expect(find(wrapper, 'application-unavailable-version').text()).toBe('Version 1.1.0')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('LR')
    expect(wrapper.text()).not.toContain('Open')
    expect(wrapper.find('[data-testid="application-running-chip"]').exists()).toBe(false)
    // The contract numbers stay out of the main line.
    expect(reason(wrapper)).toBe(NEEDS_UPDATE)
  })

  it('MADE_FOR_OLDER from the list with an update: Update to the listed version, through the page\'s update', async () => {
    const wrapper = render({ listingItem: listed() })
    const button = find(wrapper, 'application-unavailable-update')
    expect(button.text()).toBe('Update to 1.2.0')
    expect(remedy(wrapper).exists()).toBe(false)
    await button.trigger('click')
    expect(wrapper.emitted('update')).toEqual([['autobyteus/lead-radar']])
  })

  it('MADE_FOR_OLDER from the list with no version this node runs: a newer version is not out yet', () => {
    const wrapper = render({ listingItem: listed({ updateAvailable: false, needsNewerAutoByteus: true, version: '0.2.2', installedVersion: '0.2.2' }) })
    expect(reason(wrapper)).toBe(NEEDS_UPDATE)
    expect(remedy(wrapper).text()).toBe('A newer version is not out yet.')
    expect(find(wrapper, 'application-unavailable-update').exists()).toBe(false)
  })

  it.each([
    ['refresh failed with an earlier offer in memory', { listState: 'unavailable', listingItem: listed() }],
    ['unverified or unreachable', { listState: 'unavailable', listingItem: null }],
    ['unverified, with the install still in the list', { listState: 'unavailable', listingItem: listed({ updateAvailable: false }) }],
  ])('MADE_FOR_OLDER from the list, the list %s: can\'t check right now, no button', (_case, props) => {
    const wrapper = render(props)
    expect(remedy(wrapper).text()).toBe('Can\'t check for a newer version right now.')
    expect(find(wrapper, 'application-unavailable-update').exists()).toBe(false)
  })

  it('says nothing about an update while the list is still being read', () => {
    const wrapper = render({ listState: 'loading', listingItem: null })
    expect(remedy(wrapper).exists()).toBe(false)
    expect(find(wrapper, 'application-unavailable-update').exists()).toBe(false)
  })

  it.each([
    ['FILE', { fileName: 'lead-radar-1.1.0.tar.gz', listingId: null, installedVersion: null }, 'Install a newer version of its file.'],
    ['LOCAL_PATH', { listingId: null, installedVersion: null }, 'Install a newer version of its folder.'],
  ])('MADE_FOR_OLDER from a %s install: install a newer version of it, with Remove', async (sourceKind, fields, text) => {
    const wrapper = render({ application: refused({ sourceKind: sourceKind as UnavailableApplication['sourceKind'], ...fields }) })
    expect(reason(wrapper)).toBe(NEEDS_UPDATE)
    expect(remedy(wrapper).text()).toBe(text)
    expect(find(wrapper, 'application-unavailable-version').exists()).toBe(false)
    expect(find(wrapper, 'application-card-menu-button').exists()).toBe(true)
  })

  it('a folder from AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS (no record, removable): the folder remedy, and Remove follows removable (L-3)', async () => {
    const application = refused({ sourceKind: 'LOCAL_PATH', listingId: null, installedVersion: null, removable: true })
    const wrapper = render({ application })
    expect(remedy(wrapper).text()).toBe('Install a newer version of its folder.')
    await find(wrapper, 'application-card-menu-button').trigger('click')
    await find(wrapper, 'application-card-remove').trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[application]])
  })

  it.each(['MADE_FOR_OLDER_AUTOBYTEUS', 'INVALID'] as const)('a built-in application (%s): Update AutoByteus, no Remove', (refusal) => {
    const wrapper = render({ application: refused({ refusal, sourceKind: 'BUILT_IN', removable: false, listingId: null, installedVersion: null }) })
    expect(remedy(wrapper).text()).toBe('Update AutoByteus.')
    expect(find(wrapper, 'application-card-menu-button').exists()).toBe(false)
  })

  it('a window without the owner credential: the owner can update it; no button, no Remove, no details', () => {
    const wrapper = render({ owner: false, listingItem: listed({ busy: true }), failure: 'Owner diagnostic' })
    expect(wrapper.text()).not.toContain('Owner diagnostic')
    expect(reason(wrapper)).toBe(NEEDS_UPDATE)
    expect(remedy(wrapper).text()).toBe('The node\'s owner can update it.')
    expect(find(wrapper, 'application-unavailable-update').exists()).toBe(false)
    expect(find(wrapper, 'application-card-menu-button').exists()).toBe(false)
    expect(find(wrapper, 'application-unavailable-details').exists()).toBe(false)
  })

  it.each([
    ['the page\'s update is running', { listingPending: 'update' }, 'Updating…'],
    ['the node reports the offered update busy', { listingItem: listed({ busy: true }) }, 'Updating…'],
    ['the node is busy without an update offer', { listingItem: listed({ busy: true, updateAvailable: false }) }, 'Working…'],
    ['the current window is removing a busy listing install', { listingItem: listed({ busy: true }), listingPending: 'remove' }, 'Removing…'],
    ['Remove is running', { packagePending: 'remove' }, 'Removing…'],
  ])('while %s: the busy state in place of the button, the ⋯ disabled', (_case, props, label) => {
    const wrapper = render({ listingItem: listed(), ...props })
    expect(find(wrapper, 'application-unavailable-busy').text()).toBe(label)
    expect(find(wrapper, 'application-unavailable-update').exists()).toBe(false)
    expect(find(wrapper, 'application-card-menu-button').attributes('disabled')).toBeDefined()
  })

  it('NEEDS_NEWER: needs a newer AutoByteus; update AutoByteus', () => {
    const wrapper = render({ application: refused({ refusal: 'NEEDS_NEWER_AUTOBYTEUS' }), listingItem: listed() })
    expect(reason(wrapper)).toBe('Needs a newer AutoByteus.')
    expect(remedy(wrapper).text()).toBe('Update AutoByteus.')
    expect(find(wrapper, 'application-unavailable-update').exists()).toBe(false)
  })

  it('INVALID: the files have a problem, with the node\'s message open under Details for the owner', () => {
    const wrapper = render({ application: refused({ refusal: 'INVALID', detail: 'Application manifest is not valid JSON.' }) })
    expect(reason(wrapper)).toBe('Its files have a problem.')
    expect(remedy(wrapper).exists()).toBe(false)
    const details = find(wrapper, 'application-unavailable-details')
    expect(details.attributes('open')).toBeDefined()
    expect(find(wrapper, 'application-unavailable-detail').text()).toBe('Application manifest is not valid JSON.')
  })

  it('keeps the node\'s message of a contract refusal under closed Details for the owner', () => {
    const details = find(render(), 'application-unavailable-details')
    expect(details.attributes('open')).toBeUndefined()
    expect(details.text()).toContain("Unsupported ui.frontendSdkContractVersion '6'.")
  })

  it('names every application of its install in the ⋯, and has no Remove when the install is not removable', async () => {
    const wrapper = render({ together: ['Brief Review', 'Brief Studio'] })
    await find(wrapper, 'application-card-menu-button').trigger('click')
    expect(find(wrapper, 'application-card-menu-together').text()).toContain('Brief Review and Brief Studio')
    expect(find(wrapper, 'application-card-reload').exists()).toBe(false)
    expect(find(wrapper, 'application-card-info').exists()).toBe(false)
    expect(find(render({ application: refused({ removable: false }) }), 'application-card-menu-button').exists()).toBe(false)
  })

  it('shows the node\'s reason after a failed update', () => {
    const wrapper = render({ listingItem: listed(), failure: 'The download failed.' })
    expect(find(wrapper, 'application-unavailable-failed').text()).toBe('The download failed.')
  })
})
