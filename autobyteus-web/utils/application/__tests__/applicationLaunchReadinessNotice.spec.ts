import { describe, expect, it } from 'vitest'
import type { ApplicationLaunchIssue, ApplicationLaunchReadiness, ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts'
import { buildLaunchReadinessNotice } from '../applicationLaunchReadinessNotice'
import { tEn } from '~/test-support/applicationSetupFixtures'

const slotView = (slotKey: string, name: string, choosable = true): ApplicationLaunchSlotView => ({
  slot: {
    slotKey, name, description: '', required: true,
    allowedExecutionResourceKinds: ['AGENT_TEAM'],
    supportedLaunchConfig: choosable ? { AGENT_TEAM: { runtimeKind: true, llmModelIdentifier: true } } : {},
  },
} as unknown as ApplicationLaunchSlotView)

const issue = (overrides: Partial<ApplicationLaunchIssue>): ApplicationLaunchIssue => ({
  severity: 'blocking',
  scope: 'HOST_CAPABILITY',
  code: 'RUNTIME_AUTHENTICATION_UNAVAILABLE',
  slotKey: 'team',
  memberAddress: null,
  message: 'Codex App Server authentication is unavailable: no logged-in account.',
  ...overrides,
} as ApplicationLaunchIssue)

const notice = (issues: ApplicationLaunchIssue[], views = [slotView('team', 'Brief Studio team')]) =>
  buildLaunchReadinessNotice({
    readiness: { status: 'HOST_REQUIREMENT_MISSING', issues } as ApplicationLaunchReadiness,
    views,
    appName: 'Brief Studio',
    t: tEn,
  })

const signedOut = (runtimeKind: string, memberAddress: string | null = null) =>
  issue({ memberAddress, cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind } })

describe('buildLaunchReadinessNotice (autobyteus-55 REQ-004, REQ-005)', () => {
  it('has no notice when the application can run, or before anything is read', () => {
    expect(buildLaunchReadinessNotice({ readiness: { status: 'RUNNABLE', issues: [] }, views: [], appName: 'A', t: tEn })).toBeNull()
    expect(buildLaunchReadinessNotice({ readiness: null, views: [], appName: 'A', t: tEn })).toBeNull()
  })

  it("says it once when three members share a problem: Brief Studio, Codex signed out (AC-005)", () => {
    const result = notice(['/', '/researcher', '/writer'].map((address) => signedOut('codex_app_server', address)))!
    expect(result.title).toBe("Brief Studio can't run yet")
    expect(result.problems).toEqual([{ kind: 'SIGN_IN', text: "Brief Studio is set to use Codex App Server, which isn't signed in on this computer." }])
    expect(result.effect).toBe("Until this is fixed, Brief Studio can't start its agents, so you can't enter it yet.")
    expect(result.entryReason).toBe("Can't run yet: Codex App Server isn't signed in.")
  })

  it('lists the fixes easiest first: choose another, then the sign-in for the runtime with its command', () => {
    const result = notice([signedOut('codex_app_server')])!
    expect(result.fixes).toEqual([
      {
        kind: 'CHOOSE',
        text: 'Choose another runtime or model below (for example Claude, a model with an API key, or a local model), then press Save.',
      },
      { kind: 'SIGN_IN', runtimeKind: 'codex_app_server', runtimeName: 'Codex App Server', command: 'codex login' },
    ])
  })

  it('names the slot in the choose fix only when the application has two or more (the page shows slot names then)', () => {
    const views = [slotView('lead', 'Lead finder'), slotView('writer', 'Brief writer'), slotView('fixed', 'Fixed part', false)]
    const result = notice([signedOut('codex_app_server'), issue({ slotKey: 'writer', cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } }), issue({ slotKey: 'fixed', cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })], views)!
    expect(result.fixes[0]).toEqual({
      kind: 'CHOOSE',
      text: 'Choose another runtime or model for Brief writer below (for example Claude, a model with an API key, or a local model), then press Save.',
    })
    const both = notice([issue({ slotKey: 'lead', cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } }), issue({ slotKey: 'writer', cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } })], views)!
    expect(both.fixes[0]).toMatchObject({ kind: 'CHOOSE', text: expect.stringContaining('for Lead finder, Brief writer below') })
  })

  it('offers the command for a runtime signed in from its command line', () => {
    const result = notice([signedOut('claude_agent_sdk')])!
    expect(result.fixes.at(-1)).toEqual({ kind: 'SIGN_IN', runtimeKind: 'claude_agent_sdk', runtimeName: 'Claude Agent SDK', command: 'claude auth login' })
    expect(result.problems[0]!.text).toContain('Claude Agent SDK')
  })

  it('offers no "choose another" fix when the slot lets the user choose nothing', () => {
    const result = notice([signedOut('codex_app_server')], [slotView('team', 'Brief Studio team', false)])!
    expect(result.fixes.map((fix) => fix.kind)).toEqual(['SIGN_IN'])
  })

  it('names the provider whose key is missing and links to API Keys', () => {
    const result = notice([issue({ cause: { kind: 'API_KEY_REQUIRED', runtimeKind: 'autobyteus', providerName: 'OpenAI' } })])!
    expect(result.problems).toEqual([{ kind: 'KEY_PROVIDER', text: 'Brief Studio is set to use a model from OpenAI, and no OpenAI API key is saved in AutoByteus.' }])
    expect(result.entryReason).toBe("Can't run yet: an API key is missing.")
    expect(result.fixes.at(-1)).toEqual({
      kind: 'API_KEY', before: 'Or save the OpenAI API key in ', link: 'Settings → API Keys', after: ', then press Check again.', to: '/settings?section=api-keys',
    })
  })

  it('names the runtime when the key belongs to the runtime itself', () => {
    const result = notice([issue({ cause: { kind: 'API_KEY_REQUIRED', runtimeKind: 'deepseek_harness', providerName: null } })])!
    expect(result.problems[0]!.kind).toBe('KEY_RUNTIME')
    expect(result.problems[0]!.text).toMatch(/set to use .*, and its API key isn't saved in AutoByteus/)
  })

  it('points a runtime that is not available to Agent Runtimes', () => {
    const result = notice([issue({ code: 'RUNTIME_UNAVAILABLE', cause: { kind: 'RUNTIME_NOT_AVAILABLE', runtimeKind: 'claude_agent_sdk' } })])!
    expect(result.problems[0]!.kind).toBe('RUNTIME')
    expect(result.entryReason).toBe("Can't run yet: Claude Agent SDK isn't available.")
    expect(result.fixes.at(-1)).toMatchObject({ kind: 'INSTALL', link: 'Settings → Agent Runtimes', to: '/settings?section=agent-runtimes' })
  })

  it('says a model is not offered, with no extra fix beyond choosing another', () => {
    const result = notice([issue({ code: 'MODEL_UNAVAILABLE', cause: { kind: 'MODEL_NOT_OFFERED', runtimeKind: 'autobyteus' } })])!
    expect(result.problems[0]!.kind).toBe('MODEL')
    expect(result.entryReason).toBe("Can't run yet: the model isn't offered.")
    expect(result.fixes.map((fix) => fix.kind)).toEqual(['CHOOSE'])
  })

  it('reads a stale saved choice from its code, with the Reset fix, and names the slot', () => {
    const result = notice([issue({ scope: 'HOST_OVERRIDE', code: 'SAVED_MEMBER_TOPOLOGY_STALE', cause: undefined })])!
    expect(result.problems).toEqual([{ kind: 'SAVED', text: 'Your saved choice for Brief Studio team no longer works with this version of Brief Studio.' }])
    expect(result.entryReason).toBe("Can't run yet: the saved choice no longer works.")
    // Only its own fix: "choose another runtime or model" is for a slot whose runtime or model cannot run (CR-006).
    expect(result.fixes).toEqual([{ kind: 'SAVED', text: 'Press Reset to defaults, or choose again and press Save.' }])
  })

  it('names only the slot that cannot run in the choose fix, not the one whose saved choice is stale (CR-006)', () => {
    const views = [slotView('lead', 'Lead finder'), slotView('writer', 'Brief writer')]
    const result = notice([
      issue({ slotKey: 'lead', scope: 'HOST_OVERRIDE', code: 'SAVED_RESOURCE_UNAVAILABLE' }),
      issue({ slotKey: 'writer', cause: { kind: 'SIGN_IN_REQUIRED', runtimeKind: 'codex_app_server' } }),
    ], views)!
    expect(result.fixes.map((fix) => fix.kind)).toEqual(['CHOOSE', 'SAVED', 'SIGN_IN'])
    expect(result.fixes[0]).toMatchObject({ text: expect.stringContaining('for Brief writer below') })
    expect(JSON.stringify(result.fixes[0])).not.toContain('Lead finder')
  })

  it('falls back to the general line for an issue it cannot explain, never showing the server text', () => {
    const result = notice([issue({ message: 'Antigravity CLI could not list models: spawn agy ENOENT' })])!
    expect(result.problems).toEqual([{ kind: 'OTHER', text: "Brief Studio can't use its current runtime on this computer." }])
    expect(result.entryReason).toBe("Can't run yet: its runtime can't be used.")
    expect(result.fixes.map((fix) => fix.kind)).toEqual(['CHOOSE'])
    expect(JSON.stringify(result)).not.toMatch(/Antigravity CLI could not list models|ENOENT/)
  })

  it('keeps separate problems separate, and shows no identifier, code or status constant', () => {
    const result = notice([
      signedOut('codex_app_server'),
      issue({ slotKey: 'team', cause: { kind: 'API_KEY_REQUIRED', runtimeKind: 'autobyteus', providerName: 'OpenAI' } }),
    ])!
    expect(result.problems).toHaveLength(2)
    const visible = JSON.stringify(result)
    expect(visible).not.toMatch(/HOST_CAPABILITY|HOST_REQUIREMENT_MISSING|RUNTIME_AUTHENTICATION_UNAVAILABLE|codex_app_server"[^,}]*text/)
    expect(result.problems.map((problem) => problem.text).join(' ')).not.toMatch(/codex_app_server|autobyteus"|\/researcher/)
  })
})
