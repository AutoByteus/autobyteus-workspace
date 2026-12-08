import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, getActivePinia, setActivePinia } from 'pinia'
import { defineComponent, h, nextTick, onBeforeUnmount, onMounted } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { taskBearingView } from '~/services/agentOrgExecution/__tests__/taskBearingOrgFixture'

const io = vi.hoisted(() => ({ query: vi.fn(), mutate: vi.fn(), route: null as any }))
vi.mock('vue-router', async importOriginal => {
  const actual = await importOriginal<typeof import('vue-router')>()
  const { reactive } = await import('vue')
  io.route = reactive({ path: '/workspace', query: {} })
  const navigate = async (location: any) => { Object.assign(io.route, location) }
  return { ...actual, useRoute: () => io.route, useRouter: () => ({ push: navigate, replace: navigate }) }
})
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => io }))
// An agent's own stream (autobyteus-688 C-6) is not this spec's subject: its first snapshot comes at once (DEC-016).
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ MemberOpenSupersededError: class extends Error {},
  showMemberStream: (_subject: unknown, _context: unknown, options?: { commit?: () => void }) => { options?.commit?.(); return Promise.resolve() },
  releaseMemberStream: () => undefined }))
vi.mock('~/services/agentOrgExecution/agentOrgReferenceProjection', () => ({
  loadAgentOrgImmediateReferenceProjection: vi.fn().mockResolvedValue({ agents: {}, teams: {} }),
}))

import RightSideTabs from '../RightSideTabs.vue'
import FileExplorerLayout from '~/components/fileExplorer/FileExplorerLayout.vue'
import FileExplorer from '~/components/fileExplorer/FileExplorer.vue'
import FileExplorerTabs from '~/components/fileExplorer/FileExplorerTabs.vue'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useActiveContextStore } from '~/stores/activeContextStore'
import { useEventMonitorFilePreview } from '~/composables/useEventMonitorFilePreview'
import { useWorkspaceStore } from '~/stores/workspace'
import { useFileExplorerStore } from '~/stores/fileExplorer'
import { useAgentRunConfigStore } from '~/stores/agentRunConfigStore'
import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import { useWorkspaceHistorySubjectActions } from '~/composables/useWorkspaceHistorySubjectActions'
import { useRightSideTabs } from '~/composables/useRightSideTabs'
import { TreeNode } from '~/utils/fileExplorer/TreeNode'

// Only the external editor renderer is replaced; both Files consumers, target fallback,
// global workspace getter, launch draft, History selection and config publication are real.
const EditorRenderer = defineComponent({
  name: 'FileViewer', props: ['file', 'readOnly'], emits: ['save', 'update:modelValue'],
  setup(props, { emit }) {
    const key = (event: KeyboardEvent) => {
      if (!props.readOnly && (event.ctrlKey || event.metaKey) && event.key === 's') { event.preventDefault(); emit('save') }
    }
    onMounted(() => window.addEventListener('keydown', key))
    onBeforeUnmount(() => window.removeEventListener('keydown', key))
    return () => h('div', { 'data-test': 'editor-content' }, props.file.content)
  },
})
const mounted: ReturnType<typeof mount>[] = []
afterEach(() => { mounted.splice(0).forEach(wrapper => wrapper.unmount()); vi.restoreAllMocks() })
beforeEach(() => {
  setActivePinia(createPinia()); io.query.mockReset(); io.mutate.mockReset(); io.route.query = {}
  // Backend readiness is external I/O, not the subject of this component test.
  vi.spyOn(useWindowNodeContextStore(), 'waitForBoundBackendReady').mockResolvedValue(true)
})
const flush = async () => { await flushPromises(); await nextTick() }
const metadata = (id: string) => ({ workspaceId: id, workspaceRootPath: `/workspace/${id}`, displayName: id, kind: 'filesystem' as const })
const pressSave = async () => {
  for (const modifier of ['ctrlKey', 'metaKey']) window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', [modifier]: true }))
  await flush()
}
const register = (id: string) => {
  const workspace = useWorkspaceStore(), files = useFileExplorerStore()
  workspace.workspaces[id] = { workspaceId: id, name: id, absolutePath: `/workspace/${id}`, workspaceConfig: {} }
  workspace.cacheWorkspaceMetadata(metadata(id))
  const state = files._getOrCreateWorkspaceState(id)
  state.tree.children = [new TreeNode(`${id}.txt`, `${id}.txt`, true, [], `${id}-file`)]
}
const mountPanel = (errors: unknown[]) => {
  const wrapper = mount(RightSideTabs, { global: { plugins: [getActivePinia()!], config: { errorHandler: error => { errors.push(error) } }, stubs: {
    FileViewer: EditorRenderer, ProgressPanel: true, TerminalPanel: { props: ['workspaceMetadata'], template: '<div />' },
    BrowserPanel: true, ComputersPanel: true, ArtifactsTab: true, CollaborationOverviewPanel: true,
  } } })
  mounted.push(wrapper); return wrapper
}

for (const previouslyMounted of [false, true]) {
  it(`retains A while canonical B metadata fails; prior consumers mounted: ${previouslyMounted}`, async () => {
    const workspace = useWorkspaceStore(), files = useFileExplorerStore(), history = useRunHistoryStore()
    register('A'); register('C')
    const released = vi.fn()
    const acquire = vi.spyOn(workspace, 'acquireFileExplorerLiveSession').mockImplementation(id => {
      // Stand in for external tree-stream I/O only, never workspace registration.
      files._getOrCreateWorkspaceState(id).tree.children = [new TreeNode(`${id}.txt`, `${id}.txt`, true, [], `${id}-file`)]
      return released
    })
    const readFile = vi.spyOn(files, 'fetchFileContent')
    const search = vi.spyOn(files, 'searchFiles').mockResolvedValue(undefined)
    const write = vi.spyOn(files, 'saveFileContentFromEditor')
    const removeWindow = vi.spyOn(window, 'removeEventListener'), removeDocument = vi.spyOn(document, 'removeEventListener')
    const view = JSON.parse(JSON.stringify(taskBearingView()))
    view.is_active = false
    view.agent_statuses = []
    const team = view.execution_tree.rootOrg.members.find((member: any) => 'teamRunId' in member)
    team.defaultLaunchConfiguration.workspaceRootPath = '/workspace/C'
    team.members.forEach((agent: any) => { agent.launchConfiguration.workspaceRootPath = '/workspace/C' })
    let canonical = view.execution_tree
    let metadataAvailable = false
    const resolve = vi.spyOn(workspace, 'resolveWorkspaceMetadataByRootPath') // Actual metadata/cache owner.
    const registration = vi.spyOn(workspace, 'ensureWorkspaceMetadata')
    let completeRegistration!: (value: unknown) => void
    const pendingRegistration = new Promise(resolve => { completeRegistration = resolve })
    const errors: unknown[] = []
    io.query.mockImplementation(async ({ query, variables }: any) => {
      const name = query.definitions.find((entry: any) => entry.kind === 'OperationDefinition')?.name?.value
      if (name === 'GetWorkspaceMetadata') {
        if (variables.rootPath === '/workspace/B' && !metadataAvailable) throw new Error('B metadata unavailable')
        return { data: { workspaceMetadata: metadata(variables.rootPath.split('/').at(-1)) } }
      }
      if (name === 'AgentOrgRunConfig') return { data: { getAgentOrgRunConfig: { orgRunId: 'org-run', executionTree: canonical,
        isActive: false, editability: { editable: true, reason: null } } } }
      if (variables.agentRunId) return { data: { getAgentOrgMemberFileChanges: [] } }
      if (name === 'GetFileContent') return { data: { fileContent: `editable-${variables.workspaceId}` } }
      return { data: { getAgentOrgRunInspection: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view } } }
    })
    io.mutate.mockImplementation(async ({ variables }: any) => {
      if (variables.input?.rootPath) return pendingRegistration
      if (!variables.input?.orgRunId) return { data: { writeFileContent: JSON.stringify({ changes: [] }) } }
      canonical = JSON.parse(JSON.stringify(canonical))
      const changed = canonical.rootOrg.members.find((member: any) => 'teamRunId' in member)
      changed.defaultLaunchConfiguration.workspaceRootPath = '/workspace/B'
      changed.members.forEach((agent: any) => { agent.launchConfiguration.workspaceRootPath = '/workspace/B' })
      return { data: { updateStoppedAgentOrgRunConfig: { success: true, outcome: 'UPDATED', message: 'Saved',
        isActive: false, editability: { editable: true, reason: null }, fieldErrors: [], canonical } } }
    })
    // An unrelated agent launch draft (the mobile run setup owns this store).
    const draftStore = useAgentRunConfigStore()
    draftStore.setTemplate({ id: 'draft-def', name: 'Draft A' } as any)
    draftStore.setWorkspaceLoaded('A', '/workspace/A', metadata('A'))
    const retainedDraft = draftStore.config
    await files.openFile('A.txt', 'A')
    // The normal History action retains the unrelated launch draft.
    history.agentOrgHistory = [{ rootRunId: 'org-run', executionTree: view.execution_tree }] as any
    await useWorkspaceHistorySubjectActions().execute({ rootSubjectKind: 'agent_org', rootRunId: 'org-run',
      action: 'select', memberAddress: '/team/lead' })
    // The selected member's stored conversation loads when it is selected (autobyteus-358).
    await flush()
    const orgStore = useAgentOrgContextsStore(), org = orgStore.contextFor('org-run')!
    const member = org.getAgentContext('agent-lead-configured')!
    member.requirement = 'retained composer'; member.contextFilePaths = [{ id: 'attachment', path: '/old/reference' }] as any
    const state = member.state, conversation = member.conversation, attachments = member.contextFilePaths
    expect(workspace.activeWorkspace?.workspaceId).toBe('A') // real fallback remains intentionally A
    await files.openFile('C.txt', 'C')
    useRightSideTabs().setActiveTab(previouslyMounted ? 'files' : 'progress')
    const wrapper = mountPanel(errors); await flush()
    if (previouslyMounted) { useRightSideTabs().setActiveTab('files'); await flush() }
    if (previouslyMounted) {
      expect(wrapper.getComponent(FileExplorer).props('workspaceId')).toBe('C')
      expect(wrapper.text()).toContain('editable-C')
      expect(acquire).toHaveBeenCalledWith('C', expect.any(String))
      wrapper.getComponent(EditorRenderer).vm.$emit('update:modelValue', 'dirty-C-not-saved')
      await flush()
      // The unsaved edit is the open file's session-only editor draft (fileExplorerState `editorDraft`).
      expect(files._getWorkspaceState('C')?.openFiles.find((file) => file.path === 'C.txt')?.editorDraft?.content).toBe('dirty-C-not-saved')
      expect(write).not.toHaveBeenCalled()
      await wrapper.getComponent(FileExplorer).find('input').setValue('pending search')
    } else expect(wrapper.findComponent(FileExplorer).exists()).toBe(false)
    const saved = await orgStore.saveRunConfig('org-run', { selectionPatches: [],
      teamWorkspacePatches: [{ teamAddress: '/team', workspaceRootPath: '/workspace/B' }] })
    await flush()
    expect(saved.success).toBe(true)
    expect(org.index.requireAgent(member.state.runId).source.launchConfiguration.workspaceRootPath).toBe('/workspace/B')
    expect(member.config.workspaceId).toBeNull(); expect(member.config.workspaceMetadata).toBeNull()
    expect(member.state).toBe(state); expect(member.conversation).toBe(conversation)
    expect(member.contextFilePaths).toBe(attachments); expect(member.requirement).toBe('retained composer')
    expect(draftStore.config).toBe(retainedDraft); expect(draftStore.config?.workspaceId).toBe('A')
    if (previouslyMounted) {
      expect(released).toHaveBeenCalled()
      expect(removeWindow.mock.calls.some(call => String(call[0]) === 'keydown')).toBe(true)
      expect(removeDocument.mock.calls.some(call => call[0] === 'dragover')).toBe(true)
    }
    acquire.mockClear(); readFile.mockClear(); search.mockClear(); write.mockClear()
    for (const tab of ['files', 'progress', 'files'] as const) {
      useRightSideTabs().setActiveTab(tab); await flush(); await pressSave()
      expect(wrapper.findComponent(FileExplorer).exists()).toBe(false)
      expect(wrapper.findComponent(FileExplorerTabs).exists()).toBe(false)
    }
    await new Promise(resolve => setTimeout(resolve, 550))
    expect(wrapper.get('[data-test="workspace-unavailable"]').text()).toContain('Workspace details are unavailable')
    expect(wrapper.text()).not.toContain('editable-A')
    expect(acquire).not.toHaveBeenCalled(); expect(readFile).not.toHaveBeenCalled()
    expect(search).not.toHaveBeenCalled(); expect(write).not.toHaveBeenCalled()
    // First canonical read retries B with metadata only, never pre-register B.
    const configSaveCount = () => io.mutate.mock.calls.filter(([call]) => call.variables.input?.orgRunId).length
    const saves = configSaveCount()
    metadataAvailable = true
    expect(workspace.workspaces.B).toBeUndefined()
    await orgStore.readRunConfig('org-run'); await flush()
    expect(configSaveCount()).toBe(saves)
    expect(member.config.workspaceId).toBe('B'); expect(resolve).toHaveBeenCalledWith('/workspace/B')
    expect(wrapper.getComponent(FileExplorer).props('workspaceId')).toBe('B')
    expect(wrapper.getComponent(FileExplorerTabs).props('workspaceId')).toBe('B')
    expect(wrapper.text()).toContain('Loading workspace')
    expect(workspace.workspaces.B).toBeUndefined()
    expect(registration.mock.calls.filter(([target]) => target.workspaceId === 'B')).toHaveLength(1)
    expect(io.mutate.mock.calls.filter(([call]) => call.variables.input?.rootPath === '/workspace/B')).toHaveLength(1)
    completeRegistration({ data: { createWorkspace: { workspaceId: 'B', name: 'B', absolutePath: '/workspace/B',
      workspaceRootPath: '/workspace/B', config: { rootPath: '/workspace/B' }, kind: 'filesystem' } } })
    await flush()
    expect(errors).toEqual([])
    expect(wrapper.text()).not.toContain('Loading workspace')
    expect(wrapper.text()).toContain('B.txt')
    expect(acquire.mock.calls.map(([id]) => id)).toEqual(['B'])
    expect(configSaveCount()).toBe(saves)
    expect(write).not.toHaveBeenCalled()
    expect(wrapper.text()).not.toContain('editable-C')
    expect(member.state).toBe(state); expect(member.conversation).toBe(conversation)
    expect(member.contextFilePaths).toBe(attachments); expect(member.requirement).toBe('retained composer')
    await files.openFile('B.txt', 'B'); await flush(); await pressSave()
    expect(write).toHaveBeenCalledWith('B', 'B.txt', 'editable-B')
    expect(files.getSaveContentError('B.txt', 'B')).toBeNull()
    expect(draftStore.config).toBe(retainedDraft); expect(workspace.activeWorkspace?.workspaceId).toBe('A')
    expect(member.conversation).toBe(conversation)
    wrapper.unmount()
    // Omitted/unscoped layout still intentionally uses retained launch draft A.
    const control = mount(FileExplorerLayout, { global: { stubs: { FileViewer: EditorRenderer } } }); mounted.push(control)
    await flush(); expect(control.text()).toContain('editable-A')
    await pressSave(); expect(write).toHaveBeenCalledWith('A', 'A.txt', 'editable-A')
  })
}


for (const knownId of [false, true]) {
  it(`binds native preview visibly to selected B with null metadata; known ID: ${knownId}`, async () => {
    const pinia = getActivePinia()!;
    const workspace = useWorkspaceStore(), files = useFileExplorerStore();
    register('A');
    const draftStore = useAgentRunConfigStore();
    draftStore.setTemplate({ id: 'draft-def', name: 'Draft A' } as any);
    draftStore.setWorkspaceLoaded('A', '/workspace/A', metadata('A'));
    const view = JSON.parse(JSON.stringify(taskBearingView()));
    view.is_active = false; view.agent_statuses = [];
    view.execution_tree.rootOrg.members[2].members.forEach((agent: any) => {
      agent.launchConfiguration.workspaceRootPath = '/workspace/B';
    });
    io.query.mockImplementation(async ({ variables, query }: any) => {
      const name = query.definitions.find((entry: any) => entry.kind === 'OperationDefinition')?.name?.value;
      if (name === 'GetWorkspaceMetadata') throw new Error('initial metadata unavailable');
      if (variables.agentRunId) return { data: { getAgentOrgMemberFileChanges: [] } };
      return { data: { getAgentOrgRunInspection: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view } } };
    });
    useRunHistoryStore().agentOrgHistory = [{ rootRunId: 'org-run', executionTree: view.execution_tree }] as any;
    await useWorkspaceHistorySubjectActions().execute({ rootSubjectKind: 'agent_org', rootRunId: 'org-run', action: 'select', memberAddress: '/team/lead' });
    const active = useActiveContextStore(), target = active.activeWorkspaceTarget!;
    expect(target.workspaceRootPath).toBe('/workspace/B');
    expect(target.context.config.workspaceMetadata).toBeNull();
    target.context.config.workspaceId = knownId ? 'B' : null;
    const resolve = vi.spyOn(workspace, 'resolveWorkspaceMetadataByRootPath').mockResolvedValue(metadata('B'));
    const acquire = vi.spyOn(workspace, 'acquireFileExplorerLiveSession').mockReturnValue(() => undefined);
    vi.spyOn(workspace, 'ensureWorkspaceMetadata').mockReturnValue(new Promise(() => {}));
    const bridge = vi.fn(async (path: string) => ({ success: true, content: `owned native content: ${path}` }));
    const previousBridge = window.electronAPI;
    window.electronAPI = { ...previousBridge, readLocalTextFile: bridge };
    try {
      await files.openFilePreview('/workspace/B/user.md', 'B');
      bridge.mockClear();
      const errors: unknown[] = [];
      const write = vi.spyOn(files, 'saveFileContentFromEditor');
      const wrapper = mountPanel(errors); await flush();
      setActivePinia(pinia);
      const context = target.context, conversation = context.conversation;
      expect(useFileExplorerStore() === files).toBe(true);
      expect(useActiveContextStore() === active).toBe(true);
      const launch = useEventMonitorFilePreview({ revealTool: async tab => { useRightSideTabs().selectTabExplicitly(tab); await nextTick(); return true; }, mobileNavigation: null, isOriginCurrent: () => true, originRunId: () => 'agent-task-lead' });
      const action = { kind: 'absolute' as const, id: 'native', rawCandidate: '/workspace/B/brief.md', normalizedCandidate: '/workspace/B/brief.md', sourceKind: 'prose' as const, displayLabel: 'brief.md', previewType: 'Text' as const };
      expect((await launch.openPath(action)).status).toBe('opened'); await flush();
      expect(wrapper.getComponent(FileExplorerTabs).props('workspaceId')).toBe('B');
      expect(wrapper.text()).toContain('owned native content: /workspace/B/brief.md');
      expect(wrapper.text()).not.toContain('editable-A');
      expect(files.getOpenFiles('B')).toHaveLength(2);
      expect(files.getActiveFileData('B')?.accessIntent).toEqual({ source: 'event-monitor', readOnly: true });
      expect((await launch.openPath(action)).status).toBe('opened'); await flush();
      // The same link again reads the file again (autobyteus-450 REQ-003), in the same tab.
      expect(bridge).toHaveBeenCalledTimes(2); expect(files.getOpenFiles('B')).toHaveLength(2);
      expect(active.activeAgentContext).toBe(context); expect(context.conversation).toBe(conversation);
      expect(draftStore.config?.workspaceId).toBe('A');
      if (knownId) expect(resolve).not.toHaveBeenCalled();
      else expect(resolve).toHaveBeenCalledWith('/workspace/B');
      expect(acquire).not.toHaveBeenCalled();
      await pressSave(); expect(write).not.toHaveBeenCalled();
      expect(errors).toEqual([]);
    } finally { window.electronAPI = previousBridge; }
  });
}
