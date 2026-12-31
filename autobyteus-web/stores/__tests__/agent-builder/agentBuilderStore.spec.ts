import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

type Definition = { id: string; name: string; description?: string; category?: string; defaultLaunchConfig?: unknown; coordinatorMemberName?: string; nodes?: unknown[] }

const mocks = vi.hoisted(() => ({
  lists: null as unknown as { agents: Definition[]; teams: Definition[]; loading: boolean; error: unknown },
  onRead: (() => {}) as () => void,
  modelsByRuntime: {} as Record<string, string[]>,
}))

vi.mock('~/stores/agentDefinitionStore', async () => {
  const { reactive } = await import('vue')
  mocks.lists = reactive({ agents: [] as Definition[], teams: [] as Definition[], loading: false, error: null as unknown })
  return {
    useAgentDefinitionStore: () => ({
      get agentDefinitions() { return mocks.lists.agents },
      get sharedAgentDefinitions() { return mocks.lists.agents },
      get loading() { return mocks.lists.loading },
      get error() { return mocks.lists.error },
      fetchAllAgentDefinitions: async () => { mocks.onRead() },
      getAgentDefinitionById: (id: string) => mocks.lists.agents.find((entry) => entry.id === id),
    }),
  }
})
vi.mock('~/stores/agentTeamDefinitionStore', () => ({
  useAgentTeamDefinitionStore: () => ({
    get agentTeamDefinitions() { return mocks.lists.teams },
    get sharedAgentTeamDefinitions() { return mocks.lists.teams },
    get loading() { return mocks.lists.loading },
    get error() { return mocks.lists.error },
    fetchAllAgentTeamDefinitions: async () => undefined,
  }),
}))
vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => ({ tempWorkspaceId: 'temp_ws_default', findWorkspaceInfoByRootPath: () => null }),
}))
vi.mock('~/stores/runtimeAvailabilityStore', () => ({
  useRuntimeAvailabilityStore: () => ({ fetchRuntimeAvailabilities: vi.fn(async () => []), isRuntimeEnabled: () => true }),
}))
vi.mock('~/stores/llmProviderConfig', () => ({
  useLLMProviderConfigStore: () => ({
    fetchProvidersWithModels: vi.fn(async () => undefined),
    models: (runtimeKind: string) => mocks.modelsByRuntime[runtimeKind] ?? [],
    modelConfigSchemaByIdentifier: () => null,
  }),
}))

import { agentBuilderLastModel, useAgentBuilderStore } from '../../agentBuilderStore'
import { writeChatLastModel } from '~/utils/chat/chatLastModelPreference'

const daily: Definition = { id: 'autobyteus-daily-assistant', name: 'Daily Assistant' }
const writer: Definition = { id: 'writer', name: 'Documentation Writer', description: 'Writes the docs' }
const ourBuilder: Definition = {
  id: 'agent-package-creator-team', name: 'Agent Package Creator', category: 'agent-builder', coordinatorMemberName: 'lead', nodes: [],
}
const otherBuilder: Definition = { id: 'another-builder', name: 'Aaron the Builder', category: 'agent-builder' }
const writers: Definition = { id: 'writers', name: 'Writers', coordinatorMemberName: 'lead', nodes: [] }

const set = (agents: Definition[], teams: Definition[]) => {
  mocks.lists.agents = agents
  mocks.lists.teams = teams
}

const openStore = async () => {
  const store = useAgentBuilderStore()
  await store.readDefinitions()
  await flushPromises()
  return store
}

describe('agentBuilderStore (autobyteus-927)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    window.localStorage.clear()
    mocks.lists.loading = false
    mocks.lists.error = null
    mocks.onRead = () => {}
    mocks.modelsByRuntime = { autobyteus: ['model-default'], codex_app_server: ['model-codex', 'model-builder', 'model-chat'] }
    set([daily, writer, otherBuilder], [ourBuilder, writers])
  })

  describe('which definitions are builders', () => {
    it('takes the agents and teams of the category agent-builder, ours first and then by name', async () => {
      const store = await openStore()

      expect(store.builders.map((entry) => entry.id)).toEqual(['agent-package-creator-team', 'another-builder'])
      expect(store.builder?.id).toBe('agent-package-creator-team')
      expect(store.presence).toBe('ready')
    })

    it('keeps his choice of builder, and addresses the draft to it', async () => {
      const store = await openStore()
      store.chooseBuilder(store.builders[1]!)
      await nextTick()

      expect(store.builder?.id).toBe('another-builder')
      expect(store.draft?.target).toEqual({ kind: 'agent', agentDefinitionId: 'another-builder' })
      expect(window.localStorage.getItem('autobyteus.agentBuilder.builder')).toBe('agent:another-builder')

      setActivePinia(createPinia())
      expect((await openStore()).builder?.id).toBe('another-builder')
    })

    it('says there is none only once the lists were read, and not while they cannot be', async () => {
      set([daily, writer], [writers])
      mocks.lists.error = new Error('no node')
      const store = useAgentBuilderStore()
      expect(store.presence).toBe('unknown')

      await store.readDefinitions()
      expect(store.presence).toBe('unknown')

      mocks.lists.error = null
      await store.readDefinitions()
      expect(store.presence).toBe('missing')
      expect(store.draft).toBeNull()
    })

    it('has the field as soon as a builder arrives on the node', async () => {
      set([daily, writer], [writers])
      const store = await openStore()
      expect(store.presence).toBe('missing')

      set([daily, writer], [ourBuilder, writers])
      await flushPromises()

      expect(store.presence).toBe('ready')
      expect(store.draft?.target).toEqual({ kind: 'team', teamDefinitionId: 'agent-package-creator-team' })
    })
  })

  it('offers every agent and team by name, without the app\'s own Daily Assistant', async () => {
    const store = await openStore()

    expect(store.subjects.map((entry) => entry.name)).toEqual(['Aaron the Builder', 'Agent Package Creator', 'Documentation Writer', 'Writers'])
  })

  describe('the first model of the field', () => {
    const builderDefault = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'model-builder', llmConfig: null }

    it('is the one last used in the Agent Builder', async () => {
      set([daily, writer], [{ ...ourBuilder, defaultLaunchConfig: builderDefault }])
      writeChatLastModel({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'model-chat' })
      agentBuilderLastModel.write({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'model-codex' })

      const store = await openStore()

      expect(store.draft?.context.config).toMatchObject({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'model-codex' })
    })

    it('else the builder\'s own default, else the one of New chat, else the runtime\'s first', async () => {
      writeChatLastModel({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'model-chat' })
      set([daily, writer], [{ ...ourBuilder, defaultLaunchConfig: builderDefault }])
      expect((await openStore()).draft?.context.config.llmModelIdentifier).toBe('model-builder')

      setActivePinia(createPinia())
      set([daily, writer], [ourBuilder])
      expect((await openStore()).draft?.context.config.llmModelIdentifier).toBe('model-chat')

      setActivePinia(createPinia())
      window.localStorage.clear()
      expect((await openStore()).draft?.context.config).toMatchObject({ runtimeKind: 'autobyteus', llmModelIdentifier: 'model-default' })
    })
  })

  it('starts the field in the temporary folder with Auto-approve', async () => {
    const store = await openStore()

    expect(store.draft?.workspace).toEqual({ kind: 'existing', workspaceId: 'temp_ws_default' })
    expect(store.draft?.autoExecuteTools).toBe(true)
  })

  describe('a sentence written into the field', () => {
    it('goes below his own words, and another one takes its place while he did not change it', async () => {
      const store = await openStore()
      store.draft!.context.requirement = 'For my videos.'

      store.writeIdea('video', 'Make an agent for video.')
      expect(store.draft!.context.requirement).toBe('For my videos.\nMake an agent for video.')
      expect(store.ideaInField).toBe('video')

      store.writeIdea('email', 'Make an agent for mail.')
      expect(store.draft!.context.requirement).toBe('For my videos.\nMake an agent for mail.')
      expect(store.ideaInField).toBe('email')
    })

    it('is his once he changes it: the next one goes below it', async () => {
      const store = await openStore()
      store.writeIdea('video', 'Make an agent for video.')
      store.draft!.context.requirement += ' Short ones.'

      expect(store.ideaInField).toBeNull()
      store.writeIdea('email', 'Make an agent for mail.')
      expect(store.draft!.context.requirement).toBe('Make an agent for video. Short ones.\nMake an agent for mail.')
    })

    it('goes when another agent is put into the field, while his own words stay', async () => {
      const store = await openStore()
      store.draft!.context.requirement = 'Please.'
      store.put(store.subjects.find((entry) => entry.id === 'writer')!)
      store.writeIdea('shorter', 'Shorter answers.')

      store.put(store.subjects.find((entry) => entry.id === 'writers')!)
      expect(store.draft!.context.requirement).toBe('Please.')
      expect(store.ideaInField).toBeNull()

      store.writeIdea('teamwork', 'Better teamwork.')
      store.put(null)
      expect(store.draft!.context.requirement).toBe('Please.')
    })

    it('stays when the same agent is put there again', async () => {
      const store = await openStore()
      const subject = store.subjects.find((entry) => entry.id === 'writer')!
      store.put(subject)
      store.writeIdea('shorter', 'Shorter answers.')
      store.put({ ...subject })

      expect(store.draft!.context.requirement).toBe('Shorter answers.')
    })

    it('asks the page for the cursor', async () => {
      const store = await openStore()
      const before = store.focusRequests

      store.writeIdea('video', 'Make an agent for video.')

      expect(store.focusRequests).toBe(before + 1)
    })
  })

  it('gives an empty field after a send, where he works as before', async () => {
    const store = await openStore()
    const sent = store.draft!
    store.actions.setWorkspace({ kind: 'folder', rootPath: '/work/videos' })
    store.actions.setAutoExecuteTools(false)
    sent.teamAgentOverrides = { '/lead': { llmModelIdentifier: 'model-codex' } }
    sent.context.requirement = 'Make it.'
    store.put(store.subjects.find((entry) => entry.id === 'writer')!)

    store.finishSent(sent)

    expect(store.draft!.id).not.toBe(sent.id)
    expect(store.draft!.context.requirement).toBe('')
    expect(store.subject).toBeNull()
    expect(store.draft!.workspace).toEqual({ kind: 'folder', rootPath: '/work/videos' })
    expect(store.draft!.autoExecuteTools).toBe(false)
    expect(store.draft!.teamAgentOverrides).toEqual({ '/lead': { llmModelIdentifier: 'model-codex' } })
  })

  it('leaves the field alone when the draft that was sent is no longer the open one', async () => {
    const store = await openStore()
    const open = store.draft!

    store.finishSent({ ...open, id: 'another' })

    expect(store.draft!.id).toBe(open.id)
  })
})
