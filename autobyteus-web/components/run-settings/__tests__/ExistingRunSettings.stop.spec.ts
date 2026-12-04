import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount, type VueWrapper } from '@vue/test-utils'
import ExistingRunSettings from '../ExistingRunSettings.vue'
import { treeDelegatedLaunchNodes } from '~/utils/runSettings/delegatedLaunchRows'
import type { RunTreeRowDto } from '@autobyteus/collaboration-stream-contracts'
import type { RunMemberNode } from '~/utils/runSettings/runMemberTree'

vi.mock('~/composables/chat/useChatModelCatalog', () => ({ useChatModelCatalog: () => ({
  ensureCatalog: vi.fn(), schemaFor: () => null, modelLabel: (_runtimeKind: string, id: string) => id,
}) }))

/**
 * autobyteus-729 REQ-002, REQ-003 (AC-004, AC-005, QR-001): when the header shows an agent that is not the run the stop
 * stops (a member of a Team or Org run, a member of a Team copy), the stop is a line of its own under the header that
 * names that run in visible text; its accessible name is that text. A run's own view keeps the header's icon.
 */
const values = { workspace: null, runtimeKind: 'autobyteus', llmModelIdentifier: 'm', llmConfig: null, autoExecuteTools: true }
const memberB: RunMemberNode = {
  key: '/b', kind: 'agent', name: 'Member B', agentRunId: 'b-run', isCoordinator: false, values, parentValues: values, fields: ['model'],
  customized: {}, customizedOptionKeys: [], modelRequired: false, children: [], launchNotes: [],
}
const root = { workspace: null, runtimeKind: 'autobyteus', llmModelIdentifier: 'm', llmConfig: null, autoExecuteTools: false }
const settings = (extra: Record<string, unknown>) => mount(ExistingRunSettings, { props: {
  kind: 'team', name: 'Stop Three', isActive: true, canEdit: false, state: 'read_only',
  stop: { label: 'Terminate team', pending: false, error: null }, root, members: [memberB],
  dirty: false, canSave: false, saving: false, saved: false, ...extra,
} })
const header = (wrapper: VueWrapper) => wrapper.get('[data-test="run-subject-header"]')

// A Team copy under the run (the server's tree rows), its member `cr` running.
const launch = { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'opus', llmConfig: null, autoExecuteTools: false, workspaceRootPath: '/w',
  source: { origin: 'agent_default', fallbacks: [] }, ownSource: true } as RunTreeRowDto['launch']
const tree: RunTreeRowDto[] = [
  { key: 'team:root', parentKey: null, depth: 0, kind: 'team', name: 'PM', address: null, openTarget: { runKind: 'agent_team', runId: 'root', agentRunId: 'pm-run' }, statusIds: ['root'] },
  { key: 'agent:writer-run', parentKey: 'team:root', depth: 1, kind: 'agent', name: 'writer', address: '/writer',
    openTarget: { runKind: 'agent', runId: 'writer-run', agentRunId: 'writer-run' }, statusIds: ['writer-run'], launch },
  { key: 'team:se-copy', parentKey: 'team:root', depth: 1, kind: 'team', name: 'se', address: '/se',
    openTarget: { runKind: 'agent_team', runId: 'se-copy', agentRunId: 'lead-run' }, statusIds: ['lead-run'], launch },
  { key: 'team_member:se-copy:cr-run', parentKey: 'team:se-copy', depth: 1, kind: 'team_member', name: 'cr', address: '/se/cr',
    openTarget: { runKind: 'agent_team', runId: 'se-copy', agentRunId: 'cr-run' }, statusIds: ['cr-run'], launch },
]
const copies = () => treeDelegatedLaunchNodes(tree, { kind: 'agent_team', runId: 'root' }, { schemaFor: () => null, sameWorkspace: () => true }, {
  editable: true, isAgentLive: (id: string) => ['cr-run', 'writer-run'].includes(id), isStopping: () => false, draftOf: () => null,
})
const teamCopy = () => copies().find((row) => row.key === 'team:se-copy')!

let wrapper: VueWrapper | null = null
beforeEach(() => setActivePinia(createPinia()))
afterEach(() => { wrapper?.unmount(); wrapper = null })

describe('Settings stop: what it stops, in words (autobyteus-729)', () => {
  it('a member of the run: "Stop <Team name>" on its own line under the header, not by the member\'s name; one click stops the run', async () => {
    wrapper = settings({ subject: { origin: 'member', subject: memberB, group: 'root' } })
    expect(header(wrapper).text()).toContain('Member B')
    expect(header(wrapper).find('[data-test="existing-run-stop"]').exists()).toBe(false)
    const stop = wrapper.get('[data-test="existing-run-stop"]')
    expect(stop.text()).toBe('Stop Stop Three')
    expect(stop.attributes('aria-label')).toBeUndefined()
    expect(stop.attributes('title')).toBeUndefined()
    await stop.trigger('click')
    expect(wrapper.emitted('stop')).toHaveLength(1)
  })

  it('a member of an Org run names the Org; while it stops: "Stopping <name>…", disabled', async () => {
    wrapper = settings({ kind: 'org', name: 'Launch Org', stop: { label: 'Stop Agent Org', pending: true, error: null },
      subject: { origin: 'member', subject: memberB, group: 'root' } })
    const stop = wrapper.get('[data-test="existing-run-stop"]')
    expect(stop.text()).toBe('Stopping Launch Org…')
    expect(stop.attributes('disabled')).toBeDefined()
  })

  it.each([
    ['the run\'s own (group) view', { subject: { origin: 'none', subject: null, group: 'root' } }],
    ['a member\'s Team settings switch', { subject: { origin: 'member', subject: memberB, group: 'root' }, showGroup: true }],
  ])('%s keeps the header icon with the run\'s label (REQ-003)', (_name, extra) => {
    wrapper = settings(extra)
    const stop = header(wrapper).get('[data-test="existing-run-stop"]')
    expect(stop.text()).toBe('')
    expect(stop.attributes('aria-label')).toBe('Terminate team')
  })

  it('a member of a Team copy: "Stop <copy name>" on its own line; it stops the Team copy', async () => {
    const copy = teamCopy()
    wrapper = settings({ subject: { origin: 'delegated', subject: copy.children[0]!, group: copy }, subjectActive: true })
    expect(header(wrapper).find('[data-test="run-member-stop"]').exists()).toBe(false)
    const stop = wrapper.get('[data-test="run-member-stop"]')
    expect(stop.text()).toBe('Stop se')
    expect(stop.attributes('aria-label')).toBeUndefined()
    await stop.trigger('click')
    expect(wrapper.emitted('stop-delegated')).toEqual([[{ teamRunId: 'se-copy' }]])
  })

  it('the Team copy\'s group view and a delegated agent run\'s own view keep the header icon', () => {
    const copy = teamCopy()
    wrapper = settings({ subject: { origin: 'delegated', subject: copy.children[0]!, group: copy }, subjectActive: true, showGroup: true })
    expect(header(wrapper).get('[data-test="run-member-stop"]').attributes('aria-label')).toBe('Stop se')
    wrapper.unmount()
    const writer = copies().find((row) => row.key === 'agent:writer-run')!
    wrapper = settings({ subject: { origin: 'delegated', subject: writer, group: null }, subjectActive: true })
    expect(header(wrapper).get('[data-test="run-member-stop"]').attributes('aria-label')).toBe('Stop writer')
  })
})
