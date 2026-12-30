import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { RunMemberNode } from '~/utils/runSettings/runMemberTree'

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
const ensureCatalog = vi.hoisted(() => vi.fn())
vi.mock('~/composables/chat/useChatModelCatalog', () => ({ useChatModelCatalog: () => ({
  ensureCatalog,
  schemaFor: () => ({ reasoning_effort: { type: 'string', enum: ['medium', 'high'], default: 'medium' } }),
  modelLabel: (_runtimeKind: string, id: string) => id,
}) }))

import RunMemberRow from '../RunMemberRow.vue'

/**
 * autobyteus-348: a member's (or a copy's) agent runtime can be chosen exactly when its model can: the runtime lock
 * follows the row's model lock, so a stopped run's member offers every agent runtime and a locked row none.
 */
const cardStub = { props: ['runtimeLocked', 'locked'], template: '<div data-test="card-stub" :data-runtime-locked="String(runtimeLocked)" />' }
const values = { workspace: null, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', llmConfig: null, autoExecuteTools: true }
const node = (overrides: Partial<RunMemberNode> = {}): RunMemberNode => ({
  key: '/lead@lead-run', kind: 'agent', name: 'lead', isCoordinator: true, values, parentValues: values, fields: ['model'],
  customized: {}, customizedOptionKeys: [], modelRequired: false, children: [], launchNotes: [], ...overrides,
})
const runtimeLockedOf = (props: Record<string, unknown>): string | undefined => mount(RunMemberRow, {
  props: { expandedKeys: new Set<string>(['/lead@lead-run']), node: node(), ...props },
  global: { stubs: { RunSettingsCard: cardStub, RemoteNodeChip: true, Icon: true } },
}).get('[data-test="card-stub"]').attributes('data-runtime-locked')

describe('RunMemberRow: the agent runtime control follows the model control', () => {
  it('is open on a row whose model can be changed', () => {
    expect(runtimeLockedOf({ locked: { model: false, thinking: false } })).toBe('false')
  })

  it('is fixed on a row whose model is locked', () => {
    expect(runtimeLockedOf({ locked: { model: true, thinking: true } })).toBe('true')
  })

  it('takes the row\'s own locks over the section\'s (a stopped copy among locked copies)', () => {
    expect(runtimeLockedOf({ locked: { model: true }, node: node({ locked: { model: false } }) })).toBe('false')
    expect(runtimeLockedOf({ locked: { model: false }, node: node({ locked: { model: true } }) })).toBe('true')
  })

  it('stays fixed when the section fixes it', () => {
    expect(runtimeLockedOf({ locked: { model: false }, runtimeLocked: true })).toBe('true')
  })
})

describe('RunMemberRow: a member whose saved model is no longer offered (autobyteus-500 G-5)', () => {
  const noteCard = { props: ['modelUnavailable'], template: '<div data-test="card-stub" :data-model-unavailable="String(modelUnavailable)" />' }
  const noteOf = (modelUnavailableFor: ((key: string) => boolean) | null) => mount(RunMemberRow, {
    props: { expandedKeys: new Set<string>(['/lead@lead-run']), node: node(), modelUnavailableFor },
    global: { stubs: { RunSettingsCard: noteCard, RemoteNodeChip: true, Icon: true } },
  }).get('[data-test="card-stub"]').attributes('data-model-unavailable')

  it('passes its own answer to its card, which shows the root card\'s note', () => {
    expect(noteOf((key) => key === '/lead@lead-run')).toBe('true')
    expect(noteOf((key) => key === '/other')).toBe('false')
    expect(noteOf(null)).toBe('false')
  })
})

describe('RunMemberRow: the opened member\'s indent below 640 px (autobyteus-774 CR-003, design R-005)', () => {
  const detailClassOf = (props: Record<string, unknown>) => mount(RunMemberRow, {
    props: { expandedKeys: new Set<string>(['/lead@lead-run']), node: node(), ...props },
    global: { stubs: { RunSettingsCard: cardStub, RemoteNodeChip: true, Icon: true } },
  }).get('[data-test="run-member-detail"]').classes()

  it('keeps the avatar indent at every width by default (every run\'s member rows)', () => {
    const classes = detailClassOf({})
    expect(classes).toContain('pl-[3.25rem]')
    expect(classes).not.toContain('pl-3')
  })

  it('drops the indent below 640 px only when asked (an application\'s Configure)', () => {
    const classes = detailClassOf({ narrowFullWidth: true })
    expect(classes).toEqual(expect.arrayContaining(['pl-3', 'sm:pl-[3.25rem]']))
    expect(classes).not.toContain('pl-[3.25rem]')
  })
})

describe('closed member settings', () => {
  const high = node({
    fields: ['model', 'thinking', 'approval'], customized: { thinking: true },
    values: { ...values, llmConfig: { reasoning_effort: 'high' } },
  })
  const closed = (member: RunMemberNode) => mount(RunMemberRow, {
    props: { expandedKeys: new Set<string>(), node: member },
  })

  it('loads the catalog before opening and shows a thinking-only change with Reset', async () => {
    ensureCatalog.mockClear()
    const row = closed(high)
    expect(ensureCatalog).toHaveBeenCalledWith('codex_app_server')
    expect(row.get('[data-test="run-member-summary"]').text()).toBe('gpt-sol · Codex App Server · Thinking: High · Auto-approve')
    await row.get('[data-test="run-member-reset"]').trigger('click')
    expect(row.emitted('reset')).toEqual([[high.key, { field: 'all' }]])
  })

  it('keeps an unsaved Team change blue and the approval separate', () => {
    const row = closed({ ...high, teamScope: { lock: null, preview: true, activity: { status: 'offline' } } })
    const summary = row.get('[data-test="run-member-summary"]')
    expect(summary.text()).toBe('gpt-sol · Codex App Server · Thinking: High · Auto-approve')
    expect(summary.get('.text-blue-700').text()).toBe('gpt-sol · Codex App Server · Thinking: High')
  })

  it('shows a placed team’s workspace and default level, not its child’s override count', () => {
    const row = closed(node({
      kind: 'team', key: '/docs', name: 'Docs', isCoordinator: false, children: [high],
      fields: ['workspace', 'model', 'thinking', 'approval'],
      values: { ...values, workspace: { kind: 'folder', rootPath: '/work/docs' } },
    }))
    expect(row.get('[data-test="run-member-summary"]').text()).toBe('docs · gpt-sol · Codex App Server · Thinking: Medium · Auto-approve')
    expect(row.find('[data-test="run-member-reset"]').exists()).toBe(false)
  })
})
