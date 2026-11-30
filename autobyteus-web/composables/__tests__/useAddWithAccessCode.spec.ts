import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({ probe: null as any }))
vi.mock('~/utils/nodeIdentityProbe', () => ({ probeNodeIdentity: (...args: unknown[]) => h.probe(...args) }))

import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'

/**
 * autobyteus-661 REQ-021 (extensions-ui-516 TR-012, TR-016): adding a node with its access code. The code is checked
 * first; the node at its address must be its node; the setup code inside is exchanged; a refused exchange (used)
 * removes the entry again. Codes, IDs and addresses are made up.
 */
const NODE = 'srv_studioBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const encode = (value: unknown): string => `abps_${Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')}`
const code = (overrides: Record<string, unknown> = {}): string => encode({
  nodeId: NODE, address: '192.168.2.31:8001', setupCode: 'made-up-setup-code', expiresAt: new Date(Date.now() + 600_000).toISOString(), ...overrides,
})

describe('useAddWithAccessCode', () => {
  let steps: string[]
  let nodeStore: ReturnType<typeof useNodeStore>
  let access: ReturnType<typeof useNodeAccessStore>
  beforeEach(() => {
    setActivePinia(createPinia())
    steps = []
    h.probe = vi.fn(async () => ({ ok: true, nodeId: NODE }))
    nodeStore = useNodeStore()
    access = useNodeAccessStore()
    vi.spyOn(nodeStore, 'addRemoteNode').mockImplementation(async (input) => ({ id: 'remote-9', name: input.name, baseUrl: input.baseUrl, nodeId: input.nodeId, nodeType: 'remote', createdAt: 'x', updatedAt: 'x' }) as never)
    vi.spyOn(nodeStore, 'removeRemoteNode').mockResolvedValue()
    access.connect = vi.fn(async () => ({ ok: true, states: { 'remote-9': 'connected' } })) as never
    vi.spyOn(useNodeListStore(), 'askAgain').mockImplementation(() => undefined)
  })
  const add = (text: string, options: Record<string, unknown> = {}) =>
    useAddWithAccessCode().add(text, { onStep: (step) => steps.push(step), ...options })

  it('adds the node at the code\'s address and exchanges the setup code inside; steps say what happens', async () => {
    await expect(add(code(), { name: 'studio' })).resolves.toEqual({ ok: true, nodeId: NODE, name: 'studio' })
    expect(h.probe).toHaveBeenCalledWith('http://192.168.2.31:8001')
    expect(nodeStore.addRemoteNode).toHaveBeenCalledWith({ name: 'studio', baseUrl: 'http://192.168.2.31:8001', nodeId: NODE })
    expect(access.connect).toHaveBeenCalledWith('remote-9', 'made-up-setup-code')
    expect(steps).toEqual(['Reaching the node at 192.168.2.31…', 'Connecting to studio as its owner…'])
    expect(useNodeListStore().flashKey).toBe(NODE)
  })

  it('names the node by the found node, else by the host the code carries', async () => {
    await expect(add(code(), { expectNodeId: NODE, expectName: 'studio-found' })).resolves.toMatchObject({ name: 'studio-found' })
    await expect(add(code())).resolves.toMatchObject({ name: '192.168.2.31' })
  })

  it('refuses before connecting: not a code, expired, another node, another typed address, already listed', async () => {
    await expect(add('abps_cut')).resolves.toEqual({ ok: false, field: 'code', message: 'This is not an access code. Copy the whole code from the node, starting with abps_.' })
    await expect(add(code({ expiresAt: new Date(Date.now() - 1000).toISOString() }))).resolves
      .toEqual({ ok: false, field: 'code', message: 'This access code expired before it was used. Create a new one on the node.' })
    await expect(add(code(), { expectNodeId: 'srv_otherNodeXXXXXXXXXXXXXXXXXXXXXXXXXXX', expectName: 'bob-box' })).resolves
      .toEqual({ ok: false, field: 'code', message: 'This access code is for another node, not bob-box. Create one on bob-box.' })
    await expect(add(code(), { typedAddress: 'http://10.0.0.9:8001' })).resolves
      .toEqual({ ok: false, field: 'address', message: 'This access code is for the node at 192.168.2.31:8001. Clear the address, or use that one.' })
    nodeStore.nodes.push({ id: 'remote-1', name: 'studio', baseUrl: 'http://192.168.2.31:8001', nodeId: NODE, nodeType: 'remote', createdAt: 'x', updatedAt: 'x' } as never)
    await expect(add(code())).resolves.toEqual({ ok: false, field: 'duplicate', existing: 'studio' })
    expect(nodeStore.addRemoteNode).not.toHaveBeenCalled()
    expect(access.connect).not.toHaveBeenCalled()
  })

  it('another node answering at the address is refused; a used code removes the entry again', async () => {
    h.probe = vi.fn(async () => ({ ok: true, nodeId: 'srv_otherNodeXXXXXXXXXXXXXXXXXXXXXXXXXXX' }))
    await expect(add(code(), { name: 'studio' })).resolves.toMatchObject({ ok: false, field: 'code' })
    expect(nodeStore.addRemoteNode).not.toHaveBeenCalled()
    h.probe = vi.fn(async () => ({ ok: true, nodeId: NODE }))
    access.connect = vi.fn(async () => ({ ok: false, code: 'NODE_SETUP_CODE_INVALID', message: 'x' })) as never
    await expect(add(code(), { name: 'studio' })).resolves
      .toEqual({ ok: false, field: 'code', message: 'This access code was already used. Create a new one on the node.' })
    expect(nodeStore.removeRemoteNode).toHaveBeenCalledWith('remote-9')
  })
})
