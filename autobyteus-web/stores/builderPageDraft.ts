import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { createRunDraft, createRunDraftEditing, loadedDefinitionDefaults } from '~/stores/runDraftEditing'
import { useWorkspaceStore } from '~/stores/workspace'
import type { ChatModelSelection, ChatTarget, RunDraft, RunDraftActions } from '~/types/chat/RunDraft'
import type { BuilderSubject } from '~/utils/builder/builderOrder'
import { createLastModelPreference, readChatLastModel } from '~/utils/chat/chatLastModelPreference'
import { TEMP_WORKSPACE_ID } from '~/utils/chat/chatDefaults'

import { builderPages, type BuilderPageId } from '~/utils/builder/builderPages'
import { builderDefinitions, buildersOf } from '~/utils/builder/buildersOf'

export type BuilderPresence = 'unknown' | 'missing' | 'ready'
export type BuilderChip = { id: string; kind: string; name: string }

const keyOf = (subject: Pick<BuilderChip, 'kind' | 'id'>): string => `${subject.kind}:${subject.id}`
const targetOf = (subject: BuilderSubject): ChatTarget => (subject.kind === 'team'
  ? { kind: 'team', teamDefinitionId: subject.id }
  : { kind: 'agent', agentDefinitionId: subject.id })

/** The chosen builder, draft, drag and suggested sentence are independent for each page. */
export function builderPageDraft<T extends BuilderChip>(page: BuilderPageId, lastModel: ReturnType<typeof createLastModelPreference>) {
  const CHOICE_KEY = builderPages[page].storage + '.builder'
  const readChoice = (): string | null => {
    try { return window.localStorage.getItem(CHOICE_KEY) } catch { return null }
  }
  const writeChoice = (key: string): void => {
    try { window.localStorage.setItem(CHOICE_KEY, key) } catch { /* not kept */ }
  }

  /** A sentence he clicked. While the field holds exactly `whole`, it is not his yet; `own` is what he had written. */
  type WrittenIdea = Readonly<{ key: string; own: string; whole: string }>

  const agents = useAgentDefinitionStore()
  const teams = useAgentTeamDefinitionStore()
  const all = computed(() => builderDefinitions(agents.sharedAgentDefinitions, teams.sharedAgentTeamDefinitions))
  const builders = computed(() => buildersOf(page, all.value))

  const definitionsRead = ref(false)
  /** Reads the agents and teams once; a change on the node reaches the stores by itself afterwards. */
  const readDefinitions = async (): Promise<void> => {
    await Promise.all([agents.fetchAllAgentDefinitions(), teams.fetchAllAgentTeamDefinitions()])
    definitionsRead.value = !agents.error && !teams.error
  }
  const presence = computed<BuilderPresence>(() => {
    if (builders.value.length) return 'ready'
    return definitionsRead.value && !agents.loading && !teams.loading ? 'missing' : 'unknown'
  })

  const choice = ref<string | null>(readChoice())
  /** His last choice, else the first. */
  const builder = computed<BuilderSubject | null>(() =>
    builders.value.find((entry) => keyOf(entry) === choice.value) ?? builders.value[0] ?? null)

  const draft = ref<RunDraft | null>(null)
  const subject = shallowRef<T | null>(null)
  const idea = ref<WrittenIdea | null>(null)
  /** The page puts the cursor into the field each time this changes. */
  const focusRequests = ref(0)
  const focusField = (): void => { focusRequests.value += 1 }
  /** On its way from the list to the field; `carrying` once the browser has taken its picture of it. */
  const dragged = shallowRef<T | null>(null)
  const carrying = ref(false)

  const editing = createRunDraftEditing({ isKept: (kept) => draft.value?.id === kept.id })

  /** A fresh field for a builder. `previous` is the draft just sent: its folder, Project, approval and members stay. */
  const install = (current: BuilderSubject, previous: RunDraft | null): void => {
    const target = targetOf(current)
    const created = createRunDraft({
      target,
      workspace: previous?.workspace ?? { kind: 'existing', workspaceId: useWorkspaceStore().tempWorkspaceId ?? TEMP_WORKSPACE_ID },
      autoExecuteTools: previous?.autoExecuteTools ?? true,
    })
    draft.value = created
    const fresh = draft.value!
    if (previous) fresh.projectChoice = { ...previous.projectChoice }
    if (previous && JSON.stringify(previous.target) === JSON.stringify(target)) {
      fresh.teamAgentOverrides = { ...previous.teamAgentOverrides }
      fresh.pinnedMemberAddresses = [...previous.pinnedMemberAddresses]
    }
    // His last model here; else the builder's own default; else New chat's last one; else the default runtime's first.
    const lastHere = lastModel.read()
    const lastInChat = readChatLastModel()
    const preferred = lastHere ?? (page === 'appBuilder' ? lastInChat : null)
    const shown = preferred ?? loadedDefinitionDefaults(target) ?? lastInChat
    if (shown?.runtimeKind && shown.llmModelIdentifier) {
      editing.applyModel(fresh, { runtimeKind: shown.runtimeKind, llmModelIdentifier: shown.llmModelIdentifier },
        'llmConfig' in shown ? shown.llmConfig ?? null : null)
    }
    void editing.fillStartModel(fresh, (definitionDefaults) => [preferred, definitionDefaults, lastInChat])
  }

  // The draft is addressed to the builder. One on its way stays addressed to whom it was sent, and while the lists are
  // read again the chosen builder may be missing for a moment.
  watch(() => (builder.value && !draft.value?.starting && !agents.loading && !teams.loading ? keyOf(builder.value) : null), (key) => {
    if (!key || !builder.value) return
    if (!draft.value) install(builder.value, null)
    else editing.retarget(draft.value, targetOf(builder.value))
  }, { immediate: true })

  const chooseBuilder = (next: BuilderSubject): void => {
    choice.value = keyOf(next)
    writeChoice(choice.value)
    focusField()
  }

  const ideaInField = computed<string | null>(() =>
    (idea.value && draft.value?.context.requirement === idea.value.whole ? idea.value.key : null))
  /** The words that are his: all of the field, without a sentence he did not change. */
  const ownWords = (): string => (ideaInField.value ? idea.value!.own : draft.value?.context.requirement ?? '')

  /** A sentence is written into the field, below his own words; another one replaces it while it is unchanged. */
  const writeIdea = (key: string, text: string): void => {
    if (!draft.value) return
    const own = ownWords()
    const whole = own.trim() ? `${own.trimEnd()}\n${text}` : text
    idea.value = { key, own, whole }
    draft.value.context.requirement = whole
    focusField()
  }

  /** Another subject, or none. An unchanged sentence was meant for the one before and goes; his own words stay. */
  const put = (next: T | null): void => {
    if (draft.value && ideaInField.value && (next ? keyOf(next) : null) !== (subject.value ? keyOf(subject.value) : null)) {
      draft.value.context.requirement = ownWords()
      idea.value = null
    }
    subject.value = next
    focusField()
  }

  /** A sent draft belongs to its run now: the page gets an empty field. */
  const finishSent = (sent: RunDraft): void => {
    if (draft.value?.id !== sent.id) return
    const previous = draft.value
    draft.value = null
    subject.value = null
    idea.value = null
    if (builder.value) install(builder.value, previous)
  }

  /** A rule of `runDraftEditing` as an action on the page's draft. */
  const onDraft = <Args extends unknown[]>(rule: (target: RunDraft, ...args: Args) => void) =>
    (...args: Args): void => { if (draft.value) rule(draft.value, ...args) }

  const actions: RunDraftActions = {
    setWorkspace: onDraft(editing.setWorkspace),
    setProject: onDraft(editing.setProject),
    setAutoExecuteTools: onDraft(editing.setAutoExecuteTools),
    setModel: onDraft((target: RunDraft, selection: ChatModelSelection) => editing.setModel(target, selection)),
    setModelConfig: onDraft(editing.setModelConfig),
    changeTeamMember: onDraft(editing.changeTeamMember),
    resetTeamMember: onDraft(editing.resetTeamMember),
    resetTeamMembers: onDraft(editing.resetTeamMembers),
  }

  return {
    builders,
    builder,
    presence,
    readDefinitions,
    chooseBuilder,
    all,
    draft,
    actions,
    subject,
    put,
    ideaInField,
    writeIdea,
    finishSent,
    focusRequests,
    dragged,
    carrying,
  }
}
