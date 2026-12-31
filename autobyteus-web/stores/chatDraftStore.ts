import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { DEFAULT_AGENT_RUNTIME_KIND } from '~/types/agent/AgentRunConfig'
import type { ChatTarget, RunDraft } from '~/types/chat/RunDraft'
import type { RunWorkspaceChoice } from '~/types/runSettings/RunWorkspaceChoice'
import type { RunStartSettings } from '~/types/runSettings/RunSettings'
import { useWorkspaceStore } from '~/stores/workspace'
import { createRunDraft, createRunDraftEditing, loadedDefinitionDefaults, type StartModelOrder } from '~/stores/runDraftEditing'
import { readChatLastModel } from '~/utils/chat/chatLastModelPreference'
import { DEFAULT_CHAT_AGENT_DEFINITION_ID, TEMP_WORKSPACE_ID } from '~/utils/chat/chatDefaults'
import { runWorkspaceChoiceFromRootPath } from '~/services/workspace/runWorkspaceChoice'
import { chatNavStartOrder, definitionStartOrder, type StartModelChoice } from '~/utils/runSettings/startModelDefaults'
import { normalizeModelConfig } from '~/utils/teamRunConfigUtils'

/** A New chat: a run draft that may have a Draft row. */
export interface ChatDraft extends RunDraft {
  /** Set at the draft's first typed text; it stays set, so a cleared open draft still shows its row (REQ-008). */
  listed: boolean
}

/** The draft's text: the typed text, or while it is being sent, the sent text. */
export const chatDraftText = (draft: ChatDraft): string => draft.sentText ?? draft.context.requirement

/**
 * A New chat is a Draft once it has typed text (REQ-001). Attachments, `/` skills, mentions, target
 * and settings alone are not; a lone `/command` being typed (the skill menu is open) is not text yet.
 */
export const chatDraftHasText = (draft: ChatDraft): boolean => {
  const text = chatDraftText(draft).trim()
  return text.length > 0 && !/^\/\S*$/.test(text)
}

/** The Chat nav's order: the last model used in chat (read now, not after the wait), then Daily Assistant's default. */
const chatNavOrder = (): StartModelOrder => {
  const lastChatModel = readChatLastModel()
  return () => chatNavStartOrder({
    lastChatModel,
    assistantDefaults: loadedDefinitionDefaults({ kind: 'agent', agentDefinitionId: DEFAULT_CHAT_AGENT_DEFINITION_ID }),
  })
}

/** Run's order (REQ-021): the definition's default launch config, then the last chat model. */
const definitionOrder: StartModelOrder = (definitionDefaults) =>
  definitionStartOrder({ definitionDefaults, lastChatModel: readChatLastModel() })

/** What the Chat nav's New chat shows when not even the default runtime offers a model. */
const NO_MODEL: StartModelChoice = { runtimeKind: DEFAULT_AGENT_RUNTIME_KIND, llmModelIdentifier: '', llmConfig: null }

/**
 * @store chatDraft
 * @description Owns the New chat drafts: which are kept and which one is open (shown by New chat), their rows, and
 * what each start takes over (REQ-021). One draft is open; every draft with typed text is kept, for this app session
 * only, until it is sent or discarded. The rules that change a draft are `runDraftEditing`; the store's actions apply
 * them to the open draft. It never sends or routes; `chatLaunchService` launches and `useRunStart` routes.
 */
export const useChatDraftStore = defineStore('chatDraft', () => {
  // Deeply reactive: the composer edits the open draft's text, tags and attachments in place.
  // Array order is start order.
  const drafts = ref<ChatDraft[]>([])
  const openDraftId = ref<string | null>(null)
  const draft = computed<ChatDraft | null>(() => drafts.value.find((entry) => entry.id === openDraftId.value) ?? null)

  // A draft is listed from its first typed text on (REQ-001); only the open draft is edited.
  watch(() => draft.value !== null && chatDraftHasText(draft.value), (hasText) => {
    if (hasText && draft.value) draft.value.listed = true
  }, { flush: 'sync' })

  const editing = createRunDraftEditing({ isKept: (kept) => drafts.value.some((entry) => entry.id === kept.id) })

  /** A shared rule as an action of this store: applied to the open draft. */
  const onOpenDraft = <Args extends unknown[]>(rule: (target: RunDraft, ...args: Args) => void) =>
    (...args: Args): void => { if (draft.value) rule(draft.value, ...args) }

  const tempWorkspace = (): RunWorkspaceChoice =>
    ({ kind: 'existing', workspaceId: useWorkspaceStore().tempWorkspaceId ?? TEMP_WORKSPACE_ID })

  const removeDraft = (draftId: string) => {
    drafts.value = drafts.value.filter((entry) => entry.id !== draftId)
  }

  /** Leaving the open draft: one without typed text is not kept (REQ-004, REQ-008) unless it is being sent. */
  const leaveOpenDraft = () => {
    const current = draft.value
    if (current && !current.starting && !chatDraftHasText(current)) removeDraft(current.id)
    openDraftId.value = null
  }

  /** Every start leaves the open draft and opens a fresh one; earlier drafts with text stay kept. */
  const install = (target: ChatTarget, workspace: RunWorkspaceChoice, autoExecuteTools: boolean): ChatDraft => {
    leaveOpenDraft()
    const created = createRunDraft({ target, workspace, autoExecuteTools })
    drafts.value.push({ ...created, listed: false })
    openDraftId.value = created.id
    return draft.value!
  }

  const applyCarriedModel = (target: ChatDraft, settings: RunStartSettings) => {
    if (!settings.llmModelIdentifier) return false
    target.context.config.runtimeKind = settings.runtimeKind
    target.context.config.llmModelIdentifier = settings.llmModelIdentifier
    target.context.config.llmConfig = normalizeModelConfig(settings.llmConfig)
    return true
  }

  /**
   * Plain New chat (the Chat nav) and the workspace tree "+": Daily Assistant or a preset agent, the
   * temp or preset workspace, Auto-approve, and the last-used model. Unchanged by REQ-021.
   */
  const startNewChat = (preset: { agentDefinitionId?: string; workspaceRootPath?: string } = {}): ChatDraft => {
    const agentDefinitionId = preset.agentDefinitionId ?? DEFAULT_CHAT_AGENT_DEFINITION_ID
    const next = install(
      { kind: 'agent', agentDefinitionId },
      runWorkspaceChoiceFromRootPath(preset.workspaceRootPath) ?? tempWorkspace(),
      true,
    )
    const lastModel = readChatLastModel()
    if (lastModel) {
      next.context.config.runtimeKind = lastModel.runtimeKind
      next.context.config.llmModelIdentifier = lastModel.llmModelIdentifier
    }
    void editing.fillStartModel(next, chatNavOrder(), NO_MODEL)
    return next
  }

  /**
   * Run, "+" and the heading switcher (REQ-005/013/019/021): a fresh draft addressed to the
   * definition. Copied ("+") or carried (switcher) settings are used as they are; otherwise the
   * definition's default launch config, then the last chat model, then the default runtime's first
   * model, on the temp workspace with Auto-approve.
   */
  const startForDefinition = (
    target: ChatTarget,
    options: { carried?: RunStartSettings | null; copied?: RunStartSettings | null } = {},
  ): ChatDraft => {
    const settings = options.copied ?? options.carried ?? null
    const next = install(target, settings?.workspace ?? tempWorkspace(), settings?.autoExecuteTools ?? true)
    if (target.kind === 'team' && options.copied?.teamAgentOverrides) {
      next.teamAgentOverrides = Object.fromEntries(Object.entries(options.copied.teamAgentOverrides)
        .map(([address, override]) => [address, { ...override }]))
    }
    if (settings && applyCarriedModel(next, settings)) {
      void editing.loadStartSettings(next)
      // A switcher start carries only the root; its members get their own defaults (SR-005). A "+" copy keeps the run's.
      if (!options.copied) void editing.seedTeamMembers(next)
      return next
    }
    // Show the likely model at once; the checked choice (availability, catalog) follows.
    const provisional = loadedDefinitionDefaults(target) ?? readChatLastModel()
    if (provisional?.runtimeKind && provisional.llmModelIdentifier) {
      editing.applyModel(next, { runtimeKind: provisional.runtimeKind, llmModelIdentifier: provisional.llmModelIdentifier },
        'llmConfig' in provisional ? provisional.llmConfig ?? null : null)
    }
    void editing.fillStartModel(next, definitionOrder)
    return next
  }

  const ensureDraft = (): ChatDraft => draft.value ?? startNewChat()

  /** Re-enter a kept draft as it was left (REQ-003). */
  const openDraft = (draftId: string) => {
    if (openDraftId.value === draftId || !drafts.value.some((entry) => entry.id === draftId)) return
    leaveOpenDraft()
    openDraftId.value = draftId
  }

  /** Removes a draft; when it was the open one, a plain fresh New chat opens in its place. */
  const removeAndReplaceIfOpen = (draftId: string) => {
    const wasOpen = openDraftId.value === draftId
    removeDraft(draftId)
    if (!wasOpen) return
    openDraftId.value = null
    startNewChat()
  }

  /** The row's × (REQ-007): no confirmation; a draft being sent is not discarded. */
  const discardDraft = (draftId: string) => {
    const target = drafts.value.find((entry) => entry.id === draftId)
    if (!target || target.starting) return
    removeAndReplaceIfOpen(draftId)
  }

  /**
   * A launched draft belongs to its run now (REQ-006): it and its row go. A draft the user opened
   * while it was being sent stays open.
   */
  const finishSentDraft = (sent: RunDraft) => {
    removeAndReplaceIfOpen(sent.id)
  }

  return {
    /** Every kept draft, in start order; the open draft is included even without text until it is left. */
    drafts: computed<readonly ChatDraft[]>(() => drafts.value),
    openDraftId: computed(() => openDraftId.value),
    /** The open draft, which New chat shows. */
    draft,
    startNewChat,
    startForDefinition,
    ensureDraft,
    openDraft,
    discardDraft,
    finishSentDraft,
    retarget: onOpenDraft(editing.retarget),
    changeTeamMember: onOpenDraft(editing.changeTeamMember),
    resetTeamMember: onOpenDraft(editing.resetTeamMember),
    resetTeamMembers: onOpenDraft(editing.resetTeamMembers),
    setWorkspace: onOpenDraft(editing.setWorkspace),
    setProject: onOpenDraft(editing.setProject),
    setAutoExecuteTools: onOpenDraft(editing.setAutoExecuteTools),
    setModel: onOpenDraft(editing.setModel),
    setModelConfig: onOpenDraft(editing.setModelConfig),
  }
})
