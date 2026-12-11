import { describe, expect, it } from 'vitest'
import { parseApplicationConfigurationFields, type ApplicationConfigurationView } from '@autobyteus/application-sdk-contracts'
import { applicationSetupFixPlace, buildApplicationLaunchReadinessReading } from '~/utils/application/applicationLaunchReadiness'

const t = (key: string, params?: Record<string, string | number>) => (params ? `${key}:${JSON.stringify(params)}` : key)
const fields = parseApplicationConfigurationFields([
  { key: 'disclosureName', label: 'Your name', kind: 'text', required: true },
  { key: 'apiKey', label: 'API key', kind: 'secret', required: true },
  { key: 'optionalKey', label: 'Optional key', kind: 'secret' },
])
const configurationView = (input: { name: string | null; apiKey: 'SET' | 'NOT_SET' | 'UNAVAILABLE' }): ApplicationConfigurationView => ({
  fields: fields.map((field) => ({
    field,
    state: field.kind === 'secret'
      ? { kind: 'SECRET' as const, secretState: field.key === 'apiKey' ? input.apiKey : 'NOT_SET' as const }
      : input.name === null
        ? { kind: 'VALUE' as const, source: 'NONE' as const, value: null, issue: null }
        : { kind: 'VALUE' as const, source: 'SAVED' as const, value: input.name, issue: null },
  })),
  readiness: input.name === null
    ? { status: 'INCOMPLETE', issues: [{ fieldKey: 'disclosureName', code: 'REQUIRED_MISSING', message: 'Your name is required.' }] }
    : { status: 'READY', issues: [] },
})
const runnable = { slots: [], readiness: { status: 'RUNNABLE', issues: [] } } as never

// autobyteus-781 (AR-016): the reading of the saved setup only, and where it is finished.
describe('applicationLaunchReadiness', () => {
  it('a complete saved setup can be entered', () => {
    const reading = buildApplicationLaunchReadinessReading({ configurationView: configurationView({ name: 'Ryan', apiKey: 'SET' }), launchView: runnable, appName: 'Brief', t })
    expect(reading).toEqual({ isLaunchReady: true, blockingReason: null, notice: null, requiredSecretMissing: false })
  })

  it('a missing plain setting is finished on the phone; a missing or unreadable required key on the computer', () => {
    const plain = buildApplicationLaunchReadinessReading({ configurationView: configurationView({ name: null, apiKey: 'SET' }), launchView: runnable, appName: 'Brief', nodeName: 'Office Mac', t })
    expect(plain.isLaunchReady).toBe(false)
    expect(plain.blockingReason).toBe('Your name is required.')
    expect(applicationSetupFixPlace(plain)).toBe('phone')
    for (const apiKey of ['NOT_SET', 'UNAVAILABLE'] as const) {
      const key = buildApplicationLaunchReadinessReading({ configurationView: configurationView({ name: 'Ryan', apiKey }), launchView: runnable, appName: 'Brief', t })
      expect(key.requiredSecretMissing).toBe(true)
      expect(applicationSetupFixPlace(key)).toBe('computer')
    }
  })
})
