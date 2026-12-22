import type { RunMemberSettingReset } from '~/types/runSettings/RunSettings'
import { resetMemberOverride, resolveMemberSettings, type MemberOverrideDeps } from '~/utils/runSettings/memberOverrides'
import type { ExistingAgentRunSelection } from '~/types/agent/ExistingRunModelConfigDraft'
import type {
  AgentLaunchConfigurationDto,
  TeamRunExecutionTreeDto,
} from '@autobyteus/team-stream-contracts'
import { existingAgentRunSelectionsEqual as equal, cloneExistingAgentRunSelection } from './existingAgentModelConfigDraft'
import {
  createExistingHierarchicalModelConfigDraft,
  planExistingHierarchicalModelConfigPatches,
  updateExistingHierarchicalScopeModelConfig,
  type ExistingHierarchicalModelConfigDraft,
  type ExistingHierarchicalModelConfigPatch,
  type ExistingHierarchicalModelConfigScope,
} from './existingHierarchicalModelConfigDraft'

export type ExistingTeamModelConfigScopeKind = 'CONFIGURED_TEAM' | 'CONFIGURED_AGENT'

export type ExistingTeamModelConfigScope = ExistingHierarchicalModelConfigScope<ExistingTeamModelConfigScopeKind>
export type ExistingTeamModelConfigDraft = ExistingHierarchicalModelConfigDraft<ExistingTeamModelConfigScopeKind>
export type ExistingTeamModelConfigPatch = ExistingHierarchicalModelConfigPatch<ExistingTeamModelConfigScopeKind>

type Selection = ExistingAgentRunSelection
const fromDto = (launch: AgentLaunchConfigurationDto): Selection => ({
  runtimeKind: launch.runtime_kind, llmModelIdentifier: launch.llm_model_identifier, llmConfig: launch.llm_config ?? null,
})

/** A saved difference is a customization, not a permanent opt-out from the next Team change. */
export const teamDraftFromLaunches = (team: Selection, members: readonly { address: string; selection: Selection }[]): ExistingTeamModelConfigDraft =>
  createExistingHierarchicalModelConfigDraft<ExistingTeamModelConfigScopeKind>([
    { scopeKind: 'CONFIGURED_TEAM', address: '/', parentAddress: null, originalSelection: team, linkedToParentAtDraftStart: false },
    ...members.map(({ address, selection }) => ({ scopeKind: 'CONFIGURED_AGENT' as const, address, parentAddress: '/',
      originalSelection: selection, linkedToParentAtDraftStart: true })),
  ])

export const createExistingTeamModelConfigDraft = ({ root_team: team }: TeamRunExecutionTreeDto): ExistingTeamModelConfigDraft =>
  teamDraftFromLaunches(fromDto(team.default_launch_configuration),
    team.members.map(member => ({ address: member.address, selection: fromDto(member.launch_configuration) })))

export const updateExistingTeamScopeModelConfig = (
  draft: ExistingTeamModelConfigDraft,
  address: string,
  selection: ExistingAgentRunSelection,
  directlyEdited = true,
): ExistingTeamModelConfigDraft => {
  const next = updateExistingHierarchicalScopeModelConfig(draft, address, selection, directlyEdited)
  if (address !== '/' || !equal(selection, draft.scopesByAddress['/']!.originalSelection)) return next
  // Undoing a Team edit should not leave inherited changes on previously customized members.
  return { ...next, scopesByAddress: Object.fromEntries(Object.entries(next.scopesByAddress).map(([key, scope]) =>
    [key, key !== '/' && scope.directlyEdited ? scope : { ...scope, directlyEdited: false, draftSelection: scope.originalSelection }])) }
}

export const resetMemberToTeam = (draft: ExistingTeamModelConfigDraft, address: string, reset: RunMemberSettingReset,
  deps: Pick<MemberOverrideDeps, 'schemaFor'>): ExistingTeamModelConfigDraft => {
  const member = draft.scopesByAddress[address]!
  const parent = { ...draft.scopesByAddress['/']!.draftSelection, autoExecuteTools: false }
  const override = resetMemberOverride(member.draftSelection, parent, reset, deps)
  const { runtimeKind, llmModelIdentifier, llmConfig } = resolveMemberSettings(parent, override)
  const draftSelection = cloneExistingAgentRunSelection({ runtimeKind, llmModelIdentifier, llmConfig })
  return { ...draft, scopesByAddress: { ...draft.scopesByAddress,
    [address]: { ...member, draftSelection, directlyEdited: !equal(parent, draftSelection) } } }
}

export const teamChangeConfirmation = (draft: ExistingTeamModelConfigDraft) => {
  const { draftSelection: setting, originalSelection: before } = draft.scopesByAddress['/']!
  if (equal(setting, before)) return null
  const kept: string[] = []
  const overridden: { address: string; selection: Selection }[] = []
  for (const member of Object.values(draft.scopesByAddress)) {
    if (member.address === '/') continue
    if (!equal(setting, member.draftSelection)) kept.push(member.address)
    else if (!equal(before, member.originalSelection) && !equal(setting, member.originalSelection)) {
      overridden.push({ address: member.address, selection: member.originalSelection })
    }
  }
  return overridden.length ? { setting, overridden, kept } : null
}

export const planExistingTeamModelConfigPatches = (
  draft: ExistingTeamModelConfigDraft,
): ExistingTeamModelConfigPatch[] => planExistingHierarchicalModelConfigPatches(draft)
