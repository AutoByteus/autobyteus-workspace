import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import type { NodeChangePlan } from '~/services/nodeCollaboration/nodeChangePlan'

const h = vi.hoisted(() => ({ dialog: null as any }))
vi.mock('~/stores/nodeChangeDialogStore', () => ({ useNodeChangeDialogStore: () => h.dialog }))

import NodeChangeDialog from '../../NodeChangeDialog.vue'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

/** one-nodes-tab UIS-004 (VIS-003, VIS-004, VIS-008, VIS-009, VIS-014, VIS-018, VIS-021): the one confirmation. */

const target = { rowKey: 'srv_8003', name: '8003', nodeId: 'srv_8003', entryIds: ['remote-8003'], windowAddress: 'http://localhost:8003' }
const here = { name: 'Embedded Node', nodeId: 'srv_a', windowAddress: 'http://127.0.0.1:29695' }
const plan = (overrides: Partial<NodeChangePlan>): NodeChangePlan => ({
  kind: 'finish', target, here, phase: 'confirm',
  steps: [
    { id: 'pair', status: 'todo', name: '8003', wanted: '8003', nameThere: 'Embedded Node' },
  ],
  ...overrides,
})
const mountWith = (current: NodeChangePlan) => {
  h.dialog.plan = current
  return mount(NodeChangeDialog, { global: { stubs: { Teleport: true } } })
}
const text = (wrapper: ReturnType<typeof mountWith>, testId: string) => wrapper.get(`[data-testid="${testId}"]`).text()

describe('NodeChangeDialog', () => {
  beforeEach(() => {
    h.dialog = reactive({ plan: null, confirm: vi.fn(), cancel: vi.fn() })
  })

  it('NAS-19 VIS-003: finishing a pair lists the change on both nodes; the node-key note; Cancel / Make these changes', async () => {
    const wrapper = mountWith(plan({}))
    expect(wrapper.get('[role="dialog"]').attributes('aria-modal')).toBe('true')
    expect(wrapper.get('h3').text()).toBe('Finish connecting 8003?')
    expect(wrapper.text()).toContain('Some changes are still missing. These will be made:')
    expect(wrapper.find('[data-testid="node-change-group-there"]').exists()).toBe(false)
    expect(text(wrapper, 'node-change-group-both')).toContain('On both nodes')
    expect(text(wrapper, 'node-change-step-pair')).toContain('Pair this node with 8003 (here it is called “8003”)')
    expect(text(wrapper, 'node-change-name-there-pair')).toBe('8003 calls this node “Embedded Node”.')
    expect(text(wrapper, 'node-change-trusted')).toBe("Paired nodes keep each other's node key, and every request between them is signed with the sender's key.")
    expect(text(wrapper, 'node-change-confirm')).toBe('Make these changes')
    await wrapper.get('[data-testid="node-change-confirm"]').trigger('click')
    expect(h.dialog.confirm).toHaveBeenCalled()
  })

  it('NAS-23 VIS-021: with a name made unique', () => {
    const wrapper = mountWith(plan({ steps: [{ id: 'pair', status: 'todo', name: '8003 2', wanted: '8003', nameThere: 'Embedded Node' }] }))
    expect(text(wrapper, 'node-change-name-taken-pair')).toBe('“8003” is already used there, so it gets a number.')
  })

  it('VIS-004: running shows ✓ for what is done and "Working…"', () => {
    const wrapper = mountWith(plan({ kind: 'finish', phase: 'running', steps: [
      { id: 'removeThere', status: 'done' },
      { id: 'pair', status: 'running', name: '8003' },
    ] }))
    expect(text(wrapper, 'node-change-step-removeThere')).toContain('✓')
    expect(text(wrapper, 'node-change-confirm')).toBe('Working…')
    expect(wrapper.get('[data-testid="node-change-confirm"]').attributes('disabled')).toBeDefined()
  })

  it('VIS-014: a partial result: ✓ ✗ ○, the cause, "What was done stays done", Close / Try again', async () => {
    const wrapper = mountWith(plan({ kind: 'finish', phase: 'failed', steps: [
      { id: 'removeHere', status: 'done' },
      { id: 'removeThere', status: 'failed', error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'refused', address: 'http://localhost:8005' } },
      { id: 'pair', status: 'notRun', name: '8005' },
    ] }))
    expect(text(wrapper, 'node-change-step-removeHere')).toContain('✓')
    expect(text(wrapper, 'node-change-step-removeThere')).toContain('✗')
    expect(text(wrapper, 'node-change-error-removeThere')).toBe('Nothing answers at that address and port.')
    expect(text(wrapper, 'node-change-step-pair')).toContain('○')
    expect(text(wrapper, 'node-change-partial')).toBe('Not everything could be done. What was done stays done.')
    await wrapper.get('[data-testid="node-change-retry"]').trigger('click')
    expect(h.dialog.confirm).toHaveBeenCalled()
    await wrapper.get('[data-testid="node-change-close"]').trigger('click')
    expect(h.dialog.cancel).toHaveBeenCalled()
  })

  it('VIS-018: a pairing that failed on a Docker loopback address shows the hint (without an address to use) and the Docker Guide', async () => {
    const wrapper = mountWith(plan({ phase: 'failed', steps: [
      { id: 'pair', status: 'failed', name: '8003', error: { code: 'PEER_UNREACHABLE', message: 'x', address: 'http://127.0.0.1:29695', loopbackInContainer: true } },
    ] }))
    expect(text(wrapper, 'node-change-step-pair')).toContain('✗')
    const hint = text(wrapper, 'node-change-hint-pair')
    expect(hint).toContain("8003 can't reach http://127.0.0.1:29695.")
    expect(wrapper.find('[data-testid="node-change-hint-pair-use"]').exists()).toBe(false)
    await wrapper.get('[data-testid="node-change-hint-pair-guide"]').trigger('click')
    expect(wrapper.emitted('guide')).toHaveLength(1)
  })

  it('VIS-009 / autobyteus-950 (U "Unpair and Remove"): Remove says in two lines what he loses and what adding it again takes; its steps show only when one fails', () => {
    const confirm = mountWith(plan({ kind: 'remove', steps: [{ id: 'removeHere', status: 'todo' }, { id: 'removeThere', status: 'todo' }, { id: 'removeFromList', status: 'todo' }] }))
    expect(confirm.get('h3').text()).toBe('Remove 8003 from this AutoByteus?')
    expect(confirm.get('[data-testid="node-change-remove-text"]').findAll('p').map((line) => line.text()))
      .toEqual(['You lose control of it, and the pairing ends.', 'To add it again, you need a new access code.'])
    expect(confirm.find('[data-testid="node-change-group-all"]').exists()).toBe(false)
    expect(text(confirm, 'node-change-confirm')).toBe('Remove')
    const failed = mountWith(plan({ kind: 'remove', phase: 'failed', steps: [
      { id: 'removeHere', status: 'done' },
      { id: 'removeThere', status: 'failed', error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'refused' } },
      { id: 'removeFromList', status: 'done' },
    ] }))
    expect(failed.find('[data-testid="node-change-remove-text"]').exists()).toBe(false)
    expect(text(failed, 'node-change-partial')).toBe('Removed here. 8003 could not be reached, so this node is still registered there.')
    expect(failed.find('[data-testid="node-change-retry"]').exists()).toBe(false)
  })

  it('autobyteus-950: the first line of Remove goes by what this app still has: not paired, needing connecting, or both', () => {
    const lineOf = (steps: NodeChangePlan['steps']) => mountWith(plan({ kind: 'remove', steps })).get('[data-testid="node-change-remove-text"] p').text()
    const paired: NodeChangePlan['steps'] = [{ id: 'removeHere', status: 'todo' }, { id: 'removeFromList', status: 'todo' }]
    const unpaired: NodeChangePlan['steps'] = [{ id: 'removeFromList', status: 'todo' }]
    expect(lineOf(unpaired)).toBe('You lose control of it.')
    useNodeAccessStore().states = { 'remote-8003': 'needs_connecting' }
    try {
      expect(lineOf(paired)).toBe('It leaves your list, and the pairing ends.')
      expect(lineOf(unpaired)).toBe('It leaves your list.')
    } finally {
      useNodeAccessStore().states = {}
    }
  })

  // autobyteus-685 E3-1: a failed removal is worded by its kind; the revocation of this app's access is its own step.
  describe('removal outcomes (autobyteus-685 E3-1)', () => {
    afterEach(async () => { await localizationRuntime.setPreference('en') })
    const failedRemove = (removeThere: NodeChangePlan['steps'][number], revoke: NodeChangePlan['steps'][number] = { id: 'revokeAccess', status: 'done' }) =>
      mountWith(plan({ kind: 'remove', phase: 'failed', steps: [{ id: 'removeHere', status: 'done' }, removeThere, { id: 'removeFromList', status: 'done' }, revoke] }))

    it('a refusal there says "refused" with the node\'s reason, never "could not be reached"', () => {
      const wrapper = failedRemove({ id: 'removeThere', status: 'failed', error: { code: 'NODE_ROUTE_NOT_PERMITTED', message: 'Peers only.' } })
      expect(text(wrapper, 'node-change-partial')).toBe('Removed here. 8003 refused to remove this node (Peers only.), so this node is still registered there.')
      expect(text(wrapper, 'node-change-error-removeThere')).toBe('8003 refused the change: Peers only.')
      expect(wrapper.text()).not.toContain('could not be reached')
    })

    it('no answer there keeps "could not be reached" and the cause', () => {
      const wrapper = failedRemove({ id: 'removeThere', status: 'failed', error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'timeout' } })
      expect(text(wrapper, 'node-change-partial')).toBe('Removed here. 8003 could not be reached, so this node is still registered there.')
      expect(text(wrapper, 'node-change-error-removeThere')).not.toContain('refused')
    })

    it('the revocation is a step with its outcome: done, or failed with the node\'s words', () => {
      const done = failedRemove({ id: 'removeThere', status: 'failed', error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'timeout' } })
      expect(text(done, 'node-change-step-revokeAccess')).toContain("Revoke this app's access on 8003")
      expect(text(done, 'node-change-step-revokeAccess')).not.toContain('refused')
      const failed = failedRemove({ id: 'removeThere', status: 'done' }, { id: 'revokeAccess', status: 'failed', error: { code: 'HTTP_500', message: 'The node answered HTTP 500.' } })
      expect(text(failed, 'node-change-error-revokeAccess')).toBe('8003 refused the change: The node answered HTTP 500.')
      expect(text(failed, 'node-change-partial')).toBe('Not everything could be done. What was done stays done.')
    })

    it('zh-CN: the refusal summary and the revocation step', async () => {
      await localizationRuntime.setPreference('zh-CN')
      const wrapper = failedRemove({ id: 'removeThere', status: 'failed', error: { code: 'NODE_ROUTE_NOT_PERMITTED', message: 'Peers only.' } })
      expect(text(wrapper, 'node-change-partial')).toBe('已在本节点移除。8003 拒绝移除本节点（Peers only.），因此本节点仍注册在对方。')
      expect(text(wrapper, 'node-change-step-revokeAccess')).toContain('撤销本应用在 8003 上的访问权限')
    })
  })
})
