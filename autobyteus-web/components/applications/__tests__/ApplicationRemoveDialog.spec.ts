import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ApplicationRemoveDialog from '../ApplicationRemoveDialog.vue'
import type { RemoveTarget } from '~/stores/applicationsPageStore'

vi.mock('~/composables/useLocalization', async () => {
  const { tApplicationsPage: t } = await import('~/test-support/applicationsPageTexts')
  return { useLocalization: () => ({ t, resolvedLocale: 'en' }) }
})

/** The Remove confirmation says what Remove takes and keeps (autobyteus-774, moved from Settings → Applications). */
const target = (name: string, kind: RemoveTarget['kind'], applications: string[] = []): RemoveTarget => ({
  name, kind, applications, packageId: `pkg-${name}`, listingItem: null,
})
const render = (value: RemoveTarget | null) =>
  mount(ApplicationRemoveDialog, { props: { target: value }, global: { stubs: { Teleport: true } } })

describe('ApplicationRemoveDialog', () => {
  it('shows nothing without a target', () => {
    expect(render(null).find('[data-testid="application-remove-dialog"]').exists()).toBe(false)
  })

  it('says the secrets go and the data is kept, and confirms or cancels', async () => {
    const wrapper = render(target('Todo', 'listing'))
    const dialog = wrapper.get('[data-testid="application-remove-dialog"]')
    expect(dialog.attributes('role')).toBe('alertdialog')
    expect(dialog.text()).toContain('Remove Todo?')
    expect(dialog.text()).toContain('Todo and its saved secrets leave this node. Its data is kept.')
    expect(dialog.text()).not.toContain('Your folder is not changed')
    await wrapper.get('[data-testid="application-remove-confirm"]').trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    await wrapper.get('[data-testid="application-remove-overlay"]').trigger('click')
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })

  it('for a folder install it adds that the folder is not changed', () => {
    expect(render(target('todo', 'folder')).get('[data-testid="application-remove-dialog"]').text()).toContain('Your folder is not changed.')
    expect(render(target('todo', 'file')).get('[data-testid="application-remove-dialog"]').text()).not.toContain('Your folder')
  })

  it('for a folder of several applications it names the folder and every application in it', () => {
    const text = render(target('my-apps', 'folderMany', ['Todo', 'Notes', 'Radar'])).get('[data-testid="application-remove-dialog"]').text()
    expect(text).toContain('Remove my-apps?')
    expect(text).toContain('Todo, Notes, and Radar and their saved secrets leave this node.')
    expect(text).toContain('Your folder is not changed.')
  })
})
