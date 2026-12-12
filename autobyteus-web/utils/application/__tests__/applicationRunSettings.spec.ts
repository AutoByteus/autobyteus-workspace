import { describe, expect, it } from 'vitest'
import {
  APPLICATION_RUN_FIELDS,
  applyRunChange,
  applyRunReset,
  baselineValues,
  followParent,
  followTeamModelChange,
  hasOwnRunFields,
  profileValues,
  runValues,
  type ApplicationRunProfile,
} from '../applicationRunSettings'
import { buildLaunchProfile, type ApplicationTeamLaunchProfileDraft, type ApplicationTeamMemberProfileDraft } from '../applicationLaunchProfile'

/**
 * autobyteus-774 design rules W1–W6 (Shape Guidance) and Design Walk (a)–(c): how one card edit becomes a scope's saved
 * fields, read the way the node's overlay reads them (`application-launch-override-overlay.ts`).
 */

const RUNTIME = 'codex_app_server'
const LUNA = 'gpt-5.6-luna'
const SOL = 'gpt-5.6-sol'
const TERRA = 'gpt-5.6-terra'
const HIGH = { reasoning_effort: 'high' }
const LOW = { reasoning_effort: 'low' }

const none = (): ApplicationRunProfile => ({ runtimeKind: '', llmModelIdentifier: '' })
const own = (llmModelIdentifier: string, llmConfig?: Record<string, unknown> | null): ApplicationRunProfile => ({
  runtimeKind: RUNTIME, llmModelIdentifier, ...(llmConfig === undefined ? {} : { llmConfig }),
})
const parentOn = (model: string, llmConfig: Record<string, unknown> | null = null) => runValues(RUNTIME, model, llmConfig)

describe('applicationRunSettings: reading a scope', () => {
  it('offers Model and Thinking on every row, and no Tool approval', () => {
    expect(APPLICATION_RUN_FIELDS).toEqual(['model', 'thinking'])
  })

  it('reads the application\'s own values from a leaf or a team scope, blank when there are none', () => {
    expect(baselineValues({ runtimeKind: RUNTIME, llmModelIdentifier: ` ${LUNA} `, llmConfig: LOW } as never)).toMatchObject({ runtimeKind: RUNTIME, llmModelIdentifier: LUNA, llmConfig: LOW })
    expect(baselineValues(null)).toMatchObject({ runtimeKind: '', llmModelIdentifier: '', llmConfig: null })
  })

  it('follows the parent with no own fields; an own model without own settings runs with the model\'s defaults', () => {
    expect(profileValues(none(), parentOn(LUNA, LOW))).toMatchObject({ llmModelIdentifier: LUNA, llmConfig: LOW })
    expect(profileValues(own(SOL), parentOn(LUNA, LOW))).toMatchObject({ llmModelIdentifier: SOL, llmConfig: null })
    expect(profileValues(own(SOL, HIGH), parentOn(LUNA, LOW))).toMatchObject({ llmModelIdentifier: SOL, llmConfig: HIGH })
    // An own `llmConfig: null` is an own choice ("the model's defaults"), not "the parent's".
    expect(profileValues({ ...none(), llmConfig: null }, parentOn(LUNA, LOW)).llmConfig).toBeNull()
  })

  it('counts a scope as setting something when it has an own runtime, model or llmConfig (W6)', () => {
    expect(hasOwnRunFields(none())).toBe(false)
    expect(hasOwnRunFields(own(SOL))).toBe(true)
    expect(hasOwnRunFields({ ...none(), llmConfig: null })).toBe(true)
    expect(followParent({ ...own(SOL, HIGH), memberAddress: '/writer' })).toEqual({ runtimeKind: '', llmModelIdentifier: '', memberAddress: '/writer' })
  })
})

describe('applicationRunSettings: card edits', () => {
  it('W1: a Model choice saves the runtime and model and drops the model settings; the parent\'s model follows again', () => {
    expect(applyRunChange(own(SOL, HIGH), parentOn(LUNA), { field: 'model', choice: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus' } }))
      .toEqual({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus' })
    expect(applyRunChange(own(SOL, HIGH), parentOn(LUNA), { field: 'model', choice: { runtimeKind: RUNTIME, llmModelIdentifier: LUNA } }))
      .toEqual(none())
  })

  it('W2: a Thinking change is saved with the scope\'s runtime and model; back to the parent\'s settings, it follows', () => {
    expect(applyRunChange(none(), parentOn(LUNA, LOW), { field: 'thinking', llmConfig: HIGH })).toEqual(own(LUNA, HIGH))
    expect(applyRunChange(own(SOL), parentOn(LUNA), { field: 'thinking', llmConfig: HIGH })).toEqual(own(SOL, HIGH))
    expect(applyRunChange(own(LUNA, HIGH), parentOn(LUNA, LOW), { field: 'thinking', llmConfig: { ...LOW } })).toEqual(none())
    // On a model of its own, settings equal to the parent's still stay with that model.
    expect(applyRunChange(own(SOL, HIGH), parentOn(LUNA, LOW), { field: 'thinking', llmConfig: LOW })).toEqual(own(SOL, LOW))
  })

  it('ignores an approval or workspace change: an application profile has neither', () => {
    const profile = own(SOL)
    expect(applyRunChange(profile, parentOn(LUNA), { field: 'approval', value: true })).toBe(profile)
  })

  it('W3: Reset of Model or of everything follows the parent', () => {
    expect(applyRunReset(own(SOL, HIGH), parentOn(LUNA), { field: 'model' }, null)).toEqual(none())
    expect(applyRunReset(own(SOL, HIGH), parentOn(LUNA), { field: 'all' }, null)).toEqual(none())
  })

  it('W3: Reset of Thinking takes the parent\'s settings, then W2 (on the parent\'s model it follows; on its own it stays with it)', () => {
    expect(applyRunReset(own(LUNA, HIGH), parentOn(LUNA, LOW), { field: 'thinking' }, null)).toEqual(none())
    expect(applyRunReset(own(SOL, HIGH), parentOn(LUNA, LOW), { field: 'thinking' }, null)).toEqual(own(SOL, LOW))
  })

  it('W3: Reset of Thinking keeps the scope\'s other model settings (Fast mode)', () => {
    const schema = {
      reasoning_effort: { type: 'string', enum: ['low', 'medium', 'high'] },
      service_tier: { type: 'string', enum: ['fast'], title: 'Fast mode' },
    } as never
    expect(applyRunReset(own(LUNA, { ...HIGH, service_tier: 'fast' }), parentOn(LUNA, LOW), { field: 'thinking' }, schema))
      .toEqual(own(LUNA, { ...LOW, service_tier: 'fast' }))
  })

  it('W3: Reset of one other model setting takes the parent\'s value for that key only', () => {
    const parent = parentOn(LUNA, { reasoning_effort: 'low', verbosity: 'low' })
    expect(applyRunReset(own(LUNA, { reasoning_effort: 'high', verbosity: 'high' }), parent, { field: 'option', key: 'verbosity' }, null))
      .toEqual(own(LUNA, { reasoning_effort: 'high', verbosity: 'low' }))
    expect(applyRunReset(own(LUNA, { reasoning_effort: 'low', verbosity: 'high' }), parent, { field: 'option', key: 'verbosity' }, null)).toEqual(none())
  })
})

describe('applicationRunSettings: W5, members follow a team model change', () => {
  const parents = (previous: string, next: string) => () => ({ previous: parentOn(previous), next: parentOn(next) })

  it('a member that saves nothing, or saves the model it followed, follows the new model; Thinking for the old one goes with it', () => {
    expect(followTeamModelChange([none(), own(LUNA, HIGH), { ...none(), llmConfig: HIGH }], parents(LUNA, SOL)))
      .toEqual([none(), none(), none()])
  })

  it('a member on a model of its own keeps everything', () => {
    expect(followTeamModelChange([own(TERRA, HIGH)], parents(LUNA, SOL))).toEqual([own(TERRA, HIGH)])
  })

  it('nothing changes when the member\'s parent keeps its model (a team Thinking change)', () => {
    const member = own(LUNA, HIGH)
    expect(followTeamModelChange([member], parents(LUNA, LUNA))[0]).toBe(member)
  })
})

describe('Design Walk (a)–(c) as the saved launchOverride', () => {
  type Member = ApplicationTeamMemberProfileDraft
  const member = (name: string, fields: Partial<Member> = {}): Member => ({
    memberAddress: `/${name}`, displayName: name, agentDefinitionId: `bundle-agent__${name}`, runtimeKind: '', llmModelIdentifier: '', ...fields,
  })
  const team = (defaults: Partial<ApplicationTeamLaunchProfileDraft['defaults']>, members: Member[]): ApplicationTeamLaunchProfileDraft => ({
    kind: 'AGENT_TEAM', defaults: { runtimeKind: '', llmModelIdentifier: '', workspaceRootPath: '', ...defaults }, memberProfiles: members,
  })
  /** The app's team: every member on `model`; a member's parent is the team's own values on top of its leaf. */
  const memberParent = (defaults: ApplicationRunProfile, model: string) => profileValues(defaults, parentOn(model))
  const teamModel = (draft: ApplicationTeamLaunchProfileDraft, appModel: string, choice: string) => {
    const defaults = applyRunChange(draft.defaults, parentOn(appModel), { field: 'model', choice: { runtimeKind: RUNTIME, llmModelIdentifier: choice } })
    return team(defaults, followTeamModelChange(draft.memberProfiles, () => ({ previous: memberParent(draft.defaults, appModel), next: memberParent(defaults, appModel) })))
  }

  it('(a) Thinking High on /writer, then team model SOL: only the team is saved', () => {
    let draft = team({}, [member('researcher'), member('writer')])
    const writer = applyRunChange(draft.memberProfiles[1]!, memberParent(draft.defaults, LUNA), { field: 'thinking', llmConfig: HIGH })
    expect(writer).toMatchObject({ runtimeKind: RUNTIME, llmModelIdentifier: LUNA, llmConfig: HIGH })
    draft = teamModel(team({}, [draft.memberProfiles[0]!, writer]), LUNA, SOL)
    expect(buildLaunchProfile(draft)).toEqual({ kind: 'AGENT_TEAM', defaults: { llmModelIdentifier: SOL, runtimeKind: RUNTIME }, memberProfiles: [] })
  })

  it('(b) the same with /writer\'s Thinking already saved and reopened', () => {
    const saved = team({}, [member('researcher'), member('writer', { runtimeKind: RUNTIME, llmModelIdentifier: LUNA, llmConfig: HIGH })])
    expect(buildLaunchProfile(teamModel(saved, LUNA, SOL))).toEqual({ kind: 'AGENT_TEAM', defaults: { llmModelIdentifier: SOL, runtimeKind: RUNTIME }, memberProfiles: [] })
  })

  it('(c) after an update moves the app to TERRA, /writer keeps LUNA with High; Reset follows TERRA with its defaults', () => {
    const saved = member('writer', { runtimeKind: RUNTIME, llmModelIdentifier: LUNA, llmConfig: HIGH })
    const parent = memberParent(none(), TERRA)
    expect(profileValues(saved, parent)).toMatchObject({ llmModelIdentifier: LUNA, llmConfig: HIGH })
    const reset = applyRunReset(saved, parent, { field: 'model' }, null)
    expect(profileValues(reset, parent)).toMatchObject({ llmModelIdentifier: TERRA, llmConfig: null })
    expect(buildLaunchProfile(team({}, [reset]))).toBeNull()
  })
})
