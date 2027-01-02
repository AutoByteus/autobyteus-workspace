import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ApplicationInstallDialog from '../ApplicationInstallDialog.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useApplicationPackagesStore, type ApplicationImportQuestion } from '~/stores/applicationPackagesStore'
import { useApplicationsPageStore } from '~/stores/applicationsPageStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { nodeApplication, readApplicationCatalog } from '~/test-support/applicationCatalogFixture'
import type { RunningApplicationState } from '~/types/runningApplications'

const { query } = vi.hoisted(() => ({ query: vi.fn() }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query }) }))

/**
 * autobyteus-940 (REQ-001, REQ-002, REQ-003, REQ-006, REQ-007): "Install from file or folder" on the Applications page.
 * One field takes an absolute path on the window's node, of a folder or a .tar.gz file. The node asks before it installs
 * a file it has not checked, and before it replaces one; on success the dialog closes and the page marks the new card;
 * the node's reason keeps it open with the path. There is no file button and no Browse….
 * autobyteus-87 (DEC-006): the Replace question of an app that runs also says that replacing it stops it.
 */
const unchecked: ApplicationImportQuestion = { kind: 'unchecked' }
const replaceFileProbe: ApplicationImportQuestion = { kind: 'replace', application: { packageId: 'application-file:file-probe', name: 'File Probe' } }

const render = (reinstallPackageId?: string) => {
  const packages = useApplicationPackagesStore()
  const page = useApplicationsPageStore()
  const markNewInstalls = vi.spyOn(page, 'markNewInstalls').mockResolvedValue()
  const install = vi.spyOn(packages, 'importApplicationPackage').mockResolvedValue(null)
  const wrapper = mount(ApplicationInstallDialog, { props: { nodeName: 'build-box', reinstallPackageId }, attachTo: document.body })
  return { packages, page, markNewInstalls, install, wrapper }
}
type Wrapper = ReturnType<typeof render>['wrapper']
const byId = (wrapper: Wrapper, id: string) => wrapper.find(`[data-testid="${id}"]`)
const dialogOf = (wrapper: Wrapper) => wrapper.get('[data-testid="application-install-dialog"]')
const fieldOf = (wrapper: Wrapper) => wrapper.get('[data-testid="application-path-input"]').element as HTMLInputElement
/** Presses a button as the owner does: it has the focus when it is clicked. */
const press = async (wrapper: Wrapper, id: string) => {
  const button = wrapper.get(`[data-testid="${id}"]`)
  ;(button.element as HTMLElement).focus()
  await button.trigger('click')
  await flushPromises()
}
const typeAndInstall = async (wrapper: Wrapper, path: string) => {
  await wrapper.get('[data-testid="application-path-input"]').setValue(path)
  await wrapper.get('[data-testid="application-install-path"]').trigger('submit')
  await flushPromises()
}
/** The node's running list: each named application in that state, and no others. */
const nodeRuns = (states: Record<string, RunningApplicationState> = {}) => useRunningApplicationsStore().applyMessage({
  type: 'RUNNING_APPLICATIONS',
  payload: {
    applications: Object.entries(states).map(([applicationId, state]) => ({ applicationId, state, workingAgentCount: 0, agentActivityRevision: 0 })),
    stoppedApplicationIds: [],
    installedApplicationsRevision: 0,
    nodeInstanceId: 'node-1',
  },
})
/** The installed applications: File Probe of the package to replace, and one of another package. */
const installProbeAndAnother = (translations: Record<string, { name: string }> | null = null) => readApplicationCatalog(query, [
  nodeApplication({ id: 'app-file-probe', packageId: 'application-file:file-probe', name: 'File Probe', translations }),
  nodeApplication({ id: 'app-other', packageId: 'application-file:other', name: 'Other' }),
])
/** Esc where the focus is, as the keyboard sends it. */
const escape = () => document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))

describe('ApplicationInstallDialog', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('is a labelled dialog that closes with ✕, the overlay or Escape', async () => {
    const { wrapper } = render()
    const dialog = dialogOf(wrapper)
    expect(dialog.attributes('role')).toBe('dialog')
    expect(dialog.attributes('aria-labelledby')).toBe('application-install-title')
    await dialog.trigger('keydown', { key: 'Escape' })
    await wrapper.get('[data-testid="application-install-overlay"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
    wrapper.unmount()
  })

  it('asks for one absolute path on the named node, with no file button and no Browse…', () => {
    const { wrapper } = render()
    expect(wrapper.get('label').text()).toBe('Absolute path on build-box')
    expect(fieldOf(wrapper).getAttribute('placeholder')).toBe('/path/to/app.tar.gz or /path/to/folder')
    expect(wrapper.findAll('input')).toHaveLength(1)
    expect(wrapper.find('input[type="file"]').exists()).toBe(false)
    expect(wrapper.findAll('button').map((button) => button.text()).filter(Boolean)).toEqual(['Install'])
    expect(byId(wrapper, 'application-path-install').attributes('disabled')).toBeDefined()
    expect(wrapper.html().toLowerCase()).not.toContain('github')
    wrapper.unmount()
  })

  it('installs the trimmed path, then closes and marks the card Installed', async () => {
    const { markNewInstalls, install, wrapper } = render()
    await typeAndInstall(wrapper, '  /work/todo-dev ')
    expect(install).toHaveBeenCalledWith({ sourceKind: 'LOCAL_PATH', source: '/work/todo-dev' })
    expect(markNewInstalls).toHaveBeenCalledWith(expect.any(Set), 'installed', null)
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
  })

  it('shows the node\'s reason under the field, keeps the path, and gives the field the focus back', async () => {
    const { install, markNewInstalls, wrapper } = render()
    install.mockImplementationOnce(async () => {
      // A browser drops the focus of a field that becomes disabled.
      ;(document.activeElement as HTMLElement).blur()
      throw new Error('There is no file or folder at /work/none on this node.')
    })
    fieldOf(wrapper).focus()
    await typeAndInstall(wrapper, '/work/none')
    expect(wrapper.get('[data-testid="application-install-error"]').text()).toBe('There is no file or folder at /work/none on this node.')
    expect(fieldOf(wrapper).value).toBe('/work/none')
    expect(document.activeElement).toBe(fieldOf(wrapper))
    expect(markNewInstalls).not.toHaveBeenCalled()
    expect(wrapper.emitted('close')).toBeUndefined()
    escape()
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
  })

  it('cannot be closed or sent twice while the node works', async () => {
    const { install, wrapper } = render()
    let finish!: () => void
    install.mockImplementationOnce(() => new Promise((resolve) => { finish = () => resolve(null) }))
    await typeAndInstall(wrapper, '/work/todo')
    expect(dialogOf(wrapper).attributes('aria-busy')).toBe('true')
    expect(fieldOf(wrapper).disabled).toBe(true)
    expect(byId(wrapper, 'application-path-install').text()).toBe('Installing…')
    await dialogOf(wrapper).trigger('keydown', { key: 'Escape' })
    await wrapper.get('[data-testid="application-install-overlay"]').trigger('click')
    await wrapper.get('[data-testid="application-install-path"]').trigger('submit')
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(install).toHaveBeenCalledTimes(1)
    finish()
    await flushPromises()
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()
  })

  describe('a package file', () => {
    it.each([
      ['/home/ryan/Downloads/todo-1.1.0.tar.gz', 'todo-1.1.0.tar.gz'],
      ['C:\\Users\\ryan\\Downloads\\todo-1.1.0.tgz', 'todo-1.1.0.tgz'],
    ])('warns first about the file of %s and installs only after the owner agrees', async (path, fileName) => {
      const { install, markNewInstalls, wrapper } = render()
      install.mockResolvedValueOnce(unchecked)
      await typeAndInstall(wrapper, path)
      expect(byId(wrapper, 'application-file-warning').text()).toContain(`${fileName} is not from the list.`)
      expect(byId(wrapper, 'application-path-input').exists()).toBe(false)
      expect(install).toHaveBeenCalledTimes(1)
      expect(markNewInstalls).not.toHaveBeenCalled()
      await press(wrapper, 'application-file-install')
      expect(install).toHaveBeenLastCalledWith({ sourceKind: 'LOCAL_PATH', source: path, acceptUncheckedFile: true })
      expect(markNewInstalls).toHaveBeenCalledWith(expect.any(Set), 'installed', null)
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })

    it('returns to the field with the path on Cancel, having installed nothing', async () => {
      const { install, markNewInstalls, wrapper } = render()
      install.mockResolvedValueOnce(unchecked)
      await typeAndInstall(wrapper, '/srv/todo.tar.gz')
      await press(wrapper, 'application-file-cancel')
      expect(fieldOf(wrapper).value).toBe('/srv/todo.tar.gz')
      expect(byId(wrapper, 'application-install-error').exists()).toBe(false)
      expect(install).toHaveBeenCalledTimes(1)
      expect(markNewInstalls).not.toHaveBeenCalled()
      expect(wrapper.emitted('close')).toBeUndefined()
      expect(dialogOf(wrapper).element.contains(document.activeElement)).toBe(true)
      wrapper.unmount()
    })

    it('asks before replacing the same application from a file, then marks its package Replaced', async () => {
      const { install, markNewInstalls, wrapper } = render()
      install.mockResolvedValueOnce(unchecked).mockResolvedValueOnce(replaceFileProbe)
      await typeAndInstall(wrapper, '/srv/probe-2.tar.gz')
      await press(wrapper, 'application-file-install')
      expect(byId(wrapper, 'application-file-replace').text()).toContain('Replace File Probe?')
      expect(wrapper.emitted('close')).toBeUndefined()
      await press(wrapper, 'application-file-replace-confirm')
      expect(install).toHaveBeenLastCalledWith({ sourceKind: 'LOCAL_PATH', source: '/srv/probe-2.tar.gz', acceptUncheckedFile: true, replace: true })
      expect(markNewInstalls).toHaveBeenCalledWith(expect.any(Set), 'replaced', 'application-file:file-probe')
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })

    it('asks before it installs a folder again, by the folder\'s name when it holds several applications (autobyteus-162)', async () => {
      const packageId = 'application-local:%2Fsrv%2Fmy-apps'
      const folder = (names: string[]) => readApplicationCatalog(query, names.map((name) => nodeApplication({ id: `app-${name}`, packageId, name })))
      const { install, markNewInstalls, wrapper } = render()
      install.mockResolvedValueOnce({ kind: 'replace', application: { packageId, name: 'my-apps' } })
      await folder(['Todo'])
      await typeAndInstall(wrapper, '/srv/my-apps')
      expect(byId(wrapper, 'application-file-replace').text()).toContain('Todo is already installed. Its data and settings are kept.')
      await folder(['Todo', 'Notes'])
      await flushPromises()
      expect(byId(wrapper, 'application-file-replace').text()).toContain('Replace my-apps?')
      await press(wrapper, 'application-file-replace-confirm')
      expect(install).toHaveBeenLastCalledWith(expect.objectContaining({ source: '/srv/my-apps', replace: true }))
      expect(markNewInstalls).toHaveBeenCalledWith(expect.any(Set), 'replaced', packageId)
      wrapper.unmount()
    })

    const askReplace = async (translations: Record<string, { name: string }> | null = null) => {
      await installProbeAndAnother(translations)
      const rendered = render()
      rendered.install.mockResolvedValueOnce(replaceFileProbe)
      await typeAndInstall(rendered.wrapper, '/srv/probe-2.tar.gz')
      return rendered
    }
    const stopsIt = 'It is running. Replacing it stops it and its agents. It starts again the next time you enter it.'

    it.each(['STARTING', 'RUNNING', 'STOPPING'] as const)('says in the Replace question that replacing stops an app that is %s', async (state) => {
      nodeRuns({ 'app-file-probe': state })
      const { wrapper } = await askReplace()
      expect(wrapper.get('[data-testid="application-file-replace-stops"]').text()).toBe(stopsIt)
      wrapper.unmount()
    })

    it('says nothing about a stop when the app of the package does not run, though another app does', async () => {
      nodeRuns({ 'app-other': 'RUNNING' })
      const { wrapper } = await askReplace()
      expect(byId(wrapper, 'application-file-replace').text()).toContain('Replace File Probe?')
      expect(byId(wrapper, 'application-file-replace-stops').exists()).toBe(false)
      wrapper.unmount()
    })

    it('follows the node\'s running list while the Replace question is open', async () => {
      const { wrapper } = await askReplace()
      expect(byId(wrapper, 'application-file-replace-stops').exists()).toBe(false)
      nodeRuns({ 'app-file-probe': 'RUNNING' })
      await flushPromises()
      expect(byId(wrapper, 'application-file-replace-stops').exists()).toBe(true)
      nodeRuns()
      await flushPromises()
      expect(byId(wrapper, 'application-file-replace-stops').exists()).toBe(false)
      wrapper.unmount()
    })

    it('says that replacing stops the app in Chinese', async () => {
      await useLocalization().setPreference('zh-CN')
      try {
        nodeRuns({ 'app-file-probe': 'RUNNING' })
        const { wrapper } = await askReplace()
        expect(wrapper.get('[data-testid="application-file-replace-stops"]').text()).toBe('它正在运行。替换会停止它和它的智能体。下次进入时它会重新启动。')
        wrapper.unmount()
      } finally {
        await useLocalization().setPreference('system')
      }
    })

    it('asks with the application\'s shown name, as its card has it, and follows a language switch (autobyteus-1001, AC-005)', async () => {
      const { wrapper } = await askReplace({ 'zh-CN': { name: '文件探针' } })
      const question = byId(wrapper, 'application-file-replace')
      expect(question.text()).toContain('Replace File Probe?')
      await useLocalization().setPreference('zh-CN')
      try {
        await flushPromises()
        expect(question.text()).toContain('替换 文件探针？')
        expect(question.text()).not.toContain('File Probe')
      } finally {
        await useLocalization().setPreference('system')
        wrapper.unmount()
      }
    })

    it('returns to the field on Cancel of the Replace question', async () => {
      const { install, wrapper } = render()
      install.mockResolvedValueOnce(replaceFileProbe)
      await typeAndInstall(wrapper, '/srv/probe-2.tar.gz')
      await press(wrapper, 'application-file-replace-cancel')
      expect(fieldOf(wrapper).value).toBe('/srv/probe-2.tar.gz')
      expect(install).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    })

    it('keeps the focus in the dialog when a question takes the field\'s place, so Esc still closes it', async () => {
      const { install, wrapper } = render()
      install.mockResolvedValueOnce(unchecked)
      fieldOf(wrapper).focus()
      await typeAndInstall(wrapper, '/srv/probe.tar.gz')
      expect(document.activeElement).toBe(dialogOf(wrapper).element)
      escape()
      expect(wrapper.emitted('close')).toHaveLength(1)
      wrapper.unmount()
    })

    it('returns to the field with the node\'s reason when the answer is refused', async () => {
      const { install, wrapper } = render()
      install.mockResolvedValueOnce(unchecked).mockRejectedValueOnce(new Error('The file is not an application package.'))
      await typeAndInstall(wrapper, '/srv/broken.tar.gz')
      await press(wrapper, 'application-file-install')
      expect(wrapper.get('[data-testid="application-install-error"]').text()).toBe('The file is not an application package.')
      expect(fieldOf(wrapper).value).toBe('/srv/broken.tar.gz')
      expect(document.activeElement).toBe(fieldOf(wrapper))
      expect(wrapper.emitted('close')).toBeUndefined()
      wrapper.unmount()
    })
  })

  it('focuses the path field for Reinstall, keeps both questions and reports a Replace failure on the card', async () => {
    const id = 'application-file:todo'
    const { page, install, wrapper } = render(id)
    await flushPromises()
    expect(document.activeElement).toBe(fieldOf(wrapper))
    install
      .mockImplementationOnce(async () => {
        expect(page.pending[id]).toBeUndefined()
        return unchecked
      })
      .mockResolvedValueOnce(replaceFileProbe)
      .mockImplementationOnce(async () => {
        expect(page.pending[id]).toBe('reinstall')
        throw new Error('Replace failed.')
      })
    await typeAndInstall(wrapper, '/srv/todo.tar.gz')
    await press(wrapper, 'application-file-install')
    expect(page.failures[id]).toBeUndefined()
    await press(wrapper, 'application-file-replace-confirm')
    expect(page.pending[id]).toBeUndefined()
    expect(page.failures[id]).toBe('Replace failed.')
    wrapper.unmount()
  })
})
