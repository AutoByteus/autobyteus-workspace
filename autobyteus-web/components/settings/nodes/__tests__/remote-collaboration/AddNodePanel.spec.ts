import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({ list: { addNode: vi.fn() }, add: vi.fn() }))
vi.mock('~/stores/nodeListStore', async (original) => ({ ...(await original<object>()), useNodeListStore: () => h.list }))
vi.mock('~/composables/useAddWithAccessCode', () => ({ useAddWithAccessCode: () => ({ add: h.add }) }))

import AddNodePanel from '../../AddNodePanel.vue'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'

/**
 * one-nodes-tab UIS-003 with extensions-ui-516 (founder 2026-11-25) and autobyteus-661 REQ-021: one form, Address · Name ·
 * Access code · Add node. A code fills in the address and adds the node under control; without one the node is listed and
 * asks for a code on its row. No "Pair with it" (DEC-015). Codes and addresses are made up.
 */
const encode = (address: string) => `abps_${Buffer.from(JSON.stringify({
  nodeId: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', address, setupCode: 'made-up', expiresAt: new Date(Date.now() + 600_000).toISOString(),
})).toString('base64url')}`
const submit = async (wrapper: ReturnType<typeof mount>) => {
  await wrapper.get('[data-testid="add-node-panel"]').trigger('submit')
  await flushPromises()
}

describe('AddNodePanel', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('a pasted code fills in the address and confirms it; Add node adds it under control; the form clears', async () => {
    h.add.mockImplementation(async (_code: string, options: { onStep: (step: string) => void }) => { options.onStep('Reaching the node at 192.168.2.31…'); return { ok: true, nodeId: 'srv_x', name: 'studio' } })
    const wrapper = mount(AddNodePanel)
    expect(wrapper.find('[data-testid="add-node-collaborate"]').exists()).toBe(false)
    const code = encode('192.168.2.31:8001')
    await wrapper.get('[data-testid="add-node-code"]').setValue(code)
    await wrapper.get('[data-testid="add-node-code"]').trigger('input')
    expect((wrapper.get('[data-testid="add-node-address"]').element as HTMLInputElement).value).toBe('192.168.2.31:8001')
    expect(wrapper.get('[data-testid="add-node-code-read"]').text()).toBe('Access code for the node at 192.168.2.31:8001: this AutoByteus will control it.')
    expect(wrapper.get('[data-testid="add-node-name"]').attributes('placeholder')).toBe('Name (optional)')
    await submit(wrapper)
    expect(h.add).toHaveBeenCalledWith(code, expect.objectContaining({ name: '', typedAddress: '192.168.2.31:8001' }))
    expect(h.list.addNode).not.toHaveBeenCalled()
    expect((wrapper.get('[data-testid="add-node-code"]').element as HTMLInputElement).value).toBe('')
  })

  it('text that is not a code says so at once; a refused code shows its message; another address goes under Address', async () => {
    const wrapper = mount(AddNodePanel)
    await wrapper.get('[data-testid="add-node-code"]').setValue('a-bare-setup-code')
    await wrapper.get('[data-testid="add-node-code"]').trigger('input')
    expect(wrapper.get('[data-testid="add-node-code-error"]').text()).toBe('This is not an access code. Copy the whole code from the node, starting with abps_.')
    h.add.mockResolvedValueOnce({ ok: false, field: 'code', message: 'This access code was already used. Create a new one on the node.' })
    await wrapper.get('[data-testid="add-node-code"]').setValue(encode('192.168.2.31:8001'))
    await wrapper.get('[data-testid="add-node-code"]').trigger('input')
    await submit(wrapper)
    expect(wrapper.get('[data-testid="add-node-code-error"]').text()).toBe('This access code was already used. Create a new one on the node.')
    h.add.mockResolvedValueOnce({ ok: false, field: 'address', message: 'This access code is for the node at 192.168.2.31:8001. Clear the address, or use that one.' })
    await submit(wrapper)
    expect(wrapper.get('[data-testid="add-node-address-error"]').text()).toContain('Clear the address, or use that one.')
  })

  it('without a code: the node is listed (no pairing), field errors and the duplicate note as before', async () => {
    h.list.addNode.mockResolvedValueOnce({ ok: true, key: 'srv_8003', confirm: false })
    const wrapper = mount(AddNodePanel)
    await wrapper.get('[data-testid="add-node-address"]').setValue('http://localhost:8003')
    await wrapper.get('[data-testid="add-node-name"]').setValue('8003')
    await submit(wrapper)
    expect(h.list.addNode).toHaveBeenCalledWith({ address: 'http://localhost:8003', name: '8003', collaborate: false })
    h.list.addNode.mockResolvedValueOnce({ ok: false, error: 'invalid', address: true, name: true })
    await submit(wrapper)
    expect(wrapper.get('[data-testid="add-node-address-error"]').text()).toBe('Enter an address like http://host:port.')
    h.list.addNode.mockResolvedValueOnce({ ok: false, error: 'duplicate', existing: 'studio' })
    await wrapper.get('[data-testid="add-node-address"]').setValue('http://localhost:8004')
    await wrapper.get('[data-testid="add-node-name"]').setValue('x')
    await submit(wrapper)
    expect(wrapper.get('[data-testid="add-node-duplicate"]').text()).toBe('This is studio, already in your list.')
  })

  it('REQ-010: a code for a private-network address waits for this computer to join first; the title names a found-able network', async () => {
    const network = usePrivateNetworkNodesStore()
    const wrapper = mount(AddNodePanel)
    expect(wrapper.text()).toContain('Add a node')
    await wrapper.get('[data-testid="add-node-code"]').setValue(encode('100.64.9.9:8000'))
    await wrapper.get('[data-testid="add-node-code"]').trigger('input')
    expect(wrapper.get('[data-testid="add-node-submit"]').attributes('disabled')).toBeDefined()
    network.overview = { state: 'joined', message: '', machine: { name: 'home', ip: '100.64.1.2', id: 'm', account: 'me' }, machines: [] }
    await flushPromises()
    expect(wrapper.text()).toContain('Add a node that isn’t found')
  })
})
