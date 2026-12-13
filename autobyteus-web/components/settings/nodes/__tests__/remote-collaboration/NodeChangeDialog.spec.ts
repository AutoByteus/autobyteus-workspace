import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import type { NodeChangePlan } from '~/services/nodeCollaboration/nodeChangePlan'

const h = vi.hoisted(() => ({ dialog: null as any }))
vi.mock('~/stores/nodeChangeDialogStore', () => ({ useNodeChangeDialogStore: () => h.dialog }))

import NodeChangeDialog from '../../NodeChangeDialog.vue'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

/** one-nodes-tab UIS-004 (VIS-003, VIS-004, VIS-008, VIS-009, VIS-014, VIS-018, VIS-021): the one confirmation. */

const target = { rowKey: 'srv_8003', name: '8003', nodeId: 'srv_8003', entryIds: ['remote-8003'], windowAddress: 'http://localhost:8003' }
const here = { name: 'Embedded Node', nodeId: 'srv_a', windowAddress: 'http://127.0.0.1:29695' }
const plan = (overrides: Partial<NodeChangePlan>): NodeChangePlan => ({
  kind: 'connect', target, here, phase: 'confirm',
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

  it('NAS-19 VIS-003: the pairing on both nodes; the pairing note (node keys, 661); Cancel / Pair', async () => {
    const wrapper = mountWith(plan({}))
    expect(wrapper.get('[role="dialog"]').attributes('aria-modal')).toBe('true')
    expect(wrapper.get('h3').text()).toBe('Pair with 8003?')
    expect(wrapper.text()).toContain('Agents on this node and on 8003 will be able to work together. These changes happen:')
    expect(wrapper.find('[data-testid="node-change-group-there"]').exists()).toBe(false)
    expect(text(wrapper, 'node-change-group-both')).toContain('On both nodes')
    expect(text(wrapper, 'node-change-step-pair')).toContain('Pair this node with 8003 (here it is called “8003”)')
    expect(text(wrapper, 'node-change-name-there-pair')).toBe('8003 calls this node “Embedded Node”.')
    expect(text(wrapper, 'node-change-trusted')).toBe("Paired nodes keep each other's node key, and every request between them is signed with the sender's key.")
    expect(text(wrapper, 'node-change-confirm')).toBe('Pair')
    await wrapper.get('[data-testid="node-change-confirm"]').trigger('click')
    expect(h.dialog.confirm).toHaveBeenCalled()
  })

  it('NAS-23 VIS-021: Pair again, with a name made unique', () => {
    const wrapper = mountWith(plan({ kind: 'finish', steps: [
      { id: 'pair', status: 'todo', name: '8003 2', wanted: '8003', nameThere: 'Embedded Node' },
    ] }))
    expect(wrapper.get('h3').text()).toBe('Finish connecting 8003?')
    expect(text(wrapper, 'node-change-name-taken-pair')).toBe('“8003” is already used there, so it gets a number.')
    expect(text(wrapper, 'node-change-confirm')).toBe('Make these changes')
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

  it('VIS-008: Unpair is one plain list with the note that the node stays listed; Unpair', () => {
    const wrapper = mountWith(plan({ kind: 'disconnect', steps: [{ id: 'removeHere', status: 'todo' }, { id: 'removeThere', status: 'todo' }] }))
    expect(wrapper.get('h3').text()).toBe('Unpair 8003?')
    expect(wrapper.findAll('[data-testid="node-change-group-all"] li').map((line) => line.text())).toEqual(['•Remove 8003 from this node', '•Remove this node from 8003'])
    expect(wrapper.text()).toContain('8003 stays in your list, and you can pair it again.')
    expect(wrapper.find('[data-testid="node-change-trusted"]').exists()).toBe(false)
    expect(text(wrapper, 'node-change-confirm')).toBe('Unpair')
  })

  it('VIS-009 / UXJ-706, extensions-ui-516 TR-020: Remove says in words that this AutoByteus gives up control (unpaired first); its steps show only when one fails', () => {
    const confirm = mountWith(plan({ kind: 'remove', steps: [{ id: 'removeHere', status: 'todo' }, { id: 'removeThere', status: 'todo' }, { id: 'removeFromList', status: 'todo' }] }))
    expect(confirm.get('h3').text()).toBe('Remove 8003 from this AutoByteus?')
    expect(confirm.get('h3').classes()).toContain('text-red-700')
    expect(confirm.text()).toContain('This AutoByteus gives up control of it (its access is revoked on the node). To control it again, paste a new access code. It is unpaired first.')
    expect(confirm.find('[data-testid="node-change-group-all"]').exists()).toBe(false)
    expect(confirm.text()).toContain('The node and its data are not touched.')
    const failed = mountWith(plan({ kind: 'remove', phase: 'failed', steps: [
      { id: 'removeHere', status: 'done' },
      { id: 'removeThere', status: 'failed', error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'refused' } },
      { id: 'removeFromList', status: 'done' },
    ] }))
    expect(text(failed, 'node-change-partial')).toBe('Removed here. 8003 could not be reached, so this node is still registered there.')
    expect(failed.find('[data-testid="node-change-retry"]').exists()).toBe(false)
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
