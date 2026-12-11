import { describe, expect, it } from 'vitest'
import type { ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts'
import { buildDraftFromView, type ApplicationTeamLaunchProfileDraft } from '~/utils/application/applicationLaunchProfile'
import { applicationSlotScope, applyApplicationSlotChange, withApplicationSlotFolder } from '~/utils/application/applicationSlotScope'

const provenance = { runtimeKind: null, llmModelIdentifier: null, llmConfig: null }
const leaf = (name: string, model = 'gpt-5.6-luna') => ({
  memberAddress: `/${name}`, displayName: name, agentDefinitionId: `bundle-${name}`, runtimeKind: 'codex_app_server', llmModelIdentifier: model, llmConfig: null, provenance,
})
const agentView = {
  slot: { slotKey: 'writer', defaultExecutionResourceRef: { source: 'bundle', kind: 'AGENT', localId: 'writer' } },
  resourceName: 'Writer',
  packageBaseline: {
    slotKey: 'writer', executionResourceRef: { source: 'bundle', kind: 'AGENT', localId: 'writer' }, resourceDefinitionId: 'bundle-writer', resourceKind: 'AGENT',
    leaves: [{ ...leaf('writer'), memberAddress: null }], teamScopes: [],
  },
  savedOverride: null, savedOverrideState: 'ABSENT', effectiveConfiguration: null, issues: [], canResetToPackageDefaults: false, updatedAt: null,
} as unknown as ApplicationLaunchSlotView
const teamView = {
  ...agentView,
  slot: { slotKey: 'team', defaultExecutionResourceRef: { source: 'bundle', kind: 'AGENT_TEAM', localId: 'team' } },
  packageBaseline: {
    slotKey: 'team', executionResourceRef: { source: 'bundle', kind: 'AGENT_TEAM', localId: 'team' }, resourceDefinitionId: 'bundle-team', resourceKind: 'AGENT_TEAM',
    leaves: [leaf('researcher'), leaf('writer', 'gpt-5.6-sol')],
    teamScopes: [{ teamAddress: '/', displayName: 'Team', teamDefinitionId: 'bundle-team', runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna', llmConfig: null, provenance }],
  },
} as unknown as ApplicationLaunchSlotView

// autobyteus-781: the phone's Configure edits an agent, or a team's own values, by the desktop's rules.
describe('applicationSlotScope', () => {
  it('an agent runs with the application\'s values until it sets its own; a model choice saves runtime and model (W1)', () => {
    const draft = buildDraftFromView(agentView)
    expect(applicationSlotScope(agentView, draft).values).toMatchObject({ runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna' })
    const next = applyApplicationSlotChange(agentView, draft, { field: 'model', choice: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet-5' } })
    expect(next).toMatchObject({ kind: 'AGENT', runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet-5' })
    // Choosing the application's own model again follows it.
    expect(applyApplicationSlotChange(agentView, next, { field: 'model', choice: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna' } }))
      .toMatchObject({ runtimeKind: '', llmModelIdentifier: '' })
  })

  it('a team\'s model change carries the members that followed it (W5) and keeps a member on its own model', () => {
    const draft = buildDraftFromView(teamView) as ApplicationTeamLaunchProfileDraft
    const next = applyApplicationSlotChange(teamView, draft, { field: 'model', choice: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet-5' } }) as ApplicationTeamLaunchProfileDraft
    expect(next.defaults).toMatchObject({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet-5' })
    expect(applicationSlotScope(teamView, next).values.llmModelIdentifier).toBe('claude-sonnet-5')
    expect(next.memberProfiles.map((member) => member.memberAddress)).toEqual(draft.memberProfiles.map((member) => member.memberAddress))
  })

  it('the folder is a path, or "" for the application\'s own folder', () => {
    const agent = withApplicationSlotFolder(buildDraftFromView(agentView), '/Users/you/plans')
    expect(applicationSlotScope(agentView, agent).folder).toBe('/Users/you/plans')
    const team = withApplicationSlotFolder(buildDraftFromView(teamView), '')
    expect(applicationSlotScope(teamView, team).folder).toBe('')
  })
})
