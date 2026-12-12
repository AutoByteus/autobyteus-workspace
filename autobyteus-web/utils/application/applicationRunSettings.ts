import type {
  ApplicationResolvedLaunchBaselineLeaf,
  ApplicationResolvedTeamLaunchBaselineScope,
} from '@autobyteus/application-sdk-contracts'
import type { RunMemberSettingChange, RunMemberSettingReset, RunSettingField, RunSettingsValues } from '~/types/runSettings/RunSettings'
import type { UiModelConfigSchema } from '~/utils/llmConfigSchema'
import { applyModelOption, onlyModelOptions, withoutModelOptions } from '~/utils/runSettings/modelOptions'
import { modelConfigsEqual } from '~/utils/teamRunConfigUtils'

/**
 * autobyteus-774 (REQ-010, REQ-013, REQ-015): an application's saved run settings edited with the run settings card.
 *
 * A *scope* is the application's agent, its team, or one member of its team. Its *parent* is where its values come from
 * when it sets none: the application's own values for the agent and the team; for a member, what it runs with when only
 * the team's saved values apply. A scope saves `runtimeKind`, `llmModelIdentifier` and `llmConfig`; a blank runtime and
 * model and an absent `llmConfig` mean "the parent's", read the way the node's overlay reads them
 * (`application-launch-override-overlay.ts`): an own runtime or model without an own `llmConfig` runs with the model's
 * defaults.
 *
 * The rules (design W1–W6): a Model choice saves the runtime and model and starts from the model's defaults (W1);
 * a Thinking or option change saves the config together with the scope's runtime and model, so the settings stay with
 * their model after an application update (W2); Reset clears the three, or recomputes the config (W3); a scope whose
 * values equal its parent's reads as following, because the card compares values (W4); members on the team's previous
 * model follow a team model change (W5); only members with an own field are saved (W6, `hasOwnRunFields`).
 * No tool approval: an application profile has no such field.
 */
export type ApplicationRunProfile = {
  runtimeKind: string
  llmModelIdentifier: string
  /** Present: this scope's own model settings. Absent: the parent's (or the model's defaults with an own model). */
  llmConfig?: Record<string, unknown> | null
}

/** Every row for every application's agent, team and member (REQ-013): Model, and Thinking with the model's other settings. */
export const APPLICATION_RUN_FIELDS: readonly RunSettingField[] = ['model', 'thinking']

export const runValues = (
  runtimeKind: string,
  llmModelIdentifier: string,
  llmConfig: Record<string, unknown> | null,
): RunSettingsValues => ({ workspace: null, runtimeKind, llmModelIdentifier, llmConfig, autoExecuteTools: false })

/** The application's own values of its agent, of a member, or of its team. */
export const baselineValues = (
  baseline: ApplicationResolvedLaunchBaselineLeaf | ApplicationResolvedTeamLaunchBaselineScope | null | undefined,
): RunSettingsValues => runValues(
  baseline?.runtimeKind?.trim() ?? '',
  baseline?.llmModelIdentifier?.trim() ?? '',
  (baseline?.llmConfig as Record<string, unknown> | null | undefined) ?? null,
)

const hasOwnConfig = (profile: ApplicationRunProfile): boolean => Object.prototype.hasOwnProperty.call(profile, 'llmConfig')
const ownsModel = (profile: ApplicationRunProfile): boolean => Boolean(profile.runtimeKind.trim() || profile.llmModelIdentifier.trim())

/** The scope sets something itself (W6: only such members are saved). */
export const hasOwnRunFields = (profile: ApplicationRunProfile): boolean => ownsModel(profile) || hasOwnConfig(profile)

/** What a scope runs with on top of its parent. */
export const profileValues = (profile: ApplicationRunProfile, parent: RunSettingsValues): RunSettingsValues => runValues(
  profile.runtimeKind.trim() || parent.runtimeKind,
  profile.llmModelIdentifier.trim() || parent.llmModelIdentifier,
  hasOwnConfig(profile) ? (profile.llmConfig ?? null) : ownsModel(profile) ? null : parent.llmConfig,
)

const sameModel = (left: RunSettingsValues, right: RunSettingsValues): boolean =>
  left.runtimeKind === right.runtimeKind && left.llmModelIdentifier === right.llmModelIdentifier

/** The scope follows its parent again: none of the three fields. */
export const followParent = <T extends ApplicationRunProfile>(profile: T): T => {
  const next: T = { ...profile, runtimeKind: '', llmModelIdentifier: '' }
  delete next.llmConfig
  return next
}

/** W2: a new model config, saved with the scope's runtime and model; equal to the parent's on the parent's model, it follows. */
const withConfig = <T extends ApplicationRunProfile>(
  profile: T,
  parent: RunSettingsValues,
  llmConfig: Record<string, unknown> | null,
): T => {
  const current = profileValues(profile, parent)
  if (sameModel(current, parent) && modelConfigsEqual(llmConfig, parent.llmConfig)) return followParent(profile)
  return { ...profile, runtimeKind: current.runtimeKind, llmModelIdentifier: current.llmModelIdentifier, llmConfig }
}

/** One card edit as the scope's new fields (W1, W2). */
export const applyRunChange = <T extends ApplicationRunProfile>(
  profile: T,
  parent: RunSettingsValues,
  change: RunMemberSettingChange,
): T => {
  if (change.field === 'model') {
    const choice = runValues(change.choice.runtimeKind, change.choice.llmModelIdentifier, null)
    if (sameModel(choice, parent)) return followParent(profile)
    const next: T = { ...profile, runtimeKind: choice.runtimeKind, llmModelIdentifier: choice.llmModelIdentifier }
    delete next.llmConfig
    return next
  }
  if (change.field === 'thinking') return withConfig(profile, parent, change.llmConfig)
  return profile
}

/** Reset a row, one other model setting, or everything (W3). */
export const applyRunReset = <T extends ApplicationRunProfile>(
  profile: T,
  parent: RunSettingsValues,
  reset: RunMemberSettingReset,
  schema: UiModelConfigSchema | null,
): T => {
  if (reset.field === 'model' || reset.field === 'all') return followParent(profile)
  const current = profileValues(profile, parent).llmConfig
  let config: Record<string, unknown> | null = current
  if (reset.field === 'thinking') {
    config = { ...(withoutModelOptions(schema, parent.llmConfig) ?? {}), ...(onlyModelOptions(schema, current) ?? {}) }
  } else if (reset.field === 'option') {
    config = applyModelOption(current, reset.key, parent.llmConfig?.[reset.key])
  } else {
    return profile
  }
  return withConfig(profile, parent, config && Object.keys(config).length > 0 ? config : null)
}

/**
 * W5: the team's values changed in the draft. A member whose parent's model changed with them follows the team again
 * when it saves no model, or when its model is the one it followed (its parent's before the change), so Thinking chosen
 * for the old model goes with it. A member on a model of its own, or whose parent's model is unchanged (a team Thinking
 * change), keeps everything.
 */
export const followTeamModelChange = <T extends ApplicationRunProfile>(
  members: readonly T[],
  parentsOf: (member: T) => { previous: RunSettingsValues; next: RunSettingsValues },
): T[] => members.map((member) => {
  if (!hasOwnRunFields(member)) return member
  const { previous, next } = parentsOf(member)
  if (sameModel(previous, next)) return member
  if (!ownsModel(member) || sameModel(profileValues(member, previous), previous)) return followParent(member)
  return member
})
