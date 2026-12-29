import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({ probe: null as any }))
vi.mock('~/utils/nodeIdentityProbe', () => ({ probeNodeIdentity: (...args: unknown[]) => h.probe(...args) }))

import NodeTakeControl from '../../NodeTakeControl.vue'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useRemoteCollaborationStore } from '~/stores/remoteCollaborationStore'
import type { NodeRow } from '~/stores/nodeRowStatus'

/**
 * autobyteus-950 UC-009, AC-009, AC-010: Control on a row of Paired nodes — the node's access code, under its row. A
 * refused code leaves the row where it is; an accepted one moves it to Controlled nodes, and it is announced. The add
 * sequence is the real one (`useAddWithAccessCode`); the desktop and the node are stubbed. Codes, IDs and addresses are
 * made up.
 */
const NODE = 'srv_studioBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const peer = { nodeId: NODE, name: 'studio', address: 'http://192.0.2.31:29695', machine: null, account: null, provider: null, relation: 'teammate' as const,
  computer: false, addedAt: 'x', paired: true }
const row: NodeRow = { key: NODE, nodeId: NODE, entryIds: [], windowAddress: null, peer, name: 'studio', isEmbedded: false }
const encode = (value: unknown): string => `abps_${Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')}`
const code = (overrides: Record<string, unknown> = {}): string => encode({
  nodeId: NODE, address: '192.0.2.31:29695', setupCode: 'made-up-setup-code', expiresAt: new Date(Date.now() + 600_000).toISOString(), ...overrides,
})

describe('NodeTakeControl', () => {
  let connect: ReturnType<typeof vi.fn>
  const mounted: VueWrapper[] = []
  beforeEach(() => {
    setActivePinia(createPinia())
    h.probe = vi.fn(async () => ({ ok: true, nodeId: NODE }))
    useRemoteCollaborationStore().peers = [peer]
    const nodeStore = useNodeStore()
    vi.spyOn(nodeStore, 'addRemoteNode').mockImplementation(async (input) => {
      const entry = { id: 'remote-9', name: input.name, baseUrl: input.baseUrl, nodeId: input.nodeId, nodeType: 'remote', createdAt: 'x', updatedAt: 'x' }
      nodeStore.nodes.push(entry as never)
      return entry as never
    })
    vi.spyOn(nodeStore, 'removeRemoteNode').mockImplementation(async (id) => { nodeStore.nodes = nodeStore.nodes.filter((entry) => entry.id !== id); return null })
    connect = vi.fn(async () => ({ ok: true, states: {} }))
    useNodeAccessStore().connect = connect as never
    vi.spyOn(useNodeListStore(), 'askAgain').mockImplementation(() => undefined)
    vi.spyOn(useNodeListStore(), 'showMoved')
  })
  afterEach(() => { mounted.splice(0).forEach((wrapper) => wrapper.unmount()); vi.restoreAllMocks() })

  const open = async () => {
    const wrapper = mount(NodeTakeControl, { props: { row }, attachTo: document.body })
    mounted.push(wrapper)
    await flushPromises()
    return wrapper
  }
  const id = (part: string) => `[data-testid="${part}-${NODE}"]`
  const field = (wrapper: VueWrapper) => wrapper.get(id('node-take-control-code')).element as HTMLInputElement
  const button = (wrapper: VueWrapper) => wrapper.get(id('node-take-control-submit'))
  const send = async (wrapper: VueWrapper, text: string) => {
    await wrapper.get(id('node-take-control-code')).setValue(text)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  const error = (wrapper: VueWrapper) => wrapper.get(id('node-take-control-error')).text()
  const entries = () => useNodeListStore().rows.find((item) => item.nodeId === NODE)?.entryIds

  it('UI UXJ-1 step 1: one line, the field with the focus, Control disabled while it is empty, and the ways to get a code', async () => {
    const wrapper = await open()
    expect(wrapper.text().replace(/\s+/g, ' ')).toContain('Paste an access code from studio.')
    expect(document.activeElement).toBe(field(wrapper))
    expect(button(wrapper).text()).toBe('Control')
    expect(button(wrapper).attributes('disabled')).toBeDefined()
    await wrapper.get(id('node-take-control-help')).trigger('click')
    expect(wrapper.get(`[data-testid="node-take-control-help-${NODE}-ways"]`).text()).toContain('Nodes → This node → Create access code')
  })

  it('AC-009 a text that is no code, another node\'s, an expired and a used code: the error under the field, the text stays, no entry is left', async () => {
    connect.mockResolvedValue({ ok: false, code: 'NODE_SETUP_CODE_INVALID', message: 'x' })
    const wrapper = await open()
    for (const [text, message] of [
      ['not-a-code', 'This is not an access code. Copy the whole code from the node, starting with abps_.'],
      [code({ nodeId: 'srv_otherNodeXXXXXXXXXXXXXXXXXXXXXXXXXXX' }), 'This access code is for another node, not studio. Create one on studio.'],
      [code({ expiresAt: new Date(Date.now() - 1000).toISOString() }), 'This access code expired before it was used. Create a new one on the node.'],
      [code(), 'This access code was already used. Create a new one on the node.'],
    ]) {
      await send(wrapper, text!)
      expect(error(wrapper)).toBe(message)
      expect(field(wrapper).value).toBe(text)
      expect(entries()).toEqual([])
    }
    expect(useNodeListStore().showMoved).not.toHaveBeenCalled()
    expect(useRemoteCollaborationStore().peers).toEqual([peer])
  })

  it('AC-009 AC-010 a good code: at the row\'s address when the code names it, else at its own, never an address error; the move is announced', async () => {
    for (const [text, used] of [
      [code({ address: '192.0.2.40:8001', otherAddresses: ['192.0.2.31:29695'] }), 'http://192.0.2.31:29695'],
      [code({ address: '192.0.2.40:8001' }), 'http://192.0.2.40:8001'],
    ]) {
      vi.mocked(useNodeStore().addRemoteNode).mockClear()
      useNodeStore().nodes = []
      const wrapper = await open()
      await send(wrapper, text!)
      expect(useNodeStore().addRemoteNode).toHaveBeenCalledWith({ name: 'studio', baseUrl: used, nodeId: NODE })
      expect(connect).toHaveBeenLastCalledWith('remote-9', 'made-up-setup-code')
      expect(wrapper.find(id('node-take-control-error')).exists()).toBe(false)
      expect(entries()).toEqual(['remote-9'])
    }
    expect(useNodeListStore().showMoved).toHaveBeenLastCalledWith(NODE)
  })

  it('while the node is asked: says what it does, and neither Cancel nor Esc closes it; after that both do', async () => {
    let answer!: (value: unknown) => void
    connect.mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
    const wrapper = await open()
    await send(wrapper, code())
    expect(wrapper.text()).toContain('Connecting to studio as its owner…')
    expect(field(wrapper).disabled).toBe(true)
    await wrapper.get('form').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('close')).toBeUndefined()
    answer({ ok: false, code: 'NODE_SETUP_CODE_INVALID', message: 'x' })
    await flushPromises()
    await wrapper.get('form').trigger('keydown', { key: 'Escape' })
    await wrapper.findAll('button').find((item) => item.text() === 'Cancel')!.trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(2)
  })

  it('REQ-010 (661): a private address this computer cannot reach yet blocks Control with today\'s notice; a failure that is thrown is said', async () => {
    const wrapper = await open()
    await wrapper.get(id('node-take-control-code')).setValue(code({ address: '100.64.9.9:8000' }))
    expect(wrapper.get('[data-testid="node-join-first"]').text()).toContain('100.64.9.9')
    expect(button(wrapper).attributes('disabled')).toBeDefined()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(connect).not.toHaveBeenCalled()
    connect.mockRejectedValueOnce(new Error('the desktop failed'))
    await send(wrapper, code())
    expect(error(wrapper)).toBe('the desktop failed')
  })
})
