import { toRaw } from 'vue'
import { AgentContext } from '~/types/agent/AgentContext'
import { AgentRunState } from '~/types/agent/AgentRunState'
import { DEFAULT_AGENT_RUNTIME_KIND, type AgentRunConfig } from '~/types/agent/AgentRunConfig'
import type { AgentTeamAddress } from '~/types/agent/AgentTeamAddress'
import type { AgentConfigOverride } from '~/types/agent/TeamRunConfig'
import type { ChatModelSelection, ChatTarget, RunDraft } from '~/types/chat/RunDraft'
import type { Conversation } from '~/types/conversation'
import type { RunWorkspaceChoice } from '~/types/runSettings/RunWorkspaceChoice'
import type { RunMemberSettingChange, RunMemberSettingReset, RunSettingsValues } from '~/types/runSettings/RunSettings'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { useLLMProviderConfigStore } from '~/stores/llmProviderConfig'
import { chooseDraftFolder, chooseDraftProject, noProjectChoice } from '~/stores/chatDraftProjectChoice'
import { normalizeDefaultLaunchConfig } from '~/types/launch/defaultLaunchConfig'
import { DEFAULT_CHAT_AGENT_DEFINITION_ID } from '~/utils/chat/chatDefaults'
import { explicitChatModelConfig } from '~/utils/runSettings/explicitModelConfig'
import { startModelCatalog } from '~/services/runSettings/startModelCatalog'
import {
  loadStartRuntimes, resolveStartModel, type StartModelCandidate, type StartModelChoice,
} from '~/utils/runSettings/startModelDefaults'
import { editMemberOverride, releasesMemberPin, resetMemberOverride, type MemberOverrideDeps } from '~/utils/runSettings/memberOverrides'
import { seedMemberLaunchDefaults } from '~/utils/runSettings/memberLaunchDefaults'
import { resolveLeafTeamMembers } from '~/utils/teamDefinitionMembers'
import { draftMentionCandidates } from '~/utils/collaborators/draftMentionEligibility'

/** The models a fresh draft tries, in order, given its target's loaded default launch config. */
export type StartModelOrder = (definitionDefaults: StartModelCandidate | null) => readonly (StartModelCandidate | null)[]

const agentDefinitions = () => useAgentDefinitionStore()
const catalogs = () => useLLMProviderConfigStore()

const agentIdentity = (agentDefinitionId: string) => {
  const definition = agentDefinitions().getAgentDefinitionById(agentDefinitionId)
  return {
    id: agentDefinitionId,
    name: definition?.name ?? '',
    avatarUrl: definition?.avatarUrl ?? null,
  }
}

/** The context's agent: the target agent, or Daily Assistant for a Team (its context only carries text). */
const contextAgentFor = (target: ChatTarget): string =>
  target.kind === 'agent' ? target.agentDefinitionId : DEFAULT_CHAT_AGENT_DEFINITION_ID

let draftRunSequence = 0
const nextDraftRunId = (): string => `temp-chat-${Date.now()}-${++draftRunSequence}`
let draftIdSequence = 0
const nextDraftId = (): string => `chat-draft-${++draftIdSequence}`

const buildDraftContext = (agent: { id: string; name: string; avatarUrl?: string | null }): AgentContext => {
  const runId = nextDraftRunId()
  const now = new Date().toISOString()
  const conversation: Conversation = {
    id: runId,
    messages: [],
    createdAt: now,
    updatedAt: now,
    agentDefinitionId: agent.id,
  }
  const config: AgentRunConfig = {
    agentDefinitionId: agent.id,
    agentDefinitionName: agent.name,
    agentAvatarUrl: agent.avatarUrl ?? null,
    llmModelIdentifier: '',
    runtimeKind: DEFAULT_AGENT_RUNTIME_KIND,
    workspaceId: null,
    workspaceMetadata: null,
    autoExecuteTools: true,
    isLocked: false,
    llmConfig: null,
  }
  return new AgentContext(config, new AgentRunState(runId, conversation))
}

export const createRunDraft = (
  input: Readonly<{ target: ChatTarget; workspace: RunWorkspaceChoice; autoExecuteTools: boolean }>,
): RunDraft => ({
  id: nextDraftId(),
  context: buildDraftContext(agentIdentity(contextAgentFor(input.target))),
  target: input.target,
  workspace: input.workspace,
  projectChoice: noProjectChoice(),
  autoExecuteTools: input.autoExecuteTools,
  teamAgentOverrides: {},
  pinnedMemberAddresses: [],
  memberLaunchNotes: {},
  starting: false,
  sentText: null,
})

// The composer shows the sent text until the launch finishes the draft, even after the send clears the field;
// a failed send returns the draft to its typed text.
export const markDraftStarting = (draft: RunDraft): void => {
  draft.starting = true
  draft.sentText = draft.context.requirement
}

export const clearDraftStarting = (draft: RunDraft): void => {
  draft.starting = false
  draft.sentText = null
}

/** The target definition's default launch config, from the definitions loaded so far. */
export const loadedDefinitionDefaults = (target: ChatTarget) => normalizeDefaultLaunchConfig(target.kind === 'agent'
  ? agentDefinitions().getAgentDefinitionById(target.agentDefinitionId)?.defaultLaunchConfig
  : useAgentTeamDefinitionStore().agentTeamDefinitions.find((team) => team.id === target.teamDefinitionId)?.defaultLaunchConfig)

/** The target's definitions (identity; a Team's members and their agent definitions), loaded once. */
const ensureTargetDefinitions = async (target: ChatTarget): Promise<void> => {
  if (!agentDefinitions().agentDefinitions.length) await agentDefinitions().fetchAllAgentDefinitions().catch(() => undefined)
  if (target.kind === 'agent') return
  const teams = useAgentTeamDefinitionStore()
  if (!teams.agentTeamDefinitions.length) await teams.fetchAllAgentTeamDefinitions().catch(() => undefined)
}

const refreshAgentIdentity = (draft: RunDraft): void => {
  const identity = agentIdentity(draft.context.config.agentDefinitionId)
  if (!identity.name) return
  draft.context.config.agentDefinitionName = identity.name
  draft.context.config.agentAvatarUrl = identity.avatarUrl
}

const schemaFor = (runtimeKind: string, llmModelIdentifier: string) =>
  catalogs().modelConfigSchemaByIdentifier(runtimeKind, llmModelIdentifier)

const memberOverrideDeps: MemberOverrideDeps = {
  defaultConfigFor: (choice) => explicitChatModelConfig(schemaFor(choice.runtimeKind, choice.llmModelIdentifier), null),
  schemaFor,
}

const rootSettings = (draft: RunDraft): RunSettingsValues => ({
  workspace: draft.workspace,
  runtimeKind: draft.context.config.runtimeKind,
  llmModelIdentifier: draft.context.config.llmModelIdentifier,
  llmConfig: draft.context.config.llmConfig ?? null,
  autoExecuteTools: draft.autoExecuteTools,
})

const storeTeamOverride = (draft: RunDraft, address: AgentTeamAddress, override: AgentConfigOverride | null): void => {
  const next = { ...draft.teamAgentOverrides }
  if (override) next[address] = override
  else delete next[address]
  draft.teamAgentOverrides = next
}

const pinOf = (draft: RunDraft, address: AgentTeamAddress) => ({ pinnedModel: draft.pinnedMemberAddresses.includes(address) })

/**
 * The rules that change a run draft: model and its defaults, workspace, Project, approval, target and Team members
 * (REQ-009, REQ-019, REQ-021). It holds no draft. Each rule takes the draft it is for, open or not, and after a wait
 * asks the holder `isKept`: a late model is dropped when its draft is gone or a model was chosen meanwhile; late member
 * defaults are dropped when the draft is gone or no longer addressed to that Team.
 */
export function createRunDraftEditing(holder: Readonly<{ isKept: (draft: RunDraft) => boolean }>) {
  // Per draft, bumped whenever its model is chosen explicitly.
  const modelChoices = new WeakMap<RunDraft, number>()
  const modelChoiceOf = (draft: RunDraft): number => modelChoices.get(toRaw(draft)) ?? 0
  const isWanted = (draft: RunDraft, modelChoice: number): boolean =>
    holder.isKept(draft) && modelChoiceOf(draft) === modelChoice

  const applyModel = (draft: RunDraft, selection: ChatModelSelection, llmConfig: Record<string, unknown> | null = null) => {
    draft.context.config.runtimeKind = selection.runtimeKind
    draft.context.config.llmModelIdentifier = selection.llmModelIdentifier
    // Choosing a model applies that model's defaults (thinking and other settings reset), recorded
    // explicitly so the run's settings show them.
    draft.context.config.llmConfig = explicitChatModelConfig(schemaFor(selection.runtimeKind, selection.llmModelIdentifier), llmConfig)
  }

  /** An explicit model choice from the model menu. */
  const setModel = (draft: RunDraft, selection: ChatModelSelection) => {
    modelChoices.set(toRaw(draft), modelChoiceOf(draft) + 1)
    applyModel(draft, selection)
  }

  /** Thinking and the other model settings: the whole model config. */
  const setModelConfig = (draft: RunDraft, llmConfig: Record<string, unknown> | null) => {
    draft.context.config.llmConfig = llmConfig
  }

  const setAutoExecuteTools = (draft: RunDraft, autoExecuteTools: boolean) => {
    draft.autoExecuteTools = autoExecuteTools
  }

  /**
   * REQ-009 on a fresh, carried or switcher Team start (SR-005): members with a usable own default get it as their pinned
   * row; the others follow the composer (a note when their default is unusable). A member the user already edited keeps
   * the edit; a retargeted or discarded draft takes nothing.
   */
  const seedTeamMembers = async (draft: RunDraft): Promise<void> => {
    if (draft.target.kind !== 'team') return
    const teamId = draft.target.teamDefinitionId
    try {
      await ensureTargetDefinitions(draft.target)
      const team = useAgentTeamDefinitionStore().agentTeamDefinitions.find((candidate) => candidate.id === teamId)
      if (!team) return
      const seed = await seedMemberLaunchDefaults({
        members: resolveLeafTeamMembers(team),
        getAgentDefault: (id) => normalizeDefaultLaunchConfig(agentDefinitions().getAgentDefinitionById(id)?.defaultLaunchConfig),
        catalog: startModelCatalog(),
        modelConfigFor: (choice) => explicitChatModelConfig(schemaFor(choice.runtimeKind, choice.llmModelIdentifier), choice.llmConfig),
      })
      if (!holder.isKept(draft) || draft.target.kind !== 'team' || draft.target.teamDefinitionId !== teamId) return
      const seeded = Object.entries(seed.agentOverrides).filter(([address]) => !draft.teamAgentOverrides[address])
      draft.teamAgentOverrides = { ...Object.fromEntries(seeded), ...draft.teamAgentOverrides }
      draft.pinnedMemberAddresses = [...draft.pinnedMemberAddresses, ...seeded.map(([address]) => address)]
      draft.memberLaunchNotes = { ...seed.notes }
    } catch (error) {
      console.warn('Failed to seed the Team members\' defaults:', error)
    }
  }

  /**
   * REQ-021 for a fresh draft: the first usable model of the page's order, else the default runtime's first; a Team's
   * members get their own defaults alongside. `whenNone` is applied when there is none at all; left out, the draft keeps
   * what it shows.
   */
  const fillStartModel = async (draft: RunDraft, order: StartModelOrder, whenNone?: StartModelChoice): Promise<void> => {
    const modelChoice = modelChoiceOf(draft)
    // The defaults are those of the target the draft has now; it may be readdressed during the wait.
    const target = draft.target
    try {
      await ensureTargetDefinitions(target)
      const definitionDefaults = loadedDefinitionDefaults(target)
      const members = seedTeamMembers(draft)
      if (isWanted(draft, modelChoice)) {
        // Late-loaded definitions: fill in the draft agent's display identity.
        refreshAgentIdentity(draft)
        const choice = await resolveStartModel(order(definitionDefaults), startModelCatalog(), DEFAULT_AGENT_RUNTIME_KIND) ?? whenNone
        if (choice && isWanted(draft, modelChoice)) applyModel(draft, choice, choice.llmConfig)
      }
      await members
    } catch (error) {
      console.warn('Failed to resolve the default model of a new draft:', error)
    }
  }

  /**
   * CR-004: a draft that starts with given settings (New chat's "+" and switcher) keeps them, and loads what they need:
   * runtime availability and the catalogs of the root's and every member's runtime (model labels, Thinking and
   * other-setting chips, and the readiness check), plus the target's definitions.
   */
  const loadStartSettings = async (draft: RunDraft): Promise<void> => {
    const modelChoice = modelChoiceOf(draft)
    try {
      const runtimeKinds = [draft.context.config.runtimeKind,
        ...Object.values(draft.teamAgentOverrides).map((override) => override.runtimeKind)]
      await Promise.all([loadStartRuntimes(runtimeKinds, startModelCatalog()), ensureTargetDefinitions(draft.target)])
      if (isWanted(draft, modelChoice)) refreshAgentIdentity(draft)
    } catch (error) {
      console.warn('Failed to load the settings a draft starts with:', error)
    }
  }

  /**
   * Readdressing between an Agent and a Team (REQ-019): typed text, attachments (same draft id), workspace, approval and
   * model config are kept; member overrides reset; requested skills are cleared because the skill pool follows the
   * target; a mention of a definition the new target already places is dropped (its text stays). A Team's members then
   * get their own defaults (SR-005).
   */
  const retarget = (draft: RunDraft, target: ChatTarget) => {
    if (JSON.stringify(draft.target) === JSON.stringify(target)) return
    const identity = agentIdentity(contextAgentFor(target))
    draft.context.config = {
      ...draft.context.config,
      agentDefinitionId: identity.id,
      agentDefinitionName: identity.name,
      agentAvatarUrl: identity.avatarUrl,
    }
    // PrepareAgentRun reads the conversation's definition id.
    draft.context.state.conversation.agentDefinitionId = identity.id
    draft.context.requestedSkillNames = []
    const eligible = new Set(draftMentionCandidates(target, {
      agents: agentDefinitions().agentDefinitions,
      teams: useAgentTeamDefinitionStore().agentTeamDefinitions,
    }).map((candidate) => `${candidate.kind}:${candidate.definitionId}`))
    draft.context.requestedMentions = draft.context.requestedMentions
      .filter((mention) => eligible.has(`${mention.kind}:${mention.definitionId}`))
    draft.target = target
    draft.teamAgentOverrides = {}
    draft.pinnedMemberAddresses = []
    draft.memberLaunchNotes = {}
    if (target.kind === 'team') void seedTeamMembers(draft)
  }

  /** One Team member's edit in the Member settings drawer; only fields that differ are kept (a pinned row keeps its model). */
  const changeTeamMember = (draft: RunDraft, address: AgentTeamAddress, change: Exclude<RunMemberSettingChange, { field: 'workspace' }>) => {
    if (draft.target.kind !== 'team') return
    storeTeamOverride(draft, address,
      editMemberOverride(draft.teamAgentOverrides[address], rootSettings(draft), change, memberOverrideDeps, pinOf(draft, address)))
  }

  /** Per-field Reset, the row reset (`all`); a model or row reset releases a seeded row's pin (REQ-010). */
  const resetTeamMember = (draft: RunDraft, address: AgentTeamAddress, reset: RunMemberSettingReset) => {
    if (draft.target.kind !== 'team') return
    storeTeamOverride(draft, address, resetMemberOverride(draft.teamAgentOverrides[address], rootSettings(draft), reset,
      memberOverrideDeps, pinOf(draft, address)))
    if (releasesMemberPin(reset)) draft.pinnedMemberAddresses = draft.pinnedMemberAddresses.filter((pinned) => pinned !== address)
  }

  /** "Reset all" / the members line's Reset: every member follows the composer again. */
  const resetTeamMembers = (draft: RunDraft) => {
    draft.teamAgentOverrides = {}
    draft.pinnedMemberAddresses = []
  }

  return {
    applyModel,
    setModel,
    setModelConfig,
    setAutoExecuteTools,
    setWorkspace: chooseDraftFolder,
    setProject: chooseDraftProject,
    fillStartModel,
    loadStartSettings,
    seedTeamMembers,
    retarget,
    changeTeamMember,
    resetTeamMember,
    resetTeamMembers,
  }
}
