import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

const mocks = vi.hoisted(() => ({
  phone: false,
  builders: null as unknown as { presence: 'unknown' | 'missing' | 'ready'; readDefinitions: ReturnType<typeof vi.fn> },
}))
vi.mock('~/utils/remoteAccess/mobileRuntime', async (original) => ({
  ...await original<typeof import('~/utils/remoteAccess/mobileRuntime')>(),
  isMobileRemoteAccessRuntime: () => mocks.phone,
}))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: vi.fn(async () => ({ data: {} })), mutate: vi.fn() }) }))
vi.mock('~/composables/mobile/useMobileNavigation', () => ({ useMobileNavigation: () => null }))
vi.mock('~/stores/agentBuilderStore', async () => {
  const { reactive } = await import('vue')
  mocks.builders = reactive({ presence: 'unknown' as const, readDefinitions: vi.fn(async () => undefined) })
  return { useAgentBuilderStore: () => mocks.builders, BUILDER_PACKAGE_URL: 'https://example.invalid/package' }
})

import AgentEventMonitor from '~/components/workspace/agent/AgentEventMonitor.vue'
import { useAgentBuilderRunsStore } from '~/stores/agentBuilderRunsStore'
import type { AgentRunReadSubject } from '~/types/agent/agentRunReadSubject'

const conversation = (id: string) => ({ id, messages: [], createdAt: '', updatedAt: '', agentDefinitionId: 'builder' })
const openConversation = (runId: string, browseSubject: AgentRunReadSubject = { kind: 'run', runId }) => mount(AgentEventMonitor, {
  props: { conversation: conversation(runId), runId, browseSubject },
  global: {
    stubs: {
      AgentConversationFeed: true, CollaboratorAddFailureNotice: true, MessageNotDeliveredNotice: true,
      AgentUserInputForm: { template: '<div data-test="field" />' },
      BuilderPackage: { template: '<div data-test="builder-package" />' },
    },
  },
})
const shows = (wrapper: ReturnType<typeof openConversation>) => ({
  field: wrapper.find('[data-test="field"]').exists(),
  missing: wrapper.find('[data-test="builder-package"]').exists(),
})

describe('a conversation of the Agent Builder (autobyteus-927)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mocks.phone = false
    mocks.builders.presence = 'unknown'
    mocks.builders.readDefinitions.mockClear()
    useAgentBuilderRunsStore().noteStarted('built')
    useAgentBuilderRunsStore().noteStarted('built-team')
  })

  it('says where he would write what is missing, once it is known that no builder is there', async () => {
    const wrapper = openConversation('built')
    expect(mocks.builders.readDefinitions).toHaveBeenCalled()
    expect(shows(wrapper)).toEqual({ field: true, missing: false })

    mocks.builders.presence = 'missing'
    await nextTick()
    expect(shows(wrapper)).toEqual({ field: false, missing: true })

    mocks.builders.presence = 'ready'
    await nextTick()
    expect(shows(wrapper)).toEqual({ field: true, missing: false })
  })

  it('says so for every member of a Team that is one', async () => {
    mocks.builders.presence = 'missing'

    const wrapper = openConversation('member-run', {
      kind: 'teamMember', teamRunId: 'built-team', memberAddress: '/lead', agentRunId: 'member-run',
    })

    expect(shows(wrapper)).toEqual({ field: false, missing: true })
  })

  it('leaves every other conversation alone and reads nothing for it', () => {
    mocks.builders.presence = 'missing'

    const wrapper = openConversation('plain')

    expect(shows(wrapper)).toEqual({ field: true, missing: false })
    expect(mocks.builders.readDefinitions).not.toHaveBeenCalled()
  })

  it('is an ordinary conversation on the phone, which has no Agent Builder', () => {
    mocks.phone = true
    mocks.builders.presence = 'missing'

    expect(shows(openConversation('built'))).toEqual({ field: true, missing: false })
  })
})
