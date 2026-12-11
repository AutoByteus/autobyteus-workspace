import type {
  ApplicationAgentLaunchOverride,
  ApplicationLaunchOverride,
  ApplicationLaunchSlotView,
  ApplicationResolvedLaunchBaselineLeaf,
  ApplicationTeamLaunchOverride,
  ApplicationTeamMemberLaunchOverride,
} from '@autobyteus/application-sdk-contracts'
import { toRaw } from 'vue'
import { hasOwnRunFields } from '~/utils/application/applicationRunSettings'

/**
 * The Configure panel's draft of one application agent or team (autobyteus-774): its saved run settings as editable
 * fields. The agent or team is always the application's own (REQ-014), so the draft has no resource choice.
 * Blank strings and an absent `llmConfig` mean "the parent's" (`applicationRunSettings.ts`).
 */
export type ApplicationAgentLaunchProfileDraft = {
  kind: 'AGENT'
  runtimeKind: string
  llmModelIdentifier: string
  llmConfig?: Record<string, unknown> | null
  workspaceRootPath: string
}

export type ApplicationTeamMemberProfileDraft = {
  memberAddress: string
  displayName: string
  agentDefinitionId: string
  runtimeKind: string
  llmModelIdentifier: string
  llmConfig?: Record<string, unknown> | null
}

export type ApplicationTeamLaunchProfileDraft = {
  kind: 'AGENT_TEAM'
  defaults: {
    runtimeKind: string
    llmModelIdentifier: string
    llmConfig?: Record<string, unknown> | null
    workspaceRootPath: string
  }
  /** One entry per member of the team as it is now, in the team's order; only members with an own field are saved (W6). */
  memberProfiles: ApplicationTeamMemberProfileDraft[]
}

export type ApplicationSlotDraft = ApplicationAgentLaunchProfileDraft | ApplicationTeamLaunchProfileDraft

export type ApplicationSlotEditorReadiness = {
  isReady: boolean
  blockingReason: string | null
}

export type ApplicationLaunchSetupTranslate = (
  key: string,
  params?: Record<string, string | number>,
) => string

const trimmed = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

const hasOwn = (value: object | null | undefined, key: string): boolean => (
  Boolean(value) && Object.prototype.hasOwnProperty.call(value, key)
)

const cloneLlmConfig = (
  value: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null => value ? structuredClone(toRaw(value)) : null

/** The scope's own `llmConfig`, kept only when the saved row (or the draft) has one. */
const ownConfig = (source: object | null | undefined): { llmConfig?: Record<string, unknown> | null } => (
  hasOwn(source, 'llmConfig')
    ? { llmConfig: cloneLlmConfig((source as { llmConfig?: Record<string, unknown> | null }).llmConfig) }
    : {}
)

const buildAgentDraft = (saved: ApplicationAgentLaunchOverride | null): ApplicationAgentLaunchProfileDraft => ({
  kind: 'AGENT',
  runtimeKind: trimmed(saved?.runtimeKind),
  llmModelIdentifier: trimmed(saved?.llmModelIdentifier),
  ...ownConfig(saved),
  workspaceRootPath: trimmed(saved?.workspaceRootPath),
})

const buildMemberDraft = (
  leaf: Pick<ApplicationResolvedLaunchBaselineLeaf, 'memberAddress' | 'displayName' | 'agentDefinitionId'>,
  saved: ApplicationTeamMemberLaunchOverride | undefined,
): ApplicationTeamMemberProfileDraft => ({
  memberAddress: leaf.memberAddress ?? '/',
  displayName: leaf.displayName,
  agentDefinitionId: leaf.agentDefinitionId,
  runtimeKind: trimmed(saved?.runtimeKind),
  llmModelIdentifier: trimmed(saved?.llmModelIdentifier),
  ...ownConfig(saved),
})

/** The team's members as they are now, each with its saved values when the saved row names it (by address and agent). */
const buildTeamDraft = (
  saved: ApplicationTeamLaunchOverride | null,
  leaves: readonly ApplicationResolvedLaunchBaselineLeaf[] | null,
): ApplicationTeamLaunchProfileDraft => {
  const savedMembers = saved?.memberProfiles ?? []
  const savedFor = (leaf: Pick<ApplicationResolvedLaunchBaselineLeaf, 'memberAddress' | 'agentDefinitionId'>) =>
    savedMembers.find((member) => member.memberAddress === (leaf.memberAddress ?? '/') && member.agentDefinitionId === leaf.agentDefinitionId)
  return {
    kind: 'AGENT_TEAM',
    defaults: {
      runtimeKind: trimmed(saved?.defaults?.runtimeKind),
      llmModelIdentifier: trimmed(saved?.defaults?.llmModelIdentifier),
      ...ownConfig(saved?.defaults),
      workspaceRootPath: trimmed(saved?.defaults?.workspaceRootPath),
    },
    // Without the team's members (it cannot be read now), the saved members are kept as they are.
    memberProfiles: (leaves ?? savedMembers).map((leaf) => buildMemberDraft(leaf, savedFor(leaf))),
  }
}

/** The draft of what is saved now: the saved values, or none, of the application's own agent or team. */
export const buildDraftFromView = (view: ApplicationLaunchSlotView): ApplicationSlotDraft => {
  const saved = view.savedOverride?.launchOverride ?? null
  if (view.slot.defaultExecutionResourceRef.kind === 'AGENT') {
    return buildAgentDraft(saved?.kind === 'AGENT' ? saved : null)
  }
  return buildTeamDraft(saved?.kind === 'AGENT_TEAM' ? saved : null, view.packageBaseline?.leaves ?? null)
}

const buildAgentLaunchProfile = (draft: ApplicationAgentLaunchProfileDraft): ApplicationAgentLaunchOverride | null => {
  const llmModelIdentifier = trimmed(draft.llmModelIdentifier)
  const runtimeKind = trimmed(draft.runtimeKind)
  const workspaceRootPath = trimmed(draft.workspaceRootPath)
  if (!llmModelIdentifier && !runtimeKind && !workspaceRootPath && !hasOwn(draft, 'llmConfig')) {
    return null
  }
  return {
    kind: 'AGENT',
    ...(llmModelIdentifier ? { llmModelIdentifier } : {}),
    ...(runtimeKind ? { runtimeKind } : {}),
    ...ownConfig(draft),
    ...(workspaceRootPath ? { workspaceRootPath } : {}),
  }
}

const buildTeamLaunchProfile = (draft: ApplicationTeamLaunchProfileDraft): ApplicationTeamLaunchOverride | null => {
  const llmModelIdentifier = trimmed(draft.defaults.llmModelIdentifier)
  const runtimeKind = trimmed(draft.defaults.runtimeKind)
  const workspaceRootPath = trimmed(draft.defaults.workspaceRootPath)
  const setsDefaults = Boolean(llmModelIdentifier || runtimeKind || workspaceRootPath || hasOwn(draft.defaults, 'llmConfig'))
  const memberProfiles = draft.memberProfiles
    .filter((member) => hasOwnRunFields(member))
    .map((member): ApplicationTeamMemberLaunchOverride => ({
      memberAddress: member.memberAddress,
      displayName: member.displayName,
      agentDefinitionId: member.agentDefinitionId,
      ...(trimmed(member.llmModelIdentifier) ? { llmModelIdentifier: trimmed(member.llmModelIdentifier) } : {}),
      ...(trimmed(member.runtimeKind) ? { runtimeKind: trimmed(member.runtimeKind) } : {}),
      ...ownConfig(member),
    }))
    .sort((left, right) => left.memberAddress.localeCompare(right.memberAddress))
  if (!setsDefaults && memberProfiles.length === 0) {
    return null
  }
  return {
    kind: 'AGENT_TEAM',
    defaults: setsDefaults
      ? {
          ...(llmModelIdentifier ? { llmModelIdentifier } : {}),
          ...(runtimeKind ? { runtimeKind } : {}),
          ...ownConfig(draft.defaults),
          ...(workspaceRootPath ? { workspaceRootPath } : {}),
        }
      : null,
    memberProfiles,
  }
}

/** The PUT body's `launchOverride`: only what the owner sets (W6); `null` when the owner sets nothing. */
export const buildLaunchProfile = (draft: ApplicationSlotDraft): ApplicationLaunchOverride | null => (
  draft.kind === 'AGENT' ? buildAgentLaunchProfile(draft) : buildTeamLaunchProfile(draft)
)

/** JSON with sorted object keys, so two equal model settings compare equal whatever order their keys were set in. */
const stableJson = (value: unknown): string => JSON.stringify(value, (_key, entry: unknown) => (
  entry && typeof entry === 'object' && !Array.isArray(entry)
    ? Object.fromEntries(Object.entries(entry as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right)))
    : entry
))

/** Whether the draft would save something other than what is saved now. */
export const hasUnsavedDraftChanges = (
  view: ApplicationLaunchSlotView,
  draft: ApplicationSlotDraft | null | undefined,
): boolean => {
  if (!draft) {
    return false
  }
  return stableJson(buildLaunchProfile(draft)) !== stableJson(buildLaunchProfile(buildDraftFromView(view)))
}

/**
 * What the page keeps when it re-reads the agents' setup ("Check again", autobyteus-55): an entry the user has not
 * changed takes the new view and a draft built from it; an entry with unsaved changes keeps its view and draft, so the
 * edit and its Save stay as they were; an entry new in the response is added and one gone from it is dropped. The
 * response's order wins.
 */
export const adoptCheckedLaunchView = (input: {
  views: readonly ApplicationLaunchSlotView[]
  drafts: Readonly<Record<string, ApplicationSlotDraft>>
  next: readonly ApplicationLaunchSlotView[]
}): {
  views: ApplicationLaunchSlotView[]
  drafts: Record<string, ApplicationSlotDraft>
} => {
  const views: ApplicationLaunchSlotView[] = []
  const drafts: Record<string, ApplicationSlotDraft> = {}
  for (const nextView of input.next) {
    const slotKey = nextView.slot.slotKey
    const currentView = input.views.find((view) => view.slot.slotKey === slotKey)
    const currentDraft = input.drafts[slotKey]
    if (currentView && currentDraft && hasUnsavedDraftChanges(currentView, currentDraft)) {
      views.push(currentView)
      drafts[slotKey] = currentDraft
    } else {
      views.push(nextView)
      drafts[slotKey] = buildDraftFromView(nextView)
    }
  }
  return { views, drafts }
}
