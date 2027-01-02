import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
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
  localApplicationId: 'lead-radar', projectFolder: null, id: 'application-listing:lead-radar__lead-radar', packageId: 'application-listing:lead-radar', name: 'Lead Radar',
  installedVersion: '1.1.0', sourceKind: 'LISTING', removable: true, listingId: 'autobyteus/lead-radar', fileName: null,
  refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: "Unsupported ui.frontendSdkContractVersion '6'.", ...fields,
})
const listed = (fields: Partial<ApplicationListingItem> = {}): ApplicationListingItem => ({
  listingId: 'autobyteus/lead-radar', name: 'Lead Radar', description: null, publisher: 'AutoByteus', version: '1.2.0', icon: null,
  translations: null, minimumAutoByteus: null, madeForOlderAutoByteus: false, needsNewerAutoByteus: false, installedPackageId: 'application-listing:lead-radar', installedVersion: '1.1.0',
  updateAvailable: true, busy: false, ...fields,
})
const render = (props: Record<string, unknown> = {}) => mount(ApplicationUnavailableCard, {
  props: { application: refused(), owner: true, listState: 'verified', ...props },
  global: { mocks: { $t: tApplicationsPage }, stubs: { Teleport: true } },
})
type Wrapper = ReturnType<typeof render>
const find = (wrapper: Wrapper, id: string) => wrapper.find(`[data-testid="${id}"]`)
enableAutoUnmount(afterEach)

const damaged = refused({ refusal: 'INVALID' })
const future = refused({ refusal: 'NEEDS_NEWER_AUTOBYTEUS' })
const same = listed({ version: '1.1.0', updateAvailable: false })
const olderReason = 'Made for an older AutoByteus.'
const damageReason = 'Its files are damaged.'
const newerReason = 'Made for a newer AutoByteus.'
const footer = (wrapper: Wrapper) => wrapper.get('.border-t')
const showWhy = async (wrapper: Wrapper) => {
  const button = find(wrapper, 'application-unavailable-why')
  expect(button.attributes('aria-label')).toBe("Why it can't open")
  await button.trigger('click')
  const popover = wrapper.get('[role="tooltip"]')
  expect(button.attributes('aria-describedby')).toBe(popover.attributes('id'))
  expect(button.attributes('aria-controls')).toBe(popover.attributes('id'))
  expect(button.attributes('aria-expanded')).toBe('true')
  return popover.findAll('p').map((p) => p.text())
}

describe('ApplicationUnavailableCard (SR-009, AC-014, AC-016, AC-018, AC-019)', () => {
  it('uses the flat grey card and neutral tile; only the action is bright', () => {
    const wrapper = render({ listingItem: listed() })
    const surface = find(wrapper, 'application-unavailable-card')
    expect(surface.classes()).toEqual(expect.arrayContaining(['bg-slate-100', 'shadow-none']))
    expect(surface.classes()).not.toContainEqual(expect.stringMatching(/^(opacity-|grayscale)/))
    const tile = wrapper.getComponent(ApplicationIconTile)
    expect(tile.classes()).toEqual(expect.arrayContaining(['!bg-slate-200', '!text-slate-500']))
    expect(tile.classes()).not.toContainEqual(expect.stringMatching(/^(opacity-|grayscale)/))
    expect(wrapper.get('h3').classes()).toContain('text-slate-600')
    expect(find(wrapper, 'application-unavailable-version').classes()).toContain('text-slate-600')
    expect(footer(wrapper).classes()).toContain('border-slate-200')
    expect(wrapper.find('img, details').exists()).toBe(false)
    expect(wrapper.text()).not.toMatch(/Open|Running|older|version|Unsupported/i)
  })

  const cases: [string, Partial<UnavailableApplication>, ApplicationListingItem | null, string, string, string, string][] = [
    // viewer, cause and verified offers: the one button, subtitle, reason and explanation (if blocked).
    ['3 older', {}, listed(), 'Update 1.2.0', '1.1.0', olderReason, ''],
    ['3 broken', damaged, listed(), 'Update 1.2.0', '1.1.0', damageReason, ''],
    ['4 broken equal', damaged, same, 'Reinstall', '1.1.0', damageReason, ''],
    ['6 gone', damaged, listed({ version: null, updateAvailable: false }), '', '1.1.0', damageReason, 'No longer listed.'],
    ['6 older gone', {}, null, '', '1.1.0', olderReason, 'No longer listed.'],
    ['7 older equal', {}, same, '', '1.1.0', olderReason, 'No new version yet.'],
    ['7 broken lower', damaged, { ...same, version: '1.0.0' }, '', '1.1.0', damageReason, 'No new version yet.'],
    ['7 broken made for older', damaged, { ...same, madeForOlderAutoByteus: true }, '', '1.1.0', damageReason, 'No new version yet.'],
    ['7 broken incompatible', damaged, { ...same, needsNewerAutoByteus: true }, '', '1.1.0', damageReason, 'No new version yet.'],
    ['2 newer', future, listed({ minimumAutoByteus: '1.5.17' }), 'Update AutoByteus 1.5.17+', '1.1.0', 'Needs AutoByteus 1.5.17+.', ''],
    ['2 newer file', { ...future, sourceKind: 'FILE' }, null, 'Update AutoByteus', 'From a file', newerReason, ''],
    ['2 built-in', { ...damaged, sourceKind: 'BUILT_IN', installedVersion: null, removable: false }, null, 'Update AutoByteus', '', damageReason, ''],
    ['8 older file', { sourceKind: 'FILE' }, null, 'Reinstall', 'From a file', olderReason, ''],
    ['8 damaged file', { ...damaged, sourceKind: 'FILE' }, null, 'Reinstall', 'From a file', damageReason, ''],
    ['9 older folder', { sourceKind: 'LOCAL_PATH' }, null, 'Reinstall', 'From a folder', olderReason, ''],
    ['9 damaged folder', { ...damaged, sourceKind: 'LOCAL_PATH' }, null, 'Reinstall', 'From a folder', damageReason, ''],
  ]
  it.each(cases)('owner row %s', async (_name, fields, listingItem, button, subtitle, reason, blocked) => {
    const application = refused(fields)
    const wrapper = render({ application, listingItem })
    expect(find(wrapper, 'application-unavailable-version').exists()).toBe(Boolean(subtitle))
    if (subtitle) expect(find(wrapper, 'application-unavailable-version').text()).toBe(subtitle)
    expect(footer(wrapper).findAll('button')).toHaveLength(button ? 1 : 0)
    expect(footer(wrapper).text()).toBe(button)
    expect(wrapper.find('button:disabled').exists()).toBe(false)
    if (button) {
      const control = footer(wrapper).get('button')
      expect(control.classes()).toEqual(expect.arrayContaining(['bg-white', 'border-blue-200', 'text-blue-700', 'hover:bg-blue-50']))
      await control.trigger('click')
      if (button === 'Reinstall') expect(wrapper.emitted('reinstall')).toEqual([[application]])
      else if (button.startsWith('Update AutoByteus')) expect(wrapper.emitted('update-autobyteus')).toEqual([[]])
      else {
        expect(control.attributes('aria-label')).toBe('Update to 1.2.0')
        expect(wrapper.emitted('update')).toEqual([[listingItem!.listingId]])
      }
    }
    expect(await showWhy(wrapper)).toEqual([reason, blocked, application.detail].filter(Boolean))
  })
  it.each(cases)('non-owner row 1 overrides %s', async (_name, fields, listingItem) => {
    const application = refused(fields)
    const wrapper = render({ application, listingItem, owner: false, failure: 'private', listingPending: 'update' })
    expect(wrapper.findAll('button')).toHaveLength(1)
    expect(find(wrapper, 'application-unavailable-version').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('private')
    const reason = application.refusal === 'INVALID' ? damageReason : application.refusal === 'NEEDS_NEWER_AUTOBYTEUS' ? newerReason : olderReason
    expect(await showWhy(wrapper)).toEqual([reason, "Only the node's owner can fix it."])
  })
  it('5: ignores stale offers on an error, then shows an actionable version on refresh', async () => {
    const wrapper = render({ listState: 'unavailable', listingItem: listed() })
    expect(footer(wrapper).text()).toBe('')
    expect(await showWhy(wrapper)).toEqual([olderReason, "Can't reach the app list.", refused().detail])
    await wrapper.setProps({ listState: 'verified' })
    expect(find(wrapper, 'application-unavailable-update').exists()).toBe(true)
  })

  it('closes pinned info on Escape, scroll and outside pointer down, and toggles on click', async () => {
    const wrapper = render()
    const trigger = find(wrapper, 'application-unavailable-why')
    for (const close of [() => trigger.trigger('keydown.esc'), () => window.dispatchEvent(new Event('scroll')),
      () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })), () => trigger.trigger('click')]) {
      await showWhy(wrapper)
      await close()
      await wrapper.vm.$nextTick()
      expect(trigger.attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('[role="tooltip"]').exists()).toBe(false)
    }
  })

  it.each([
    [{ listingPending: 'update' }, 'Updating…'],
    [{ listingPending: 'reinstall' }, 'Reinstalling…'],
    [{ packagePending: 'reload' }, 'Reinstalling…'],
    [{ packagePending: 'reinstall' }, 'Reinstalling…'],
    [{ listingItem: listed({ busy: true }) }, 'Updating…'],
    [{ listingItem: { ...same, busy: true } }, 'Working…'],
    [{ listingItem: listed({ busy: true }), listingPending: 'remove' }, 'Removing…'],
    [{ packagePending: 'remove' }, 'Removing…'],
  ] as const)('busy replaces the action: %o', (props, label) => {
    const wrapper = render({ listingItem: listed(), ...props })
    expect(find(wrapper, 'application-unavailable-busy').text()).toBe(label)
    expect(footer(wrapper).find('button').exists()).toBe(false)
    expect(find(wrapper, 'application-card-menu-button').attributes('disabled')).toBeDefined()
  })

  it('shows only Remove, names related apps, and respects registry removability', async () => {
    const application = refused({ sourceKind: 'LOCAL_PATH' })
    const wrapper = render({ application, together: ['Brief Review', 'Brief Studio'] })
    const menu = find(wrapper, 'application-card-menu-button')
    expect(menu.classes()).toEqual(expect.arrayContaining(['text-slate-500', 'hover:bg-slate-200']))
    await menu.trigger('click')
    expect(find(wrapper, 'application-card-menu-together').text()).toContain('Brief Review and Brief Studio')
    expect(wrapper.findAll('[role="menuitem"]')).toHaveLength(1)
    await find(wrapper, 'application-card-remove').trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[application]])
    expect(find(render({ application: refused({ removable: false }) }), 'application-card-menu-button').exists()).toBe(false)
  })

  it('shows a real failure with a retry', () => {
    const wrapper = render({ application: damaged, listingItem: same, failure: 'The download failed.' })
    expect(find(wrapper, 'application-unavailable-failed').text()).toBe('The download failed.')
    expect(footer(wrapper).text()).toBe('Reinstall')
  })
})
