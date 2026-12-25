import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({ probe: null as any }))
vi.mock('~/utils/nodeIdentityProbe', () => ({ probeNodeIdentity: (...args: unknown[]) => h.probe(...args) }))

import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useRemoteCollaborationStore } from '~/stores/remoteCollaborationStore'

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
    vi.spyOn(nodeStore, 'removeRemoteNode').mockResolvedValue(null)
    access.connect = vi.fn(async () => ({ ok: true, states: { 'remote-9': 'connected' } })) as never
    vi.spyOn(useNodeListStore(), 'askAgain').mockImplementation(() => undefined)
  })
  const add = (text: string, options: Record<string, unknown> = {}) =>
    useAddWithAccessCode().add(text, { onStep: (step) => steps.push(step), ...options })

  it('adds the node at the code\'s address and exchanges the setup code inside; steps say what happens', async () => {
    await expect(add(code(), { name: 'studio' })).resolves.toEqual({ ok: true, nodeId: NODE, name: 'studio', cameFromPaired: false })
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

  it('refuses before connecting: not a code, expired, another node, an address the code does not name, already listed', async () => {
    await expect(add('abps_cut')).resolves.toEqual({ ok: false, field: 'code', message: 'This is not an access code. Copy the whole code from the node, starting with abps_.' })
    await expect(add(code({ expiresAt: new Date(Date.now() - 1000).toISOString() }))).resolves
      .toEqual({ ok: false, field: 'code', message: 'This access code expired before it was used. Create a new one on the node.' })
    await expect(add(code(), { expectNodeId: 'srv_otherNodeXXXXXXXXXXXXXXXXXXXXXXXXXXX', expectName: 'bob-box' })).resolves
      .toEqual({ ok: false, field: 'code', message: 'This access code is for another node, not bob-box. Create one on bob-box.' })
    await expect(add(code(), { address: 'http://10.0.0.9:8001' })).resolves
      .toEqual({ ok: false, field: 'address', message: 'This access code is for the node at 192.168.2.31:8001. Clear the address, or use one of those.' })
    nodeStore.nodes.push({ id: 'remote-1', name: 'studio', baseUrl: 'http://192.168.2.31:8001', nodeId: NODE, nodeType: 'remote', createdAt: 'x', updatedAt: 'x' } as never)
    await expect(add(code())).resolves.toEqual({ ok: false, field: 'duplicate', existing: 'studio' })
    expect(nodeStore.addRemoteNode).not.toHaveBeenCalled()
    expect(access.connect).not.toHaveBeenCalled()
  })

  it('autobyteus-944 AC-006/AC-009 connects at the address asked for when the code names it, typed or a found row\'s; else at the default one', async () => {
    const named = code({ address: '100.64.0.2:8000', otherAddresses: ['192.0.2.10:29695', 'Office-PC:29695'] })
    for (const [asked, used] of [['http://192.0.2.10:29695', '192.0.2.10:29695'], [' office-pc:29695/ ', 'Office-PC:29695'], ['', '100.64.0.2:8000']]) {
      vi.mocked(nodeStore.addRemoteNode).mockClear()
      h.probe.mockClear()
      steps = []
      await expect(add(named, { address: asked })).resolves.toMatchObject({ ok: true })
      expect(h.probe).toHaveBeenCalledWith(`http://${used}`)
      expect(nodeStore.addRemoteNode).toHaveBeenCalledWith({ name: used!.replace(/:\d+$/, ''), baseUrl: `http://${used}`, nodeId: NODE })
      expect(steps[0]).toBe(`Reaching the node at ${used!.replace(/:\d+$/, '')}…`)
    }
  })

  it('autobyteus-944 AC-007/QR-002 sends nothing to an address the code does not name, and keeps the code unused', async () => {
    const named = code({ address: '100.64.0.2:8000', otherAddresses: ['192.0.2.10:29695'] })
    for (const asked of ['http://192.0.2.66:29695', '192.0.2.10:29696', '192.0.2.10']) {
      await expect(add(named, { address: asked, expectNodeId: NODE })).resolves.toEqual({ ok: false, field: 'address',
        message: 'This access code is for the node at 100.64.0.2:8000, 192.0.2.10:29695. Clear the address, or use one of those.' })
    }
    expect(h.probe).not.toHaveBeenCalled()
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

  it('autobyteus-661 CR-T6-003: a node the exchange did not reach reads in plain words, never "fetch failed"', async () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ code: 'NODE_UNREACHABLE', message: 'fetch failed', reason: 'unreachable' }, 'No answer from that address.'],
      [{ code: 'NODE_UNREACHABLE', message: 'The operation was aborted due to timeout', reason: 'timeout' }, 'No answer within 20 seconds.'],
      [{ code: 'NODE_UNREACHABLE', message: 'fetch failed' }, 'No answer from that address.'],
      [{ code: 'HTTP_502', message: 'The node answered HTTP 502.' }, "Something answers there, but it isn't an AutoByteus node."],
      [{ code: 'NODE_NETWORK_REFUSED', message: 'x' }, "This node doesn't accept connections from your network. Reach it through its Tailscale address, or on that computer add this network to AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS."],
    ]
    for (const [refused, text] of cases) {
      access.connect = vi.fn(async () => ({ ok: false, ...refused })) as never
      const result = await add(code(), { name: 'studio' })
      expect(result).toEqual({ ok: false, field: 'code', message: text })
      expect(JSON.stringify(result)).not.toContain('fetch failed')
    }
  })

  describe('autobyteus-950 DS-004: a paired node stays in Paired nodes until it accepted the code', () => {
    /** The node paired with this node and not listed: a row of Paired nodes. The entry is real in the store while it exists. */
    const paired = () => {
      useRemoteCollaborationStore().peers = [{ nodeId: NODE, name: 'studio', address: 'http://192.0.2.31:29695', machine: null, account: null, provider: null,
        relation: 'teammate', computer: false, addedAt: 'x', paired: true }]
      vi.mocked(nodeStore.addRemoteNode).mockImplementation(async (input) => {
        const entry = { id: 'remote-9', name: input.name, baseUrl: input.baseUrl, nodeId: input.nodeId, nodeType: 'remote', createdAt: 'x', updatedAt: 'x' }
        nodeStore.nodes.push(entry as never)
        return entry as never
      })
      vi.mocked(nodeStore.removeRemoteNode).mockImplementation(async (id) => { nodeStore.nodes = nodeStore.nodes.filter((entry) => entry.id !== id); return null })
    }
    const entriesShown = () => useNodeListStore().rows.filter((row) => row.nodeId === NODE).map((row) => row.entryIds)

    it('AC-009 AC-010 while the code is exchanged the row has no entry; accepted, it has one and the result says it came from Paired nodes', async () => {
      paired()
      let during: string[][] = []
      access.connect = vi.fn(async () => { during = entriesShown(); return { ok: true, states: {} } }) as never
      await expect(add(code(), { expectNodeId: NODE, expectName: 'studio' })).resolves.toEqual({ ok: true, nodeId: NODE, name: 'studio', cameFromPaired: true })
      expect(during).toEqual([[]])
      expect(entriesShown()).toEqual([['remote-9']])
      expect(useNodeListStore().askAgain).toHaveBeenCalledWith(NODE)
      // The composable does not announce the move: the calling form does (AC-011).
      expect(useNodeListStore().arrivedKey).toBeNull()
    })

    it('AC-009 a refused code leaves the row where it is, with no entry left; an exchange that throws releases the node too', async () => {
      paired()
      access.connect = vi.fn(async () => ({ ok: false, code: 'NODE_SETUP_CODE_INVALID', message: 'x' })) as never
      await expect(add(code())).resolves.toMatchObject({ ok: false, field: 'code' })
      expect(nodeStore.nodes.some((entry) => entry.nodeId === NODE)).toBe(false)
      expect(entriesShown()).toEqual([[]])
      access.connect = vi.fn(async () => { throw new Error('the desktop failed') }) as never
      await expect(add(code())).rejects.toThrow('the desktop failed')
      // Released: the entry that stayed is shown again, and its row says what the node needs.
      expect(entriesShown()).toEqual([['remote-9']])
    })
  })
})
