import type {
  ApplicationLaunchSlotView,
  ApplicationResolvedLaunchBaselineLeaf,
} from '@autobyteus/application-sdk-contracts'
import type { RunMemberSettingChange, RunSettingsValues } from '~/types/runSettings/RunSettings'
import {
  applyRunChange,
  baselineValues,
  followTeamModelChange,
  profileValues,
} from '~/utils/application/applicationRunSettings'
import type {
  ApplicationSlotDraft,
  ApplicationTeamLaunchProfileDraft,
  ApplicationTeamMemberProfileDraft,
} from '~/utils/application/applicationLaunchProfile'

type TeamDefaults = ApplicationTeamLaunchProfileDraft['defaults']

/** The application's own values for a member of its team (matched by address and agent). */
export const teamMemberLeaf = (
  leaves: readonly ApplicationResolvedLaunchBaselineLeaf[],
  member: ApplicationTeamMemberProfileDraft,
): ApplicationResolvedLaunchBaselineLeaf | null => (
  leaves.find((leaf) => (leaf.memberAddress ?? '/') === member.memberAddress && leaf.agentDefinitionId === member.agentDefinitionId) ?? null
)

/** What a member runs with when only the team's values apply (the node's overlay): the team's on top of the member's own. */
export const teamMemberParent = (
  leaves: readonly ApplicationResolvedLaunchBaselineLeaf[],
  member: ApplicationTeamMemberProfileDraft,
  defaults: TeamDefaults,
): RunSettingsValues => profileValues(defaults, baselineValues(teamMemberLeaf(leaves, member)))

/** A team edit; members whose parent's model changes with it follow the team (W5). */
export const withTeamDefaults = (
  draft: ApplicationTeamLaunchProfileDraft,
  leaves: readonly ApplicationResolvedLaunchBaselineLeaf[],
  defaults: TeamDefaults,
): ApplicationTeamLaunchProfileDraft => ({
  ...draft,
  defaults,
  memberProfiles: followTeamModelChange(draft.memberProfiles, (member) => ({
    previous: teamMemberParent(leaves, member, draft.defaults),
    next: teamMemberParent(leaves, member, defaults),
  })),
})

/** An application agent's own values: its package baseline's one leaf (the desktop's agent editor and the phone). */
export const applicationAgentBaseline = (view: ApplicationLaunchSlotView): ApplicationResolvedLaunchBaselineLeaf | null => (
  view.packageBaseline?.leaves[0] ?? null
)

/** An application team's own values: the root team's baseline scope (the desktop's team editor and the phone). */
export const applicationTeamBaseline = (view: ApplicationLaunchSlotView) => {
  const baseline = view.packageBaseline
  if (baseline?.resourceKind !== 'AGENT_TEAM') return null
  return baseline.teamScopes.find((scope) => scope.teamAddress === '/') ?? baseline.teamScopes[0] ?? null
}

/**
 * An application agent or team as one scope (autobyteus-781, the phone's Configure): the agent itself, or the team's own
 * values (its members are set on the computer). `parent` is the application's own value; `values` what it runs with.
 */
export const applicationSlotScope = (view: ApplicationLaunchSlotView, draft: ApplicationSlotDraft): {
  parent: RunSettingsValues
  values: RunSettingsValues
  folder: string
} => {
  if (draft.kind === 'AGENT') {
    const parent = baselineValues(applicationAgentBaseline(view))
    return { parent, values: profileValues(draft, parent), folder: draft.workspaceRootPath }
  }
  const parent = baselineValues(applicationTeamBaseline(view))
  return { parent, values: profileValues(draft.defaults, parent), folder: draft.defaults.workspaceRootPath }
}

/** One Model or Thinking edit of the scope, by the desktop's rules (W1, W2; a team's members follow it, W5). */
export const applyApplicationSlotChange = (
  view: ApplicationLaunchSlotView,
  draft: ApplicationSlotDraft,
  change: RunMemberSettingChange,
): ApplicationSlotDraft => {
  const { parent } = applicationSlotScope(view, draft)
  if (draft.kind === 'AGENT') return applyRunChange(draft, parent, change)
  return withTeamDefaults(draft, view.packageBaseline?.leaves ?? [], applyRunChange(draft.defaults, parent, change))
}

/** The scope's folder: a path, or `''` for the application's own folder ("Default folder"). */
export const withApplicationSlotFolder = (draft: ApplicationSlotDraft, folder: string): ApplicationSlotDraft => (
  draft.kind === 'AGENT'
    ? { ...draft, workspaceRootPath: folder }
    : { ...draft, defaults: { ...draft.defaults, workspaceRootPath: folder } }
)
