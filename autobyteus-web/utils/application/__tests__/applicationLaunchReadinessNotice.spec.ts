import { describe, expect, it } from 'vitest'
import type { ApplicationLaunchIssue, ApplicationLaunchReadiness, ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts'
import { buildLaunchReadinessNotice } from '../applicationLaunchReadinessNotice'
import { tEn, tZh } from '~/test-support/applicationSetupFixtures'

/** An entry of the application: its own team, named by the team's own name (autobyteus-774 REQ-016). */
const slotView = (slotKey: string, name: string): ApplicationLaunchSlotView => ({
  slot: { slotKey, defaultExecutionResourceRef: { source: 'bundle', kind: 'AGENT_TEAM', localId: `${slotKey}-team` } },
  resourceName: name,
} as unknown as ApplicationLaunchSlotView)

const unreadableSave = (slotKey: string, memberAddress: string | null = null): ApplicationLaunchIssue => ({
  severity: 'blocking',
  scope: 'HOST_OVERRIDE',
  code: 'SAVED_OVERRIDE_MALFORMED',
  slotKey,
  memberAddress,
  message: 'The saved override for this slot is not readable: unexpected token.',
})

const packageIssue = (slotKey: string): ApplicationLaunchIssue => ({
  severity: 'blocking',
  scope: 'PACKAGE',
  code: 'PACKAGE_RESOURCE_UNAVAILABLE',
  slotKey,
  memberAddress: null,
  message: "Agent definition 'deleted-agent-42' was not found.",
})

const notice = (
  issues: ApplicationLaunchIssue[],
  options: { views?: ApplicationLaunchSlotView[]; t?: typeof tEn; nodeName?: string } = {},
) =>
  buildLaunchReadinessNotice({
    readiness: { status: 'HOST_REQUIREMENT_MISSING', issues } as ApplicationLaunchReadiness,
    views: options.views ?? [slotView('team', 'Brief Studio team')],
    appName: 'Brief Studio',
    nodeName: options.nodeName,
    t: options.t ?? tEn,
  })

const twoTeams = [slotView('lead', 'Lead finder'), slotView('writer', 'Brief writer')]

describe('buildLaunchReadinessNotice (autobyteus-55 REQ-004, autobyteus-68 AC-010)', () => {
  it('has no notice when the application can run, or before anything is read', () => {
    expect(buildLaunchReadinessNotice({ readiness: { status: 'RUNNABLE', issues: [] }, views: [], appName: 'A', t: tEn })).toBeNull()
    expect(buildLaunchReadinessNotice({ readiness: null, views: [], appName: 'A', t: tEn })).toBeNull()
  })

  it('says a saved choice that no longer works once, names the team and gives the Reset fix', () => {
    const result = notice(['/', '/researcher', '/writer'].map((address) => unreadableSave('team', address)))!
    expect(result).toEqual({
      title: "Brief Studio can't run yet",
      problems: [{ kind: 'SAVED', text: 'Your saved choice for Brief Studio team no longer works with this version of Brief Studio.' }],
      effect: "Until this is fixed, Brief Studio can't start its agents, so you can't open it yet.",
      fixes: [{ kind: 'SAVED', text: 'Press Reset to defaults, or choose again and press Save.' }],
      entryReason: "Can't run yet: the saved choice no longer works.",
    })
  })

  it('has one line for each agent or team whose saved choice no longer works, and one fix', () => {
    const result = notice([unreadableSave('lead'), unreadableSave('writer')], { views: twoTeams })!
    expect(result.problems.map((problem) => problem.text)).toEqual([
      'Your saved choice for Lead finder no longer works with this version of Brief Studio.',
      'Your saved choice for Brief writer no longer works with this version of Brief Studio.',
    ])
    expect(result.fixes).toHaveLength(1)
  })

  it('says anything else in one general line with no fix, never showing the server text', () => {
    const result = notice([packageIssue('team')])!
    expect(result.problems).toEqual([{ kind: 'OTHER', text: "Brief Studio can't use its current runtime on this computer." }])
    expect(result.fixes).toEqual([])
    expect(result.entryReason).toBe("Can't run yet: its runtime can't be used.")
    expect(JSON.stringify(result)).not.toMatch(/deleted-agent-42|was not found/)
  })

  it('has the general line when the application cannot run and no issue says why', () => {
    expect(notice([])!.problems.map((problem) => problem.kind)).toEqual(['OTHER'])
  })

  it('keeps a saved choice and another problem separate, the Reset fix for the saved one', () => {
    const result = notice([unreadableSave('lead'), packageIssue('writer')], { views: twoTeams })!
    expect(result.problems.map((problem) => problem.kind)).toEqual(['SAVED', 'OTHER'])
    expect(result.fixes.map((fix) => fix.kind)).toEqual(['SAVED'])
  })

  it('names the node, not "this computer", for a reader on a phone', () => {
    const result = notice([packageIssue('team')], { nodeName: 'Studio Mac' })!
    expect(result.problems[0]!.text).toBe("Brief Studio can't use its current runtime on Studio Mac.")
  })

  it('reads in Chinese', () => {
    const result = notice([unreadableSave('team')], { t: tZh })!
    expect(result.effect).toContain('暂时还不能打开')
    expect(result.problems[0]!.text).toBe('你为 Brief Studio team 保存的选择已不适用于当前版本的 Brief Studio。')
    expect(result.fixes.map((fix) => fix.text)).toEqual(['点击“恢复默认”，或重新选择后点击“保存”。'])
  })

  it('names the Open action in the saved-model warning in both languages', () => {
    const key = 'applications.components.applications.ApplicationLaunchSetupPanel.unavailableModelBeforeEntry'
    expect(tEn(key, { model: 'Example' })).toContain('before opening the application')
    expect(tZh(key, { model: 'Example' })).toContain('在打开应用前')
  })

  it('shows no identifier, code or status constant', () => {
    const result = notice([unreadableSave('team', '/writer'), packageIssue('team')])!
    const visible = [result.title, result.effect, result.entryReason, ...result.problems.map((p) => p.text), ...result.fixes.map((f) => f.text)].join(' ')
    expect(visible).not.toMatch(/HOST_OVERRIDE|PACKAGE_RESOURCE|SAVED_OVERRIDE|HOST_REQUIREMENT_MISSING|\/writer|unexpected token/)
  })
})
