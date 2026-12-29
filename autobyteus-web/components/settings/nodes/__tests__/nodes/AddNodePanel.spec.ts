import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({ list: { addNode: vi.fn(), showMoved: vi.fn(), rows: [] as object[] }, add: vi.fn() }))
vi.mock('~/stores/nodeListStore', async (original) => ({ ...(await original<object>()), useNodeListStore: () => h.list }))
vi.mock('~/composables/useAddWithAccessCode', () => ({ useAddWithAccessCode: () => ({ add: h.add }) }))

import AddNodePanel from '../../AddNodePanel.vue'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'

/**
 * one-nodes-tab UIS-003 with extensions-ui-516 (founder 2026-11-25) and autobyteus-661 REQ-021: one form, Address · Name ·
 * Access code · Add node. A code fills in the address and adds the node under control; without one the node is listed and
 * asks for a code on its row. No "Pair with it" (DEC-015). Codes and addresses are made up.
 */
const encode = (address: string, otherAddresses: string[] = []) => `abps_${Buffer.from(JSON.stringify({
  nodeId: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', address, ...(otherAddresses.length ? { otherAddresses } : {}), setupCode: 'made-up',
  expiresAt: new Date(Date.now() + 600_000).toISOString(),
})).toString('base64url')}`
const submit = async (wrapper: ReturnType<typeof mount>) => {
  await wrapper.get('[data-testid="add-node-panel"]').trigger('submit')
  await flushPromises()
}

describe('AddNodePanel', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    h.list.rows = []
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
    expect(h.add).toHaveBeenCalledWith(code, expect.objectContaining({ name: '', address: '192.168.2.31:8001' }))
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
    h.list.addNode.mockResolvedValueOnce({ ok: true, key: 'srv_8003' })
    const wrapper = mount(AddNodePanel)
    await wrapper.get('[data-testid="add-node-address"]').setValue('http://localhost:8003')
    await wrapper.get('[data-testid="add-node-name"]').setValue('8003')
    await submit(wrapper)
    expect(h.list.addNode).toHaveBeenCalledWith({ address: 'http://localhost:8003', name: '8003' })
    h.list.addNode.mockResolvedValueOnce({ ok: false, error: 'invalid', address: true, name: true })
    await submit(wrapper)
    expect(wrapper.get('[data-testid="add-node-address-error"]').text()).toBe('Enter an address like http://host:port.')
    h.list.addNode.mockResolvedValueOnce({ ok: false, error: 'duplicate', existing: 'studio' })
    await wrapper.get('[data-testid="add-node-address"]').setValue('http://localhost:8004')
    await wrapper.get('[data-testid="add-node-name"]').setValue('x')
    await submit(wrapper)
    expect(wrapper.get('[data-testid="add-node-duplicate"]').text()).toBe('This is studio, already in your list.')
  })

  it('autobyteus-944 AC-009 a pasted code keeps a typed address, and "code read" and "join first" go by the address used (also a cleared field)', async () => {
    h.add.mockResolvedValue({ ok: false, field: 'address', message: 'refused' })
    const wrapper = mount(AddNodePanel)
    const address = () => (wrapper.get('[data-testid="add-node-address"]').element as HTMLInputElement).value
    const paste = async (text: string) => {
      await wrapper.get('[data-testid="add-node-code"]').setValue(text)
      await wrapper.get('[data-testid="add-node-code"]').trigger('input')
    }
    const joinFirst = () => wrapper.find('[data-testid="node-join-first"]')
    const readText = () => wrapper.find('[data-testid="add-node-code-read"]')
    // This computer's node is not on the private network; the code's default address is a private one.
    const code = encode('100.64.9.9:8000', ['192.168.2.31:8001'])

    // Typed first, pasted after: the typed address stays, and is the one used.
    await wrapper.get('[data-testid="add-node-address"]').setValue('http://192.168.2.31:8001')
    await paste(code)
    expect(address()).toBe('http://192.168.2.31:8001')
    expect(joinFirst().exists()).toBe(false)
    expect(readText().text()).toBe('Access code for the node at 192.168.2.31:8001: this AutoByteus will control it.')
    expect(wrapper.get('[data-testid="add-node-submit"]').attributes('disabled')).toBeUndefined()
    await submit(wrapper)
    expect(h.add).toHaveBeenLastCalledWith(code, expect.objectContaining({ address: 'http://192.168.2.31:8001' }))

    // Cleared: the code's default is used, so this computer joins first.
    await wrapper.get('[data-testid="add-node-address"]').setValue('')
    expect(joinFirst().text()).toContain('100.64.9.9')
    expect(readText().exists()).toBe(false)
    expect(wrapper.get('[data-testid="add-node-submit"]').attributes('disabled')).toBeDefined()

    // A code fills an empty field, and a later code replaces what an earlier one filled, never what was typed.
    await paste(code)
    expect(address()).toBe('100.64.9.9:8000')
    await paste(encode('192.168.2.40:8001'))
    expect(address()).toBe('192.168.2.40:8001')
    await wrapper.get('[data-testid="add-node-address"]').setValue('192.168.2.31:8001')
    await paste(encode('192.168.2.50:8001'))
    expect(address()).toBe('192.168.2.31:8001')

    // An address the code does not name: nothing is promised about it (also a private one), and Add is where it is refused.
    expect(readText().exists()).toBe(false)
    await wrapper.get('[data-testid="add-node-address"]').setValue('100.64.7.7:8000')
    expect(joinFirst().exists()).toBe(false)
    expect(readText().exists()).toBe(false)
    expect(wrapper.get('[data-testid="add-node-submit"]').attributes('disabled')).toBeUndefined()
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

  describe('autobyteus-950 AC-012 the code of a paired node', () => {
    const studio = (overrides: { entryIds?: string[]; paired?: boolean } = {}) => ({ key: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', nodeId: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS',
      name: 'studio', entryIds: overrides.entryIds ?? [], peer: { paired: overrides.paired ?? true } })
    const paste = async (wrapper: ReturnType<typeof mount>) => {
      await wrapper.get('[data-testid="add-node-code"]').setValue(encode('192.168.2.31:8001'))
      await wrapper.get('[data-testid="add-node-code"]').trigger('input')
    }
    const read = (wrapper: ReturnType<typeof mount>) => wrapper.get('[data-testid="add-node-code-read"]').text()

    it('says before Add that the node is paired and will move; keeps its name; once added, the row is announced (AC-010)', async () => {
      h.list.rows = [studio()]
      h.add.mockResolvedValue({ ok: true, nodeId: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', name: 'studio', cameFromPaired: true })
      const wrapper = mount(AddNodePanel)
      await paste(wrapper)
      expect(read(wrapper)).toBe('This code is for studio, which is already paired. It moves to Controlled nodes and stays paired.')
      await submit(wrapper)
      expect(h.add).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ name: '', expectName: 'studio' }))
      expect(h.list.showMoved).toHaveBeenCalledWith('srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS')
    })

    it('not for a pair made before node keys, nor for a node this app already controls or one that is new', async () => {
      for (const rows of [[studio({ paired: false })], [studio({ entryIds: ['remote-1'] })], []]) {
        h.list.rows = rows
        h.add.mockResolvedValue({ ok: true, nodeId: 'srv_studioSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS', name: 'studio', cameFromPaired: false })
        const wrapper = mount(AddNodePanel)
        await paste(wrapper)
        expect(read(wrapper)).toBe('Access code for the node at 192.168.2.31:8001: this AutoByteus will control it.')
        await submit(wrapper)
        expect(h.add).toHaveBeenLastCalledWith(expect.any(String), expect.objectContaining({ expectName: undefined }))
      }
      expect(h.list.showMoved).not.toHaveBeenCalled()
    })
  })
})
