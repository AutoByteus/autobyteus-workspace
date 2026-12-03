import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ApplicationSelfInstallPanel from '../ApplicationSelfInstallPanel.vue'
import { ApplicationPackageFileError } from '~/services/applications/applicationPackageFileClient'
import { useApplicationPackagesStore, type ApplicationPackageListItem } from '~/stores/applicationPackagesStore'

/** "Install it yourself": a folder, and a file after a warning with a confirmation before it replaces (REQ-011, REQ-016). */
const folderRow: ApplicationPackageListItem = {
  packageId: 'application-local:abc', displayName: 'todo-dev', sourceKind: 'LOCAL_PATH', sourceSummary: '/work/todo-dev', fileName: null,
  applicationCount: 1, isPlatformOwned: false, isRemovable: true,
}
const fileRow: ApplicationPackageListItem = {
  packageId: 'application-file:todo', displayName: 'todo', sourceKind: 'FILE', sourceSummary: null, fileName: 'todo-1.0.0.tar.gz',
  applicationCount: 1, isPlatformOwned: false, isRemovable: true,
}
const listedRow: ApplicationPackageListItem = { ...fileRow, packageId: 'application-listing:acme/todo', sourceKind: 'LISTING', fileName: null }
const platformRow: ApplicationPackageListItem = { ...fileRow, packageId: 'built-in:applications', sourceKind: 'BUILT_IN', isPlatformOwned: true, isRemovable: false }
const archive = new File(['x'], 'todo-1.1.0.tar.gz', { type: 'application/gzip' })

const mountPanel = () => {
  const store = useApplicationPackagesStore()
  const wrapper = mount(ApplicationSelfInstallPanel, { attachTo: document.body })
  return { store, wrapper }
}
const choose = async (wrapper: ReturnType<typeof mountPanel>['wrapper'], file: File = archive) => {
  const input = wrapper.get('[data-testid="application-file-input"]')
  Object.defineProperty(input.element, 'files', { configurable: true, value: [file] })
  await input.trigger('change')
}
const byId = (wrapper: ReturnType<typeof mountPanel>['wrapper'], id: string) => wrapper.find(`[data-testid="${id}"]`)

describe('ApplicationSelfInstallPanel', () => {
  beforeEach(() => setActivePinia(createPinia()))

  describe('from a folder (AC-009)', () => {
    it('installs the path, clears the field and says so', async () => {
      const { store, wrapper } = mountPanel()
      const install = vi.spyOn(store, 'importApplicationPackage').mockResolvedValue()
      expect(byId(wrapper, 'application-folder-install').attributes('disabled')).toBeDefined()
      await wrapper.get('[data-testid="application-folder-input"]').setValue('  /work/todo-dev ')
      await wrapper.get('[data-testid="application-folder-install"]').trigger('click')
      await flushPromises()
      expect(install).toHaveBeenCalledWith({ sourceKind: 'LOCAL_PATH', source: '/work/todo-dev' })
      expect((wrapper.get('[data-testid="application-folder-input"]').element as HTMLInputElement).value).toBe('')
      expect(wrapper.get('[data-testid="application-self-done"]').text()).toBe('The application folder is installed.')
    })

    it('shows why it was refused and keeps the path for another try', async () => {
      const { store, wrapper } = mountPanel()
      vi.spyOn(store, 'importApplicationPackage').mockImplementation(async () => { store.error = 'The folder holds no application.'; throw new Error('x') })
      await wrapper.get('[data-testid="application-folder-input"]').setValue('/work/none')
      await wrapper.get('[data-testid="application-folder-install"]').trigger('click')
      await flushPromises()
      expect(wrapper.get('[data-testid="application-self-error"]').text()).toBe('The folder holds no application.')
      expect((wrapper.get('[data-testid="application-folder-input"]').element as HTMLInputElement).value).toBe('/work/none')
    })

    it('has no GitHub link field, option or wording (UC-008)', () => {
      const { wrapper } = mountPanel()
      expect(wrapper.html().toLowerCase()).not.toContain('github')
    })
  })

  describe('from a file (AC-015)', () => {
    it('warns that AutoByteus has not checked it, and installs nothing until the owner agrees', async () => {
      const { store, wrapper } = mountPanel()
      const install = vi.spyOn(store, 'installFile').mockResolvedValue({ packageId: fileRow.packageId, applicationName: 'Todo', replaced: false })
      await choose(wrapper)
      const warning = wrapper.get('[data-testid="application-file-warning"]')
      expect(warning.text()).toContain('AutoByteus has not checked this application')
      expect(warning.text()).toContain('todo-1.1.0.tar.gz is not from the list of applications')
      expect(install).not.toHaveBeenCalled()
      await wrapper.get('[data-testid="application-file-install"]').trigger('click')
      await flushPromises()
      expect(install).toHaveBeenCalledWith(archive, false)
      expect(wrapper.get('[data-testid="application-self-done"]').text()).toBe('Todo is installed.')
      expect(byId(wrapper, 'application-file-warning').exists()).toBe(false)
    })

    it('Cancel in the warning drops the file and installs nothing', async () => {
      const { store, wrapper } = mountPanel()
      const install = vi.spyOn(store, 'installFile').mockResolvedValue({ packageId: '', applicationName: '', replaced: false })
      await choose(wrapper)
      await wrapper.get('[data-testid="application-file-cancel"]').trigger('click')
      expect(byId(wrapper, 'application-file-warning').exists()).toBe(false)
      expect(install).not.toHaveBeenCalled()
    })

    it('asks before replacing an application already installed from a file, then replaces', async () => {
      const { store, wrapper } = mountPanel()
      const install = vi.spyOn(store, 'installFile')
        .mockRejectedValueOnce(new ApplicationPackageFileError('APPLICATION_ALREADY_INSTALLED', 'Todo is already installed from a file.', 'Todo'))
        .mockResolvedValueOnce({ packageId: fileRow.packageId, applicationName: 'Todo', replaced: true })
      await choose(wrapper)
      await wrapper.get('[data-testid="application-file-install"]').trigger('click')
      await flushPromises()
      const replace = wrapper.get('[data-testid="application-file-replace"]')
      expect(replace.text()).toContain('Replace Todo?')
      expect(replace.text()).toContain('Its data and configuration are kept')
      expect(byId(wrapper, 'application-file-warning').exists()).toBe(false)
      expect(install).toHaveBeenCalledTimes(1)
      await wrapper.get('[data-testid="application-file-replace-confirm"]').trigger('click')
      await flushPromises()
      expect(install).toHaveBeenLastCalledWith(archive, true)
      expect(wrapper.get('[data-testid="application-self-done"]').text()).toBe('Todo is replaced.')
      expect(byId(wrapper, 'application-file-replace').exists()).toBe(false)
    })

    it('a refused file shows the node\'s reason and installs nothing', async () => {
      const { store, wrapper } = mountPanel()
      vi.spyOn(store, 'installFile').mockRejectedValue(new ApplicationPackageFileError('APPLICATION_PACKAGE_REFUSED', 'The package holds more than one application.'))
      await choose(wrapper)
      await wrapper.get('[data-testid="application-file-install"]').trigger('click')
      await flushPromises()
      expect(wrapper.get('[data-testid="application-self-error"]').text()).toBe('The package holds more than one application.')
      expect(byId(wrapper, 'application-file-warning').exists()).toBe(false)
    })
  })

  describe('what was installed this way (AC-005, AC-009)', () => {
    it('lists folder and file installs only, folders with Reload, and asks the section to remove', async () => {
      const { store, wrapper } = mountPanel()
      store.applicationPackages = [platformRow, listedRow, fileRow, folderRow]
      await wrapper.vm.$nextTick()
      expect(wrapper.findAll('[data-testid^="application-row-"]').filter((row) => row.element.tagName === 'LI')).toHaveLength(2)
      expect(wrapper.get('[data-testid="application-row-source-application-local:abc"]').text()).toBe('/work/todo-dev')
      expect(wrapper.get('[data-testid="application-row-source-application-file:todo"]').text()).toBe('From todo-1.0.0.tar.gz')
      expect(byId(wrapper, 'application-row-reload-application-file:todo').exists()).toBe(false)

      const reload = vi.spyOn(store, 'reloadApplicationPackage').mockResolvedValue()
      await wrapper.get('[data-testid="application-row-reload-application-local:abc"]').trigger('click')
      await flushPromises()
      expect(reload).toHaveBeenCalledWith('application-local:abc')
      expect(wrapper.get('[data-testid="application-self-done"]').text()).toBe('todo-dev is reloaded.')

      await wrapper.get('[data-testid="application-row-remove-application-file:todo"]').trigger('click')
      expect(wrapper.emitted('remove')![0][0]).toMatchObject({ packageId: 'application-file:todo' })
    })

    it('says nothing is installed this way yet', () => {
      expect(mountPanel().wrapper.get('[data-testid="application-self-empty"]').text()).toBe('Nothing is installed this way yet.')
    })
  })
})
