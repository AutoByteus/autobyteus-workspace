import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ApplicationInstallDialog from '../ApplicationInstallDialog.vue'
import { ApplicationPackageFileError } from '~/services/applications/applicationPackageFileClient'
import { useApplicationPackagesStore } from '~/stores/applicationPackagesStore'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'

/**
 * autobyteus-774 (REQ-003): "Install from file or folder" on the Applications page, with what Settings → Applications'
 * "Install it yourself" did: a file after a warning (Replace after a confirmation), a built folder. On success the dialog
 * closes and the page marks the new card; the node's reason keeps it open.
 */
const archive = new File(['x'], 'todo-1.1.0.tar.gz', { type: 'application/gzip' })

const render = (reinstallPackageId?: string) => {
  const packages = useApplicationPackagesStore()
  const page = useApplicationsPageStore()
  const markNewInstalls = vi.spyOn(page, 'markNewInstalls').mockResolvedValue()
  const wrapper = mount(ApplicationInstallDialog, { props: { reinstallPackageId }, attachTo: document.body })
  return { packages, markNewInstalls, wrapper }
}
type Wrapper = ReturnType<typeof render>['wrapper']
const byId = (wrapper: Wrapper, id: string) => wrapper.find(`[data-testid="${id}"]`)
/** Presses a button as the owner does: it has the focus when it is clicked. */
const press = async (wrapper: Wrapper, id: string) => {
  const button = wrapper.get(`[data-testid="${id}"]`)
  ;(button.element as HTMLElement).focus()
  await button.trigger('click')
  await flushPromises()
}
/** Esc where the focus is, as the keyboard sends it. */
const escape = () => document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
const choose = async (wrapper: Wrapper) => {
  const input = wrapper.get('[data-testid="application-file-input"]')
  Object.defineProperty(input.element, 'files', { configurable: true, value: [archive] })
  await input.trigger('change')
}

describe('ApplicationInstallDialog', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('is a labelled dialog that closes with ✕, the overlay or Escape', async () => {
    const { wrapper } = render()
    const dialog = wrapper.get('[data-testid="application-install-dialog"]')
    expect(dialog.attributes('role')).toBe('dialog')
    expect(dialog.attributes('aria-labelledby')).toBe('application-install-title')
    await dialog.trigger('keydown', { key: 'Escape' })
    await wrapper.get('[data-testid="application-install-overlay"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
    wrapper.unmount()
  })

  describe('from a file', () => {
    it('focuses file choice for Reinstall, keeps both confirmations and reports a Replace failure', async () => {
      const id = 'application-file:todo'
      const { packages, wrapper } = render(id)
      const page = useApplicationsPageStore()
      await flushPromises()
      expect(document.activeElement).toBe(byId(wrapper, 'application-file-choose').element)
      vi.spyOn(packages, 'installFile')
        .mockRejectedValueOnce(new ApplicationPackageFileError('APPLICATION_ALREADY_INSTALLED', 'already', 'Todo'))
        .mockImplementationOnce(async () => {
          expect(page.pending[id]).toBe('reinstall')
          throw new Error('Replace failed.')
        })
      await choose(wrapper)
      await press(wrapper, 'application-file-install')
      expect(page.failures[id]).toBeUndefined()
      await press(wrapper, 'application-file-replace-confirm')
      expect(page.pending[id]).toBeUndefined()
      expect(page.failures[id]).toBe('Replace failed.')
      wrapper.unmount()
    })

    it('warns first, installs only after the owner agrees, then closes and marks the card Installed', async () => {
      const { packages, markNewInstalls, wrapper } = render()
      const install = vi.spyOn(packages, 'installFile').mockResolvedValue({ packageId: 'application-file:todo', applicationName: 'Todo', replaced: false })
      await choose(wrapper)
      expect(byId(wrapper, 'application-file-warning').text()).toContain('todo-1.1.0.tar.gz')
      expect(install).not.toHaveBeenCalled()
      await wrapper.get('[data-testid="application-file-install"]').trigger('click')
      await flushPromises()
      expect(install).toHaveBeenCalledWith(archive, false)
      expect(markNewInstalls).toHaveBeenCalledWith(expect.any(Set), 'installed', null)
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })

    it('asks before replacing the same application from a file, then marks its package Replaced', async () => {
      const { packages, markNewInstalls, wrapper } = render()
      // The application's name differs from the install's display name (its folder): the mark goes by package.
      const install = vi.spyOn(packages, 'installFile')
        .mockRejectedValueOnce(new ApplicationPackageFileError('APPLICATION_ALREADY_INSTALLED', 'already', 'File Probe'))
        .mockResolvedValueOnce({ packageId: 'application-file:file-probe', applicationName: 'File Probe', replaced: true })
      await choose(wrapper)
      await press(wrapper, 'application-file-install')
      expect(byId(wrapper, 'application-file-replace').text()).toContain('File Probe')
      expect(wrapper.emitted('close')).toBeUndefined()
      await press(wrapper, 'application-file-replace-confirm')
      expect(install).toHaveBeenLastCalledWith(archive, true)
      expect(markNewInstalls).toHaveBeenCalledWith(expect.any(Set), 'replaced', 'application-file:file-probe')
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })

    it('keeps the focus in the dialog when the Replace question takes the warning\'s place, so Esc still closes it', async () => {
      const { packages, wrapper } = render()
      vi.spyOn(packages, 'installFile')
        .mockRejectedValueOnce(new ApplicationPackageFileError('APPLICATION_ALREADY_INSTALLED', 'already', 'File Probe'))
      await choose(wrapper)
      await press(wrapper, 'application-file-install')
      expect(byId(wrapper, 'application-file-replace').exists()).toBe(true)
      expect(wrapper.get('[data-testid="application-install-dialog"]').element.contains(document.activeElement)).toBe(true)
      escape()
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })

    it('shows the node\'s reason and stays open', async () => {
      const { packages, wrapper } = render()
      vi.spyOn(packages, 'installFile').mockRejectedValue(new ApplicationPackageFileError('INVALID_PACKAGE', 'The file is not an application package.'))
      await choose(wrapper)
      await press(wrapper, 'application-file-install')
      expect(wrapper.get('[data-testid="application-install-error"]').text()).toBe('The file is not an application package.')
      expect(byId(wrapper, 'application-file-choose').exists()).toBe(true)
      expect(wrapper.emitted('close')).toBeUndefined()
      // The pressed Install went with the warning: the focus is back on the dialog, and Esc closes it (UI spec: Dialogs).
      expect(document.activeElement).toBe(wrapper.get('[data-testid="application-install-dialog"]').element)
      escape()
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })
  })

  describe('from a folder', () => {
    it('installs the trimmed path, then closes and marks the card Installed', async () => {
      const { packages, markNewInstalls, wrapper } = render()
      const install = vi.spyOn(packages, 'importApplicationPackage').mockResolvedValue()
      expect(wrapper.get('[data-testid="application-folder-install"]').attributes('disabled')).toBeDefined()
      await wrapper.get('[data-testid="application-folder-input"]').setValue('  /work/todo-dev ')
      await wrapper.get('[data-testid="application-install-folder"]').trigger('submit')
      await flushPromises()
      expect(install).toHaveBeenCalledWith({ sourceKind: 'LOCAL_PATH', source: '/work/todo-dev' })
      expect(markNewInstalls).toHaveBeenCalledWith(expect.any(Set), 'installed')
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })

    it('shows the node\'s reason, keeps the path and stays open', async () => {
      const { packages, wrapper } = render()
      vi.spyOn(packages, 'importApplicationPackage').mockImplementation(async () => { packages.error = 'The folder holds no application.'; throw new Error('x') })
      await wrapper.get('[data-testid="application-folder-input"]').setValue('/work/none')
      await wrapper.get('[data-testid="application-install-folder"]').trigger('submit')
      await flushPromises()
      expect(wrapper.get('[data-testid="application-install-error"]').text()).toBe('The folder holds no application.')
      expect((wrapper.get('[data-testid="application-folder-input"]').element as HTMLInputElement).value).toBe('/work/none')
      expect(wrapper.emitted('close')).toBeUndefined()
      wrapper.unmount()
    })

    it('has no GitHub link field or wording', () => {
      const { wrapper } = render()
      expect(wrapper.html().toLowerCase()).not.toContain('github')
      wrapper.unmount()
    })
  })
})
