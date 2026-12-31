import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { createRunDraft, createRunDraftEditing, loadedDefinitionDefaults } from '~/stores/runDraftEditing'
import { useWorkspaceStore } from '~/stores/workspace'
import type { ChatModelSelection, ChatTarget, RunDraft, RunDraftActions } from '~/types/chat/RunDraft'
import type { BuilderSubject } from '~/utils/builder/builderOrder'
import type { BuilderIdeaKey } from '~/utils/builder/builderIdeas'
import { createLastModelPreference, readChatLastModel } from '~/utils/chat/chatLastModelPreference'
import { DEFAULT_CHAT_AGENT_DEFINITION_ID, TEMP_WORKSPACE_ID } from '~/utils/chat/chatDefaults'

/** The agents and teams that do the Agent Builder's work say so by their category. */
const BUILDER_CATEGORY = 'agent-builder'
/** Ours, of the package `autobyteus-agents`: it stands first among several builders. Used for that order only. */
const OUR_BUILDER_ID = 'agent-package-creator-team'
export const BUILDER_PACKAGE_URL = 'https://github.com/AutoByteus/autobyteus-agents'
/** The builder he chose last, as `<kind>:<id>`. */
const CHOICE_KEY = 'autobyteus.agentBuilder.builder'
export const agentBuilderLastModel = createLastModelPreference('autobyteus.agentBuilder.lastModel')

/** Whether the node has a builder; `unknown` until its agents and teams were read. */
export type BuilderPresence = 'unknown' | 'missing' | 'ready'

const keyOf = (subject: Pick<BuilderSubject, 'kind' | 'id'>): string => `${subject.kind}:${subject.id}`
const targetOf = (subject: BuilderSubject): ChatTarget => (subject.kind === 'team'
  ? { kind: 'team', teamDefinitionId: subject.id }
  : { kind: 'agent', agentDefinitionId: subject.id })
const readChoice = (): string | null => {
  try { return window.localStorage.getItem(CHOICE_KEY) } catch { return null }
}
const writeChoice = (key: string): void => {
  try { window.localStorage.setItem(CHOICE_KEY, key) } catch { /* not kept */ }
}

/** A sentence he clicked. While the field holds exactly `whole`, it is not his yet; `own` is what he had written. */
type WrittenIdea = Readonly<{ key: BuilderIdeaKey; own: string; whole: string }>

/**
 * The Agent Builder's page (autobyteus-927): which definitions are builders and which one he talks to, the agents and
 * teams he can name, and the page's one draft with the agent or team in its field and the sentence written there. How a
 * draft is edited is `runDraftEditing`; sending is `chatLaunchService`; the conversations are listed elsewhere. It lives
 * as long as the app, so what he had in the field is there when he comes back.
 */
export const useAgentBuilderStore = defineStore('agentBuilder', () => {
  const agents = useAgentDefinitionStore()
  const teams = useAgentTeamDefinitionStore()

  /** Every agent and team of the top level: own ones and those of packages. */
  const all = computed<(BuilderSubject & { category: string | null })[]>(() => [
    ...agents.sharedAgentDefinitions.map((entry) => ({
      kind: 'agent' as const, id: entry.id, name: entry.name, description: entry.description, category: entry.category ?? null,
    })),
    ...teams.sharedAgentTeamDefinitions.map((entry) => ({
      kind: 'team' as const, id: entry.id, name: entry.name, description: entry.description, category: entry.category ?? null,
    })),
  ].sort((a, b) => a.name.localeCompare(b.name)))

  /** All he can evaluate or improve, by name; the app's own Daily Assistant is not his to change. */
  const subjects = computed<BuilderSubject[]>(() => all.value
    .filter((entry) => !(entry.kind === 'agent' && entry.id === DEFAULT_CHAT_AGENT_DEFINITION_ID))
    .map(({ category: _category, ...subject }) => subject))

  const builders = computed<BuilderSubject[]>(() => all.value
    .filter((entry) => entry.category === BUILDER_CATEGORY)
    .map(({ category: _category, ...subject }) => subject)
    .sort((a, b) => Number(b.id === OUR_BUILDER_ID) - Number(a.id === OUR_BUILDER_ID)))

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
  const subject = ref<BuilderSubject | null>(null)
  const idea = ref<WrittenIdea | null>(null)
  /** The page puts the cursor into the field each time this changes. */
  const focusRequests = ref(0)
  const focusField = (): void => { focusRequests.value += 1 }
  /** On its way from the list to the field; `carrying` once the browser has taken its picture of it. */
  const dragged = ref<BuilderSubject | null>(null)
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
    const lastHere = agentBuilderLastModel.read()
    const lastInChat = readChatLastModel()
    const shown = lastHere ?? loadedDefinitionDefaults(target) ?? lastInChat
    if (shown?.runtimeKind && shown.llmModelIdentifier) {
      editing.applyModel(fresh, { runtimeKind: shown.runtimeKind, llmModelIdentifier: shown.llmModelIdentifier },
        'llmConfig' in shown ? shown.llmConfig ?? null : null)
    }
    void editing.fillStartModel(fresh, (definitionDefaults) => [lastHere, definitionDefaults, lastInChat])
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

  const ideaInField = computed<BuilderIdeaKey | null>(() =>
    (idea.value && draft.value?.context.requirement === idea.value.whole ? idea.value.key : null))
  /** The words that are his: all of the field, without a sentence he did not change. */
  const ownWords = (): string => (ideaInField.value ? idea.value!.own : draft.value?.context.requirement ?? '')

  /** A sentence is written into the field, below his own words; another one replaces it while it is unchanged. */
  const writeIdea = (key: BuilderIdeaKey, text: string): void => {
    if (!draft.value) return
    const own = ownWords()
    const whole = own.trim() ? `${own.trimEnd()}\n${text}` : text
    idea.value = { key, own, whole }
    draft.value.context.requirement = whole
    focusField()
  }

  /** Another agent or team, or none. An unchanged sentence was meant for the one before and goes; his own words stay. */
  const put = (next: BuilderSubject | null): void => {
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
    subjects,
    draft,
    actions,
    subject,
    put,
    ideaInField,
    writeIdea,
    finishSent,
    focusRequests,
    focusField,
    dragged,
    carrying,
  }
})
