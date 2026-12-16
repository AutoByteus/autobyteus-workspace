import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import type { RunMemberNode } from '~/utils/runSettings/runMemberTree'

const nav = vi.hoisted(() => ({ push: vi.fn(async () => undefined) }))
vi.mock('vue-router', () => ({ useRouter: () => nav }))
vi.mock('~/composables/chat/useChatModelCatalog', () => ({ useChatModelCatalog: () => ({
  ensureCatalog: vi.fn(), schemaFor: () => null, modelLabel: (_runtimeKind: string, id: string) => id,
}) }))

import RunMemberRow from '../RunMemberRow.vue'

/** autobyteus-32 VIS-016: a copy row the Model Router chose for, and a copy another node runs. */
const values = { workspace: null, runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-sol', llmConfig: null, autoExecuteTools: true }
const node = (overrides: Partial<RunMemberNode>): RunMemberNode => ({
  key: '/se/ie@ie-run', kind: 'agent', name: 'ie', isCoordinator: false, values, parentValues: values, fields: ['model'],
  customized: {}, customizedOptionKeys: [], modelRequired: false, children: [], launchNotes: [], badge: 'delegated_run', ...overrides,
})

describe('RunMemberRow with Model Routing (autobyteus-32)', () => {
  it('shows the automatic switch reason but never a link to a decision', () => {
    const wrapper = mount(RunMemberRow, { props: { expandedKeys: new Set<string>(), node: node({
      sourceKey: 'model_router',
      routing: { reason: 'Quota reached.' },
    }) } })
    expect(wrapper.text()).toContain('Model Router')
    expect(wrapper.text()).toContain('Quota reached.')
    expect(wrapper.find('[data-test="run-member-view-decision"]').exists()).toBe(false)
  })

  it('names the delegator without offering a routing decision', () => {
    const wrapper = mount(RunMemberRow, { props: { expandedKeys: new Set<string>(), node: node({
      sourceKey: 'delegator', chooser: 'manager',
    }) } })
    expect(wrapper.get('[data-test="run-member-summary"]').text()).toContain('Chosen by manager')
    expect(wrapper.find('[data-test="run-member-view-decision"]').exists()).toBe(false)
  })

  it('shows the router and reason without a decision link', async () => {
    const wrapper = mount(RunMemberRow, { props: { expandedKeys: new Set<string>(), node: node({
      sourceKey: 'model_router',
      routing: { reason: 'Codex fits a server change.' },
    }) } })
    expect(wrapper.get('[data-test="run-member-summary"]').text()).toMatch(/Model Router$/)
    expect(wrapper.get('[data-test="run-member-routing-reason"]').text()).toContain('Codex fits a server change.')
    expect(wrapper.find('[data-test="run-member-view-decision"]').exists()).toBe(false)
  })

  it('a copy another node runs shows its node and no View decision', () => {
    const wrapper = mount(RunMemberRow, { props: { expandedKeys: new Set<string>(), node: node({
      remoteNode: 'docker', sourceKey: 'model_router',
      routing: { reason: 'Writing goes to Antigravity.' },
    }) } })
    expect(wrapper.text()).toContain('docker')
    expect(wrapper.find('[data-test="run-member-view-decision"]').exists()).toBe(false)
  })
})
