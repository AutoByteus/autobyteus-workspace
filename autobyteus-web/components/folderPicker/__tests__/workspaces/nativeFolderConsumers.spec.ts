import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ApplicationInstallDialog from '~/components/applications/ApplicationInstallDialog.vue'
import ApplicationWorkspaceRootSelector from '~/components/applications/setup/ApplicationWorkspaceRootSelector.vue'
import IntegrationImportDialog from '~/components/integrations/IntegrationImportDialog.vue'
import SkillSourcesModal from '~/components/skills/SkillSourcesModal.vue'
import { useSkillSourcesStore } from '~/stores/skillSourcesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useWorkspaceStore } from '~/stores/workspace'
import { EMBEDDED_ENTRY_ID } from '~/types/node'

// AC-B13: the other embedded folder pickers share Chat's native dialog, not its handling of the result.
const showFolderDialog = vi.fn<Window['electronAPI']['showFolderDialog']>()
const stubs = { NuxtLink: RouterLinkStub }
const pickers = [
  { name: 'application install', render: () => mount(ApplicationInstallDialog, { global: { stubs } }),
    input: '#application-folder-path', browse: '[data-testid="application-folder-browse"]' },
  { name: 'application workspace', render: () => mount(ApplicationWorkspaceRootSelector, { props: { modelValue: '' }, global: { stubs } }),
    input: '[data-testid="application-folder-custom-path"]', browse: 'button' },
  { name: 'integration import', render: () => mount(IntegrationImportDialog, { global: { stubs } }),
    input: '#integration-import-link', browse: '[data-testid="integration-import-browse"]' },
  { name: 'skill source', render: () => mount(SkillSourcesModal, { global: { stubs } }),
    input: '#skill-source-input', browse: 'button.browse' },
]

beforeEach(() => {
  setActivePinia(createPinia())
  vi.spyOn(useWorkspaceStore(), 'fetchAllWorkspaces').mockResolvedValue()
  vi.spyOn(useSkillSourcesStore(), 'fetchSkillSources').mockResolvedValue()
  vi.spyOn(useSkillSourcesStore(), 'checkGitHubSources').mockResolvedValue()
  vi.stubGlobal('electronAPI', { showFolderDialog })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  showFolderDialog.mockReset()
})

describe.each(pickers)('$name', ({ render, input, browse }) => {
  it.each([true, false])('uses the node path, never a refused Windows path (shares local files: %s)', async (native) => {
    useWindowNodeContextStore().initializeFromWindowContext({
      windowId: 1, entryId: EMBEDDED_ENTRY_ID, nodeSharesThisComputer: native,
    }, 'http://localhost:3333')
    const view = render()
    const refusal = '[data-testid="windows-folder-refusal"]'
    const path = native ? '/work/Reports' : '/mnt/d/Shared/Reports'
    try {
      await flushPromises()
      if (!native) {
        showFolderDialog.mockResolvedValueOnce({ canceled: true, path: null, refused: 'NOT_SHARED', windowsPath: 'D:\\Private' })
        await view.get(browse).trigger('click')
        await flushPromises()
        expect(view.get(refusal).text()).toContain('Share this folder first')
        expect(view.get(refusal).text()).toContain('D:\\Private')
        expect(view.get<HTMLInputElement>(input).element.value).toBe('')
        expect(view.emitted('update:modelValue')).toBeUndefined()
      }
      showFolderDialog.mockResolvedValueOnce({ canceled: false, path })
      await view.get(native ? browse : refusal + ' button').trigger('click')
      await flushPromises()
      expect(view.find(refusal).exists()).toBe(false)
      expect(view.get<HTMLInputElement>(input).element.value).toBe(path)
      expect(showFolderDialog).toHaveBeenCalledTimes(native ? 1 : 2)
    } finally {
      view.unmount()
    }
  })
})
