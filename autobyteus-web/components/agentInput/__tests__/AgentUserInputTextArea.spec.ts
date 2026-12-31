import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { withActiveComposerTarget } from '~/test-support/activeComposerTargetHarness'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import AgentUserInputTextArea from '../AgentUserInputTextArea.vue'
import { AgentStatus } from '~/types/agent/AgentStatus'

type MockAgentContext = {
  contextId: string
  requirement: string
  contextFilePaths: Array<{ path: string; type: 'Text' | 'Image' | 'Audio' | 'Video' }>
  requestedSkillNames: string[]
  submissionPending: boolean
  state: { runId: string; currentStatus: AgentStatus }
}

// Status and pending flags read the store mock's knobs so tests keep driving them from one place.
const createContext = (contextId: string, requirement = ''): MockAgentContext => reactive({
  contextId,
  requirement,
  contextFilePaths: [],
  requestedSkillNames: [],
  get submissionPending() { return activeContextStoreMock.submissionPending },
  state: {
    runId: contextId,
    get currentStatus() { return activeContextStoreMock.currentStatus },
  },
}) as MockAgentContext

const activeContextStoreMock: any = reactive({
  activeAgentContext: null as MockAgentContext | null,
  get activeWorkspaceTarget() {
    const context = this.activeAgentContext
    return context ? { kind: 'standalone_agent', context, access: 'live', browse: { kind: 'run', runId: context.state.runId } } : null
  },
  submissionPending: false,
  currentStatus: AgentStatus.Idle,
  currentRequirement: '',
  updateRequirement: vi.fn(),
  updateRequirementForContext: vi.fn(),
  send: vi.fn(),
  interruptGeneration: vi.fn(),
})

const voiceInputStoreMock = reactive({
  isVoiceButtonShownFor() { return this.isAvailable }, isAvailable: false,
  isStarting: false,
  isRecording: false,
  isTranscribing: false,
  initialize: vi.fn().mockResolvedValue(undefined),
  cleanup: vi.fn().mockResolvedValue(undefined),
  cancelOperationForTarget: vi.fn().mockResolvedValue(undefined),
  cancelOperationForSource: vi.fn().mockResolvedValue(undefined),
  toggleRecording: vi.fn().mockResolvedValue(undefined),
})

const windowNodeContextStoreMock = reactive({
  isEmbeddedWindow: true,
})

const contextFileUploadStoreMock = reactive({
  isUploading: false,
})

const workspaceStoreMock = reactive({
  activeWorkspace: { absolutePath: '/tmp/workspace' },
})

vi.mock('pinia', async () => {
  const actual = await vi.importActual<typeof import('pinia')>('pinia')
  const { toRef } = await vi.importActual<typeof import('vue')>('vue')
  return {
    ...actual,
    storeToRefs: (store: any) => ({
      submissionPending: toRef(store, 'submissionPending'),
      currentStatus: toRef(store, 'currentStatus'),
      currentRequirement: toRef(store, 'currentRequirement'),
    }),
  }
})

vi.mock('~/stores/activeContextStore', () => ({
  useActiveContextStore: () => activeContextStoreMock,
}))

vi.mock('~/stores/voiceInputStore', () => ({
  useVoiceInputStore: () => voiceInputStoreMock,
}))

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => windowNodeContextStoreMock,
}))

vi.mock('~/stores/contextFileUploadStore', () => ({
  useContextFileUploadStore: () => contextFileUploadStoreMock,
}))

vi.mock('~/stores/workspace', () => ({
  useWorkspaceStore: () => workspaceStoreMock,
}))

vi.mock('@iconify/vue', () => ({
  Icon: {
    props: ['icon'],
    template: '<span :data-icon="icon" />',
  },
}))

describe('AgentUserInputTextArea', () => {
  const selectContext = (context: MockAgentContext | null) => {
    activeContextStoreMock.activeAgentContext = context
    activeContextStoreMock.currentRequirement = context?.requirement ?? ''
  }

  beforeEach(() => {
    vi.clearAllMocks()
    activeContextStoreMock.updateRequirement.mockImplementation((text: string) => {
      const context = activeContextStoreMock.activeAgentContext
      if (!context) {
        return
      }
      context.requirement = text
      activeContextStoreMock.currentRequirement = text
    })
    activeContextStoreMock.updateRequirementForContext.mockImplementation(
      (context: MockAgentContext | null, text: string) => {
        if (!context) {
          return
        }
        context.requirement = text
        if (activeContextStoreMock.activeAgentContext === context) {
          activeContextStoreMock.currentRequirement = text
        }
      },
    )
    selectContext(createContext('ctx-1'))
    activeContextStoreMock.submissionPending = false
    activeContextStoreMock.currentStatus = AgentStatus.Idle
    contextFileUploadStoreMock.isUploading = false
    voiceInputStoreMock.isAvailable = false
    voiceInputStoreMock.isStarting = false
    voiceInputStoreMock.isRecording = false
    voiceInputStoreMock.isTranscribing = false
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows explicit compaction retry guidance, allows a new send, and restores interrupt while recovering', async () => {
    const c=activeContextStoreMock.activeAgentContext;
    c.state.recoverableBlock={operationId:'op',failureEpoch:1,heldTurnId:'A',state:'awaiting_user',code:'failed',message:'failed'};
    c.requirement='Please retry';activeContextStoreMock.currentRequirement=c.requirement;
    activeContextStoreMock.currentStatus=AgentStatus.Error;
    const wrapper=mount(withActiveComposerTarget(AgentUserInputTextArea));await nextTick();
    expect(wrapper.get('[role="status"]').text().toLowerCase()).toContain('compaction');
    const send=wrapper.get('button[title="Send message"]');expect(send.attributes('disabled')).toBeUndefined();
    await send.trigger('click');expect(activeContextStoreMock.send).toHaveBeenCalledOnce();
    // The retry message is on its way, so the box is empty, as a real send leaves it (with a draft it would offer Send).
    c.requirement='';activeContextStoreMock.currentRequirement='';
    c.state.recoverableBlock.state='recovering';activeContextStoreMock.currentStatus=AgentStatus.Running;
    await nextTick();expect(wrapper.find('[role="status"]').exists()).toBe(false);
    expect(wrapper.find('button[title="Stop generation"]').exists()).toBe(true);
  });

  // autobyteus-506 REQ-004 / VIS-019: the text area's white background follows the composer box's lower corners.
  it('rounds its lower corners so the composer box border stays continuous', async () => {
    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()
    expect(wrapper.find('div.flex.flex-col.bg-white').classes()).toContain('rounded-b-[11px]')
  })

  it('hides the voice button when voice input is not installed', async () => {
    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    expect(wrapper.find('button[title="Start voice input"]').exists()).toBe(false)
  })

  it('shows the voice button when voice input is installed and ready', async () => {
    voiceInputStoreMock.isAvailable = true

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    expect(wrapper.find('button[title="Start voice input"]').exists()).toBe(true)
  })

  it('shows visible recording feedback while voice input is active', async () => {
    voiceInputStoreMock.isAvailable = true
    voiceInputStoreMock.isRecording = true

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    expect(wrapper.text()).toContain('Recording... Tap stop when you are done.')
    expect(wrapper.find('button[title="Stop recording"]').exists()).toBe(true)
  })

  it('keeps the focused selection the same distance from the end when a replaced form gives back words', async () => {
    const context = activeContextStoreMock.activeAgentContext
    context.requirement = activeContextStoreMock.currentRequirement = 'Some text'
    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea), { attachTo: document.body })
    await flushPromises()
    const field = wrapper.get('textarea').element
    field.focus()
    field.setSelectionRange(2, 4)
    context.requirement = activeContextStoreMock.currentRequirement = 'first\nSome text'
    await flushPromises()
    expect([field.selectionStart, field.selectionEnd]).toEqual([8, 10])
    wrapper.unmount()
  })

  it('shows immediate starting feedback, guards duplicate activation, and cancels only composer on unmount', async () => {
    voiceInputStoreMock.isAvailable = true
    voiceInputStoreMock.isStarting = true

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    const button = wrapper.find('button[title="Starting microphone..."]')
    expect(button.exists()).toBe(true)
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).toContain('Starting microphone...')

    wrapper.unmount()
    expect(voiceInputStoreMock.cancelOperationForTarget).toHaveBeenCalledWith(expect.any(String))
  })

  it('disables send while context files are still uploading', async () => {
    contextFileUploadStoreMock.isUploading = true
    selectContext(createContext('ctx-uploading', 'ready to send'))

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    expect(wrapper.find('button[title="Send message"]').attributes('disabled')).toBeDefined()
  })

  it('keeps send disabled for a context-file-only draft in the skill-tagging (standalone) box until text is typed', async () => {
    const context = createContext('ctx-file-only', '')
    context.contextFilePaths = [{ path: '/tmp/screenshot.png', type: 'Image' }]
    selectContext(context)

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea), {
      attrs: { skillTagging: { placeholder: 'Use / skills', skills: [], allInstalled: true } },
    })
    await nextTick()
    const send = () => wrapper.find('button[title="Send message"]')
    expect(send().attributes('disabled')).toBeDefined()
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter' })
    expect(activeContextStoreMock.send).not.toHaveBeenCalled()

    await wrapper.find('textarea').setValue('what is in this screenshot?')
    await nextTick()
    expect(send().attributes('disabled')).toBeUndefined()
  })

  it('uses canonical running status to show and trigger stop even without a sendable draft', async () => {
    activeContextStoreMock.currentStatus = AgentStatus.Running
    activeContextStoreMock.submissionPending = false
    selectContext(createContext('ctx-interrupt', ''))

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    const button = wrapper.find('button[title="Stop generation"]')
    expect(button.exists()).toBe(true)
    expect(button.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('[data-icon="heroicons:stop-solid"]').exists()).toBe(true)

    await button.trigger('click')

    expect(activeContextStoreMock.interruptGeneration).toHaveBeenCalledTimes(1)
    expect(activeContextStoreMock.send).not.toHaveBeenCalled()
  })

  it('autobyteus-448 DEC-004: an idle agent with background tasks running offers Send, never Stop (the run screen on desktop and phone)', async () => {
    activeContextStoreMock.currentStatus = AgentStatus.Idle
    activeContextStoreMock.submissionPending = false
    const context = createContext('ctx-background', 'is the build done?')
    ;(context.state as { backgroundTasksRunning?: number }).backgroundTasksRunning = 2
    selectContext(context)

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    expect(wrapper.find('button[title="Stop generation"]').exists()).toBe(false)
    const sendButton = wrapper.find('button[title="Send message"]')
    expect(sendButton.exists()).toBe(true)
    expect(sendButton.attributes('disabled')).toBeUndefined()
  })

  it('keeps send disabled while a submission is pending without presenting stop', async () => {
    activeContextStoreMock.submissionPending = true
    activeContextStoreMock.currentStatus = AgentStatus.Idle
    selectContext(createContext('ctx-sending', 'ready to send'))

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()

    const sendButton = wrapper.find('button[title="Send message"]')
    expect(sendButton.exists()).toBe(true)
    expect(sendButton.attributes('disabled')).toBeDefined()
    expect(wrapper.find('button[title="Stop generation"]').exists()).toBe(false)
    expect(wrapper.find('[data-icon="heroicons:paper-airplane-solid"]').exists()).toBe(true)
  })

  it('applies the same disabled primary-action policy to Enter', async () => {
    activeContextStoreMock.submissionPending = true
    selectContext(createContext('ctx-pending-enter', 'ready to send'))

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter' })

    expect(activeContextStoreMock.send).not.toHaveBeenCalled()
    expect(activeContextStoreMock.interruptGeneration).not.toHaveBeenCalled()
  })

  // autobyteus-925 REQ-011: while the agent works, a typed message is sent into the turn.
  it('while the agent works, a typed message shows Send, and Enter and the button send it without stopping', async () => {
    activeContextStoreMock.currentStatus = AgentStatus.Running
    selectContext(createContext('ctx-running-draft', 'one more thing'))

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()
    expect(wrapper.find('button[title="Stop generation"]').exists()).toBe(false)
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    await wrapper.find('button[title="Send message"]').trigger('click')
    await flushPromises()

    expect(activeContextStoreMock.send).toHaveBeenCalledTimes(2)
    expect(activeContextStoreMock.interruptGeneration).not.toHaveBeenCalled()
  })

  // DEC-012: the box is empty after a send, so a second Enter must not meet a Stop.
  it('while the agent works, an empty box shows Stop; Enter does nothing there and only the button stops', async () => {
    activeContextStoreMock.currentStatus = AgentStatus.Running
    selectContext(createContext('ctx-running-empty', ''))

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await nextTick()
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter' })
    expect(activeContextStoreMock.interruptGeneration).not.toHaveBeenCalled()
    expect(activeContextStoreMock.send).not.toHaveBeenCalled()

    await wrapper.find('button[title="Stop generation"]').trigger('click')
    expect(activeContextStoreMock.interruptGeneration).toHaveBeenCalledTimes(1)
  })

  it('leaves Shift+Enter to the textarea without invoking the primary action', async () => {
    selectContext(createContext('ctx-shift-enter', 'first line'))

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter', shiftKey: true })

    expect(activeContextStoreMock.send).not.toHaveBeenCalled()
    expect(activeContextStoreMock.interruptGeneration).not.toHaveBeenCalled()
  })

  it('clears the visible composer when the active send is locally acknowledged while send remains pending', async () => {
    const context = createContext('ctx-local-ack')
    selectContext(context)
    let resolveSend: (() => void) | undefined
    let requirementAtSend = ''
    activeContextStoreMock.send.mockImplementation(() => {
      requirementAtSend = activeContextStoreMock.activeAgentContext?.requirement ?? ''
      if (activeContextStoreMock.activeAgentContext) {
        activeContextStoreMock.activeAgentContext.requirement = ''
      }
      activeContextStoreMock.currentRequirement = ''
      activeContextStoreMock.submissionPending = true
      return new Promise<void>((resolve) => {
        resolveSend = resolve
      })
    })

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    const textarea = wrapper.find('textarea')

    await textarea.setValue('launch this offline agent')
    const sendButton = wrapper.find('button[title="Send message"]')
    await sendButton.trigger('click')
    await nextTick()

    expect(requirementAtSend).toBe('launch this offline agent')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('')
    expect(wrapper.find('button[title="Send message"]').attributes('disabled')).toBeDefined()

    resolveSend?.()
    activeContextStoreMock.submissionPending = false
    await nextTick()
  })

  it('runs the optional beforeSend seam before sending without changing the synced requirement', async () => {
    const context = createContext('ctx-before-send')
    selectContext(context)
    const events: string[] = []
    const beforeSend = vi.fn().mockImplementation(() => {
      events.push(`before:${activeContextStoreMock.activeAgentContext?.requirement ?? ''}`)
    })
    activeContextStoreMock.send.mockImplementation(() => {
      events.push(`send:${activeContextStoreMock.activeAgentContext?.requirement ?? ''}`)
      return Promise.resolve()
    })

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea), {
      props: { beforeSend },
    })
    await wrapper.find('textarea').setValue('message with pending mobile files')
    await wrapper.find('button[title="Send message"]').trigger('click')
    await flushPromises()

    expect(beforeSend).toHaveBeenCalledTimes(1)
    expect(activeContextStoreMock.send).toHaveBeenCalledTimes(1)
    expect(events).toEqual([
      'before:message with pending mobile files',
      'send:message with pending mobile files',
    ])
  })

  it('keeps activeContextStore.send untouched when the optional beforeSend seam blocks submission', async () => {
    const context = createContext('ctx-before-send-block')
    selectContext(context)
    const beforeSend = vi.fn().mockRejectedValue(new Error('mobile pending attachment focus is invalid'))
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea), {
      props: { beforeSend },
    })
    await wrapper.find('textarea').setValue('blocked until focus is valid')
    await wrapper.find('button[title="Send message"]').trigger('click')
    await flushPromises()

    expect(beforeSend).toHaveBeenCalledTimes(1)
    expect(activeContextStoreMock.send).not.toHaveBeenCalled()
    expect(context.requirement).toBe('blocked until focus is valid')
    consoleError.mockRestore()
  })

  it('commits typing and deliberate clearing to the exact context without waiting or sending', async () => {
    const context = createContext('ctx-edit')
    selectContext(context)
    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    await wrapper.find('textarea').setValue('new draft')
    expect(context.requirement).toBe('new draft')
    await wrapper.find('textarea').setValue('')
    expect(context.requirement).toBe('')
    // The piece writes the target context directly; it never goes through the active-context store.
    expect(activeContextStoreMock.updateRequirementForContext).not.toHaveBeenCalled()
    expect(activeContextStoreMock.send).not.toHaveBeenCalled()
  })

  it('keeps each immediate draft edit with the member that typed it when focus changes', async () => {
    const architectureContext = createContext('ctx-architecture')
    const apiE2eContext = createContext('ctx-api-e2e')
    selectContext(architectureContext)

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    const textarea = wrapper.find('textarea')

    await textarea.setValue('dsfdsf')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('dsfdsf')
    expect(architectureContext.requirement).toBe('dsfdsf')

    selectContext(apiE2eContext)
    await nextTick()

    expect((textarea.element as HTMLTextAreaElement).value).toBe('')

    expect(architectureContext.requirement).toBe('dsfdsf')
    expect(apiE2eContext.requirement).toBe('')
  })

  it('commits the previous member draft before a new member starts typing', async () => {
    const architectureContext = createContext('ctx-architecture')
    const apiE2eContext = createContext('ctx-api-e2e')
    selectContext(architectureContext)

    const wrapper = mount(withActiveComposerTarget(AgentUserInputTextArea))
    const textarea = wrapper.find('textarea')

    await textarea.setValue('draft for architecture')
    expect(architectureContext.requirement).toBe('draft for architecture')
    selectContext(apiE2eContext)
    await nextTick()

    expect(architectureContext.requirement).toBe('draft for architecture')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('')

    await textarea.setValue('draft for api e2e')
    expect(architectureContext.requirement).toBe('draft for architecture')
    expect(apiE2eContext.requirement).toBe('draft for api e2e')
  })
})
