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
    expect(gate({}, { launchReadiness: { status: 'BLOCKED', issues: [{ message: 'slot problem' }] } }))
      .toEqual({ phase: 'ready', isLaunchReady: false, blockingReason: 'slot problem' })
  })
})
