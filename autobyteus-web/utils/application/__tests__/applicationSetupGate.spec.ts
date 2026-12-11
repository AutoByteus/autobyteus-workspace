import { describe, expect, it } from 'vitest'
import { buildLaunchSetupGateState, type ApplicationConfigurationGateInput } from '../applicationSetupGate'

const idle: ApplicationConfigurationGateInput = {
  loading: false, loadError: null, saving: false, saveError: null, dirty: false, blockingReason: null,
}

const gate = (configuration: Partial<ApplicationConfigurationGateInput>, overrides: Record<string, unknown> = {}) =>
  buildLaunchSetupGateState({
    loading: false,
    loadError: null,
    configurationViews: [],
    launchReadiness: { status: 'RUNNABLE', issues: [] },
    drafts: {},
    slotReadinessByKey: {},
    savingSlotKeys: [],
    saveErrors: {},
    configuration: { ...idle, ...configuration },
    notRunnableReason: null,
    t: (key: string) => key,
    ...overrides,
  } as never)

describe('buildLaunchSetupGateState with application configuration', () => {
  it('is unchanged for an application without configuration fields', () => {
    expect(gate({})).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })

  it('blocks while the configuration loads or saves', () => {
    expect(gate({ loading: true })).toMatchObject({ phase: 'loading', isLaunchReady: false })
    expect(gate({ saving: true })).toMatchObject({ phase: 'loading', isLaunchReady: false })
  })

  it('blocks with the load or save error of the configuration', () => {
    expect(gate({ loadError: 'cannot load' })).toEqual({ phase: 'error', isLaunchReady: false, blockingReason: 'cannot load' })
    expect(gate({ saveError: 'cannot save' })).toEqual({ phase: 'error', isLaunchReady: false, blockingReason: 'cannot save' })
  })

  it('blocks on unsaved configuration edits with the settings reason', () => {
    expect(gate({ dirty: true })).toEqual({
      phase: 'ready',
      isLaunchReady: false,
      blockingReason: 'applications.components.applications.ApplicationConfigurationSection.saveOrResetBeforeEntry',
    })
  })

  it('blocks with the first readiness issue of the saved configuration, before the launch readiness reason', () => {
    expect(gate({ blockingReason: 'Your name is required.' }, {
      launchReadiness: { status: 'BLOCKED', issues: [{ message: 'slot problem' }] },
    })).toEqual({ phase: 'ready', isLaunchReady: false, blockingReason: 'Your name is required.' })
  })

  it('still gates on the launch readiness when the configuration is ready', () => {
    expect(gate({}, { launchReadiness: { status: 'BLOCKED', issues: [{ message: 'slot problem' }] }, notRunnableReason: 'Can\'t run yet: the saved choice no longer works.' }))
      .toEqual({ phase: 'ready', isLaunchReady: false, blockingReason: 'Can\'t run yet: the saved choice no longer works.' })
  })
})

describe('buildLaunchSetupGateState when the application cannot run (autobyteus-55 REQ-003, AC-004)', () => {
  const notRunnable = { launchReadiness: { status: 'HOST_REQUIREMENT_MISSING', issues: [{ message: 'Codex App Server authentication is unavailable: no logged-in account.' }] } }

  it('gives the plain reason it is handed and never the server sentence', () => {
    const state = gate({}, { ...notRunnable, notRunnableReason: "Can't run yet: Codex App Server isn't signed in." })
    expect(state).toEqual({ phase: 'ready', isLaunchReady: false, blockingReason: "Can't run yet: Codex App Server isn't signed in." })
    expect(JSON.stringify(state)).not.toContain('no logged-in account')
  })

  it('has no sentence of its own to give when it has no plain reason: it waits', () => {
    expect(gate({}, notRunnable)).toEqual({
      phase: 'ready',
      isLaunchReady: false,
      blockingReason: 'applications.components.applications.ApplicationLaunchSetupPanel.waitingForLoadBeforeEntry',
    })
  })

  it('keeps 732\'s reasons first: unsaved agent changes, unsaved settings, then the settings reason, before the plain reason', () => {
    const reason = { ...notRunnable, notRunnableReason: "Can't run yet: x." }
    const views = [{ slot: { slotKey: 'a', defaultExecutionResourceRef: { source: 'bundle', kind: 'AGENT', localId: 'a' } }, resourceName: 'A', packageBaseline: null, savedOverride: null, savedOverrideState: 'ABSENT', effectiveConfiguration: null, issues: [], canResetToPackageDefaults: false, updatedAt: null }]
    expect(gate({ dirty: true }, reason).blockingReason).toContain('saveOrResetBeforeEntry')
    expect(gate({ blockingReason: 'Your name is required.' }, reason).blockingReason).toBe('Your name is required.')
    expect(gate({}, { ...reason, configurationViews: views, drafts: { a: { kind: 'AGENT', runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-sonnet', workspaceRootPath: '' } } }).blockingReason)
      .toContain('saveOrResetChangesBeforeEntry')
  })

  it('is ready when the application can run, whatever reason it was handed', () => {
    expect(gate({}, { notRunnableReason: 'stale' })).toEqual({ phase: 'ready', isLaunchReady: true, blockingReason: null })
  })
})
