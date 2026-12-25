import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { reactive } from 'vue'
import type { NodeRow as Row, RowView } from '~/stores/nodeRowStatus'

const h = vi.hoisted(() => ({ list: null as any, dialog: null as any, computers: null as any, access: {} as Record<string, string> }))
vi.mock('~/stores/nodeListStore', () => ({ useNodeListStore: () => h.list }))
vi.mock('~/stores/nodeChangeDialogStore', () => ({ useNodeChangeDialogStore: () => h.dialog }))
vi.mock('~/stores/managedComputersStore', async (original) => ({ ...(await original<object>()), useManagedComputersStore: () => h.computers }))

import NodeRow from '../../NodeRow.vue'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useNodeServerUpdateStore } from '~/stores/nodeServerUpdateStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'

/**
 * autobyteus-950 AC-017: the rows of the UI specification, one case each — A1–A8 in Controlled nodes, B1–B3 in Paired
 * nodes, and a pair made before node keys — with their columns, actions and notes; then what the row does: Open and
 * Remove, Unpair and its question (AC-005), Pair and Pair again, Control, the moved row (AC-010), rename.
 */

const B = 'srv_studioBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const peer = { nodeId: B, name: 'studio', address: 'http://192.0.2.31:29695', machine: null, account: null, provider: null, relation: 'own' as const,
  computer: false, addedAt: 'x', paired: true }
type Peer = NonNullable<Row['peer']>
const peerWith = (overrides: Partial<Peer> = {}): Peer => ({ ...peer, ...overrides })
const row = (overrides: Partial<Row> = {}): Row => ({
  key: B, nodeId: B, entryIds: ['remote-1'], windowAddress: 'http://192.0.2.31:29695', peer, name: 'studio', isEmbedded: false, ...overrides,
})
/** A row of Paired nodes: this app lists no entry for it. */
const pairedOnly = (overrides: Partial<Peer> = {}): Row => row({ entryIds: [], windowAddress: null, peer: peerWith(overrides) })
const settled = (overrides: Partial<RowView> = {}): RowView => ({
  checking: false, reachable: true, different: false, out: { state: 'working' }, in: { state: 'working' }, line: null, offers: [], ...overrides,
})
const twoAgents = [{ name: 'Writer', kind: 'agent' as const }, { name: 'Editor', kind: 'agent' as const }]
const unreachable = (cause: 'refused' | 'offline' | 'possiblyBlocked' = 'refused'): Partial<RowView> => ({
  reachable: false, out: { state: 'unreachable' }, offers: null, line: { kind: 'unreachable', tone: 'info', fix: 'checkAgain', cause, host: '192.0.2.31:29695' },
})

const mounted: VueWrapper[] = []
const mountRow = (current: Row, view: RowView = settled()) => {
  h.list.views[current.key] = view
  // The server version and the access-code form have their own tests (NodeServerUpdate.spec.ts, NodeTakeControl.spec.ts).
  const wrapper = mount(NodeRow, { props: { row: current }, attachTo: document.body, global: { stubs: { NodeServerUpdate: true, NodeTakeControl: true } } })
  mounted.push(wrapper)
  return wrapper
}
type Wrapper = ReturnType<typeof mountRow>
const get = (wrapper: Wrapper, id: string) => wrapper.get(`[data-testid="${id}-${B}"]`)
const has = (wrapper: Wrapper, id: string) => wrapper.find(`[data-testid="${id}-${B}"]`).exists()
const text = (wrapper: Wrapper, id: string) => get(wrapper, id).text().replace(/\s+/g, ' ')
/** What he can do with the node: the words at the end of its row. */
const actions = (wrapper: Wrapper) => wrapper.findAll('.nr-actions button').map((button) => button.text())
const notes = (wrapper: Wrapper) => wrapper.get('.nr-notes').text().replace(/\s+/g, ' ')
const summary = (wrapper: Wrapper) => wrapper.get(`[data-testid="node-offer-${B}-summary"]`).text()
const dot = (wrapper: Wrapper) => get(wrapper, 'node-dot').find('span')

const tailscale = { id: 'private-network-tailscale', name: 'Tailscale', provides: 'private-network', state: 'installed', enabled: true, translations: null }
const setExtensions = (...extensions: object[]) => {
  useExtensionsStore().list = { catalog: 'verified', platform: 'darwin-arm64', extensions } as never
}
/** This node's private network as read; `account` is the owner's own. */
const setNetwork = (account: string | null, read = true) => {
  const network = usePrivateNetworkNodesStore()
  network.overview = (account
    ? { state: 'joined', message: '', machine: { name: 'home-mac', ip: '100.88.10.10', id: 'm', account }, machines: [], possiblyBlocked: [] }
    : { state: 'off', message: '', machine: null, machines: [], possiblyBlocked: [] }) as never
  network.networkRead = read
}
const computer = (state: 'ready' | 'stopped' = 'ready') => ({ computerId: 'cmp-1', nodeId: B, state, kind: 'autobyteus', owner: { kind: 'user', name: 'studio' } })
const needsConnecting = () => {
  h.access = { 'remote-1': 'needs_connecting' }
  useNodeAccessStore().states = { ...h.access } as never
}

describe('NodeRow', () => {
  beforeEach(() => {
    h.list = reactive({
      views: {} as Record<string, RowView>, facts: {}, expanded: {}, flashKey: null as string | null, arrivedKey: null as string | null,
      movedFromPaired: {} as Record<string, true>, thisName: 'Embedded Node', thisNodeId: 'srv_a',
      canOpen: vi.fn(() => true), openNode: vi.fn(), askAgain: vi.fn(), askAll: vi.fn(), renameNode: vi.fn(), changeAddress: vi.fn(), unfinishedStepOf: vi.fn(() => null),
    })
    h.dialog = reactive({ preparing: null, request: vi.fn(), pairing: [] as string[], pairDirect: vi.fn(), unpair: vi.fn(),
      allowFirst: null as { key: string; then: string } | null, allowed: vi.fn(), cancelAllow: vi.fn(),
      changes: {} as Record<string, string>, changeOf(key: string): string | null { return (this as unknown as { changes: Record<string, string> }).changes[key] ?? null } })
    h.computers = reactive({ kept: [] as object[], status: 'loaded' as string, observe: vi.fn(() => vi.fn()), refresh: vi.fn(), readyForWindow: vi.fn(async () => true) })
    h.access = {}
    // A desktop window: it keeps node credentials and runs automatic updates.
    window.electronAPI = {
      getNodeAccessStates: vi.fn(async () => h.access), onNodeAccessChanged: vi.fn(), connectNode: vi.fn(),
      getNodeAutoUpdateState: vi.fn(async () => ({})), onNodeAutoUpdateChanged: vi.fn(),
    } as never
    useNodeAccessStore().states = {}
    useNodeServerUpdateStore().entries = {} as never
    setExtensions(tailscale)
    setNetwork('alex@example.com')
  })
  afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount())
    vi.restoreAllMocks()
    vi.useRealTimers()
    delete (window as { electronAPI?: unknown }).electronAPI
  })

  describe('AC-017 Controlled nodes', () => {
    it('A1 controlled and paired: version, automatic update, "Paired Unpair" over the agents, Open and Remove, no note', async () => {
      useNodeServerUpdateStore().entries = { [B]: { connection: 'connected', status: { inPlaceUpdate: 'available' } } } as never
      const wrapper = mountRow(row(), settled({ offers: twoAgents }))
      await flushPromises()
      expect(dot(wrapper).classes()).toContain('bg-emerald-500')
      expect(get(wrapper, 'node-dot').attributes('aria-label')).toBe('Reachable now')
      expect(text(wrapper, 'node-url')).toBe('192.0.2.31:29695')
      expect(wrapper.findAllComponents({ name: 'NodeServerUpdate' }).map((part) => part.props('part'))).toEqual(['cell', 'notice'])
      expect(wrapper.findAllComponents({ name: 'NodeAutoUpdate' }).map((part) => part.props('part'))).toEqual(['switch', 'note'])
      expect(text(wrapper, 'node-paired-mark')).toBe('Paired')
      expect(get(wrapper, 'node-paired-mark').attributes('title')).toBe('Agents on both nodes can work together.')
      expect(get(wrapper, 'node-unpair').attributes('aria-label')).toBe('Unpair studio')
      expect(summary(wrapper)).toBe('2 Agents')
      expect(actions(wrapper)).toEqual(['Open', 'Remove'])
      expect(get(wrapper, 'node-open').attributes('aria-label')).toBe('Open studio in its own window')
      expect(get(wrapper, 'node-remove').attributes('aria-label')).toBe('Remove studio from this AutoByteus')
      expect(notes(wrapper)).toBe('')
      expect(has(wrapper, 'node-owner')).toBe(false)
    })

    it('A2 paired over a private network: as A1; "over Tailscale" is in the tooltip of "Paired" and in the connection details', async () => {
      const wrapper = mountRow(row({ peer: peerWith({ machine: 'm-b', provider: 'private-network-tailscale' }) }), settled({ offers: twoAgents }))
      expect(get(wrapper, 'node-paired-mark').attributes('title')).toBe('Paired over Tailscale')
      expect(has(wrapper, 'node-private')).toBe(false)
      expect(has(wrapper, 'node-provider-off')).toBe(false)
      await wrapper.get(`[data-testid="node-offer-${B}-toggle"]`).trigger('click')
      expect(text(wrapper, 'node-private')).toBe('Paired over Tailscale')
      expect(actions(wrapper)).toEqual(['Open', 'Remove'])
    })

    it('A3 controlled, not paired: "Not paired Pair" in one click, Open and Remove, no note about the pairing', async () => {
      const wrapper = mountRow(row({ peer: null }), settled({ out: { state: 'notRegisteredHere' } }))
      expect(text(wrapper, 'node-unpaired-mark')).toBe('Not paired')
      expect(get(wrapper, 'node-pair').attributes('aria-label')).toBe('Pair with studio')
      expect(actions(wrapper)).toEqual(['Open', 'Remove'])
      expect(notes(wrapper)).toBe('')
      await get(wrapper, 'node-pair').trigger('click')
      expect(h.dialog.pairDirect).toHaveBeenCalledWith(B)
      expect(h.dialog.request).not.toHaveBeenCalled()
    })

    it('A4 does not answer: hollow dot, "Connection details", Open and Remove, the cause with Check again', async () => {
      const wrapper = mountRow(row(), settled(unreachable('refused')))
      expect(dot(wrapper).classes()).toContain('border-slate-400')
      expect(get(wrapper, 'node-dot').attributes('aria-label')).toBe('Not reachable now')
      expect(wrapper.findAllComponents({ name: 'NodeAutoUpdate' })).toEqual([])
      expect(summary(wrapper)).toBe('Connection details')
      expect(actions(wrapper)).toEqual(['Open', 'Remove'])
      expect(text(wrapper, 'node-line')).toContain('Not reachable. Nothing answers at that address and port.')
      await get(wrapper, 'node-fix').trigger('click')
      expect(h.list.askAgain).toHaveBeenCalledWith(B)
    })

    it('A5 needs connecting: no version and no switch, Open and Remove, the note with its code field', async () => {
      needsConnecting()
      useNodeServerUpdateStore().entries = { [B]: { connection: 'connected', status: { inPlaceUpdate: 'available' } } } as never
      const wrapper = mountRow(row())
      await flushPromises()
      expect(text(wrapper, 'node-control')).toContain('Unknown')
      expect(wrapper.findAllComponents({ name: 'NodeServerUpdate' })).toEqual([])
      expect(wrapper.findAllComponents({ name: 'NodeAutoUpdate' })).toEqual([])
      expect(actions(wrapper)).toEqual(['Open', 'Remove'])
      expect(notes(wrapper)).toContain('Needs connecting.')
      expect(wrapper.find(`[data-testid="node-access-connect-${B}"]`).exists()).toBe(true)
      // An unpaired node this desktop has no key for cannot be paired: no Pair.
      const unpaired = mountRow(row({ peer: null }), settled({ out: { state: 'notRegisteredHere' } }))
      expect(has(unpaired, 'node-pair')).toBe(false)
      expect(text(unpaired, 'node-unpaired-mark')).toBe('Not paired')
    })

    it('A6 this computer\'s own node, seen from another node\'s window: its pairing and Open only; the name is not editable', () => {
      const wrapper = mountRow(row({ isEmbedded: true, name: 'Embedded Node' }))
      expect(get(wrapper, 'node-name').element.tagName).toBe('P')
      expect(text(wrapper, 'node-control')).toContain('Unknown')
      expect(wrapper.findAllComponents({ name: 'NodeServerUpdate' })).toEqual([])
      expect(text(wrapper, 'node-paired-mark')).toBe('Paired')
      expect(actions(wrapper)).toEqual(['Open'])
    })

    it('A7 AC-014 a computer made here, running, paired or not: the word "computer", Open and no Remove', () => {
      h.computers.kept = [computer('ready')]
      const paired = mountRow(row())
      expect(text(paired, 'node-computer-label')).toBe('computer')
      expect(has(paired, 'node-computer-state')).toBe(false)
      expect(actions(paired)).toEqual(['Open'])
      expect(h.computers.observe).toHaveBeenCalled()
      // Also when it is not paired, and the pairing record therefore says nothing about it (PD-16).
      const unpaired = mountRow(row({ peer: null }), settled({ out: { state: 'notRegisteredHere' } }))
      expect(text(unpaired, 'node-computer-label')).toBe('computer')
      expect(actions(unpaired)).toEqual(['Open'])
    })

    it('A8 AC-014 a computer made here, stopped: "computer · Stopped", grey dot, Open starts it, the usual note', async () => {
      h.computers.kept = [computer('stopped')]
      const wrapper = mountRow(row(), settled(unreachable('refused')))
      expect(text(wrapper, 'node-computer-label')).toBe('computer')
      expect(text(wrapper, 'node-computer-state')).toBe('Stopped')
      expect(dot(wrapper).classes()).toContain('bg-slate-300')
      expect(actions(wrapper)).toEqual(['Open'])
      expect(text(wrapper, 'node-line')).toContain('Not reachable.')
      await get(wrapper, 'node-open').trigger('click')
      await flushPromises()
      expect(h.computers.readyForWindow).toHaveBeenCalledWith('cmp-1')
      expect(h.list.openNode).toHaveBeenCalledWith(B)
    })

    it('AC-014 until this computer\'s window knows which computers were made here, no row shows Remove', async () => {
      h.computers.status = 'loading'
      const wrapper = mountRow(row())
      expect(actions(wrapper)).toEqual(['Open'])
      h.computers.status = 'loaded'
      await flushPromises()
      expect(actions(wrapper)).toEqual(['Open', 'Remove'])
    })

    it('AC-001 AC-004 a controlled row whose record says teammate, answering or not, needing connecting or not: Open and Remove, no teammate, no owner', () => {
      const record = peerWith({ relation: 'teammate', account: 'carol@example.com' })
      for (const view of [settled(), settled(unreachable('offline'))]) {
        const wrapper = mountRow(row({ peer: record }), view)
        expect(actions(wrapper)).toEqual(['Open', 'Remove'])
        expect(wrapper.text()).not.toMatch(/Teammate|carol@example\.com/)
        expect(has(wrapper, 'node-owner')).toBe(false)
      }
      needsConnecting()
      const refused = mountRow(row({ peer: record }))
      expect(actions(refused)).toEqual(['Open', 'Remove'])
      expect(refused.text()).not.toMatch(/Teammate|carol@example\.com/)
    })

    it('a window that cannot open this node has no Open; Remove stays', () => {
      h.list.canOpen.mockReturnValue(false)
      expect(actions(mountRow(row()))).toEqual(['Remove'])
    })
  })

  describe('AC-017 AC-007 AC-008 Paired nodes', () => {
    it('B1 on another person\'s account: the account as owner, the agents, Unpair only', () => {
      const wrapper = mountRow(pairedOnly({ relation: 'teammate', account: 'bob@example.com', machine: 'm-bob', provider: 'private-network-tailscale' }), settled({ offers: twoAgents }))
      expect(text(wrapper, 'node-owner')).toBe('bob@example.com')
      expect(summary(wrapper)).toBe('2 Agents')
      expect(actions(wrapper)).toEqual(['Unpair'])
      expect(has(wrapper, 'node-paired-mark')).toBe(false)
      expect(wrapper.findAllComponents({ name: 'NodeServerUpdate' })).toEqual([])
      expect(wrapper.findAllComponents({ name: 'NodeAutoUpdate' })).toEqual([])
      expect(notes(wrapper)).toBe('')
    })

    it('B2 owner not known (request and Accept): "–" read as "Not known", Control and Unpair', () => {
      const wrapper = mountRow(pairedOnly({ relation: 'teammate' }), settled({ offers: [] }))
      expect(has(wrapper, 'node-owner')).toBe(false)
      expect(text(wrapper, 'node-control')).toContain('–Not known')
      expect(summary(wrapper)).toBe('No agents shared')
      expect(actions(wrapper)).toEqual(['Control', 'Unpair'])
      expect(get(wrapper, 'node-take-control-open').attributes('aria-label')).toBe('Control studio')
      expect(get(wrapper, 'node-unpair').attributes('aria-label')).toBe('Unpair studio')
    })

    it('B3 his own, by its record or by its account: "You", Control and Unpair', () => {
      for (const current of [pairedOnly(), pairedOnly({ relation: 'teammate', account: 'alex@example.com', machine: 'm-d' })]) {
        const wrapper = mountRow(current)
        expect(text(wrapper, 'node-owner')).toBe('You')
        expect(actions(wrapper)).toEqual(['Control', 'Unpair'])
        expect(wrapper.text()).not.toMatch(/Teammate|you[’']s/)
      }
    })

    it('B1b another account while the own one is not known (private network off): the account, Control and Unpair, the note', () => {
      setNetwork(null)
      setExtensions({ ...tailscale, enabled: false })
      const wrapper = mountRow(pairedOnly({ relation: 'teammate', account: 'bob@example.com', machine: 'm-bob', provider: 'private-network-tailscale' }))
      expect(text(wrapper, 'node-owner')).toBe('bob@example.com')
      expect(actions(wrapper)).toEqual(['Control', 'Unpair'])
      expect(text(wrapper, 'node-provider-off')).toBe('Tailscale is not on')
      expect(dot(wrapper).classes()).toContain('border-slate-400')
    })

    it('AC-008 the row of another account shows no Control while the network is still unread, also not for a moment', () => {
      setNetwork(null, false)
      expect(actions(mountRow(pairedOnly({ relation: 'teammate', account: 'bob@example.com' })))).toEqual(['Unpair'])
    })

    it('AC-008 a browser window has no Control, and no automatic-update column', () => {
      delete (window as { electronAPI?: unknown }).electronAPI
      const wrapper = mountRow(pairedOnly({ relation: 'teammate' }))
      expect(actions(wrapper)).toEqual(['Unpair'])
      expect(wrapper.find('.nr-auto').exists()).toBe(false)
    })

    it('AC-014 a paired record of a computer says "computer" also where this window did not make it', () => {
      const wrapper = mountRow(pairedOnly({ computer: true }))
      expect(text(wrapper, 'node-computer-label')).toBe('computer')
      expect(has(wrapper, 'node-computer-state')).toBe(false)
    })

    it('UI UXJ-1 Control opens the access-code form under the row and closes an open Unpair question, and the other way round', async () => {
      const wrapper = mountRow(pairedOnly({ relation: 'teammate' }))
      const form = () => wrapper.findComponent({ name: 'NodeTakeControl' })
      await get(wrapper, 'node-unpair').trigger('click')
      expect(has(wrapper, 'node-unpair-confirm')).toBe(true)
      await get(wrapper, 'node-take-control-open').trigger('click')
      expect(form().exists()).toBe(true)
      expect(has(wrapper, 'node-unpair-confirm')).toBe(false)
      expect(get(wrapper, 'node-take-control-open').attributes('aria-expanded')).toBe('true')
      await get(wrapper, 'node-unpair').trigger('click')
      expect(form().exists()).toBe(false)
      await get(wrapper, 'node-take-control-open').trigger('click')
      form().vm.$emit('close')
      await flushPromises()
      expect(form().exists()).toBe(false)
      expect(document.activeElement).toBe(get(wrapper, 'node-take-control-open').element)
    })
  })

  describe('a pair made before node keys', () => {
    const legacy = (overrides: Partial<Peer> = {}) => ({ paired: false, relation: undefined, ...overrides }) as Partial<Peer>

    it('in Controlled nodes: the mark with Pair again (one click), Open and Remove, no fixing line', async () => {
      const wrapper = mountRow(row({ peer: peerWith(legacy()) }), settled({ line: { kind: 'notRegisteredThere', tone: 'warn', fix: 'pairAgain' } }))
      expect(text(wrapper, 'node-legacy-mark')).toBe('Paired before the update')
      expect(text(wrapper, 'node-pair-again')).toBe('Pair again')
      expect(actions(wrapper)).toEqual(['Open', 'Remove'])
      expect(has(wrapper, 'node-line')).toBe(false)
      expect(has(wrapper, 'node-unpair')).toBe(false)
      await get(wrapper, 'node-pair-again').trigger('click')
      expect(h.dialog.pairDirect).toHaveBeenCalledWith(B)
    })

    it('AC-015 in Paired nodes: Control and Unpair; the question says it leaves the list; the confirmation unpairs', async () => {
      const wrapper = mountRow(pairedOnly(legacy()))
      expect(actions(wrapper)).toEqual(['Control', 'Unpair'])
      await get(wrapper, 'node-unpair').trigger('click')
      expect(get(wrapper, 'node-unpair-confirm').findAll('p').map((line) => line.text()))
        .toEqual(['Unpair studio?', 'It leaves your list.', 'To pair again, ask again and accept on studio.'])
      await get(wrapper, 'node-unpair-yes').trigger('click')
      expect(h.dialog.unpair).toHaveBeenCalledWith(B)
    })

    it('AC-015 while Pair again waits: Cancel in the column and no Unpair', async () => {
      const network = usePrivateNetworkNodesStore()
      network.phases = { [B]: 'waiting' }
      const cancel = vi.spyOn(network, 'cancel').mockResolvedValue(undefined as never)
      try {
        const wrapper = mountRow(pairedOnly(legacy()))
        expect(text(wrapper, 'node-paired')).toContain('Waiting to be accepted on that node')
        expect(actions(wrapper)).toEqual(['Control'])
        await get(wrapper, 'node-legacy-cancel').trigger('click')
        expect(cancel).toHaveBeenCalledWith(B)
      } finally {
        network.phases = {}
      }
    })

    it('autobyteus-944 AC-011 Pair again with a node this app does not control waits for this node\'s answer about the address, then asks to allow or pairs', async () => {
      const network = usePrivateNetworkNodesStore()
      let answer!: (needs: boolean) => void
      const needs = vi.spyOn(network, 'needsLocalAllow').mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
      const requestPair = vi.spyOn(network, 'requestPair').mockResolvedValue('waiting')
      const wrapper = mountRow(pairedOnly(legacy()))
      await get(wrapper, 'node-pair-again').trigger('click')
      expect(needs).toHaveBeenCalledWith('192.0.2.31:29695')
      expect(text(wrapper, 'node-pairing')).toContain('Pairing')
      expect(requestPair).not.toHaveBeenCalled()
      answer(true)
      await flushPromises()
      expect(wrapper.find('[data-testid="local-allow-prompt"]').exists()).toBe(true)
      expect(requestPair).not.toHaveBeenCalled()
      needs.mockResolvedValueOnce(false)
      await get(wrapper, 'node-pair-again').trigger('click')
      await flushPromises()
      expect(requestPair).toHaveBeenCalledWith(expect.objectContaining({ key: B, nodeId: B }), expect.any(Function))
      needs.mockRejectedValueOnce(new Error('no answer'))
      requestPair.mockClear()
      await get(wrapper, 'node-pair-again').trigger('click')
      await flushPromises()
      expect([requestPair.mock.calls.length, h.list.askAgain.mock.calls.length]).toEqual([0, 1])
      expect(h.dialog.pairDirect).not.toHaveBeenCalled()
    })
  })

  describe('AC-005 Unpair', () => {
    const question = async (current: Row, view: RowView = settled()) => {
      const wrapper = mountRow(current, view)
      await get(wrapper, 'node-unpair').trigger('click')
      return { wrapper, lines: get(wrapper, 'node-unpair-confirm').findAll('p').map((line) => line.text()) }
    }
    const ends = 'Agents on the two nodes stop working together.'

    it('says in two lines what ends and what he can do after it, for each kind of row', async () => {
      expect((await question(row())).lines).toEqual(['Unpair studio?', ends, 'You still control it and can pair it again.'])
      expect((await question(row(), settled(unreachable('offline')))).lines).toEqual(['Unpair studio?', ends, 'You still control it. Pair it again when it answers.'])
      expect((await question(pairedOnly({ relation: 'teammate' }))).lines).toEqual(['Unpair studio?', ends, 'To pair again, ask again and accept on studio.'])
      needsConnecting()
      expect((await question(row())).lines).toEqual(['Unpair studio?', ends, 'It stays in your list. Connect it before you pair it again.'])
    })

    it('has the focus on Cancel; Cancel and Esc put it back on Unpair and change nothing; a controlled row hides the link while it asks', async () => {
      const { wrapper } = await question(row(), settled({ offers: twoAgents }))
      await flushPromises()
      expect(document.activeElement).toBe(get(wrapper, 'node-unpair-cancel').element)
      expect(has(wrapper, 'node-unpair')).toBe(false)
      expect(wrapper.find(`[data-testid="node-offer-${B}-toggle"]`).exists()).toBe(false)
      await get(wrapper, 'node-unpair-cancel').trigger('click')
      await flushPromises()
      expect(document.activeElement).toBe(get(wrapper, 'node-unpair').element)
      await get(wrapper, 'node-unpair').trigger('click')
      await get(wrapper, 'node-unpair-confirm').trigger('keydown', { key: 'Escape' })
      await flushPromises()
      expect(has(wrapper, 'node-unpair-confirm')).toBe(false)
      expect(document.activeElement).toBe(get(wrapper, 'node-unpair').element)
      expect(h.dialog.unpair).not.toHaveBeenCalled()

      const other = (await question(pairedOnly({ relation: 'teammate' }))).wrapper
      expect(has(other, 'node-unpair')).toBe(true)
      await get(other, 'node-unpair-cancel').trigger('click')
      await flushPromises()
      expect(document.activeElement).toBe(get(other, 'node-unpair').element)
    })

    it('the confirmation unpairs through the dialog store', async () => {
      const { wrapper } = await question(row())
      await get(wrapper, 'node-unpair-yes').trigger('click')
      expect(h.dialog.unpair).toHaveBeenCalledWith(B)
      expect(has(wrapper, 'node-unpair-confirm')).toBe(false)
    })
  })

  describe('AC-013 while a pairing changes', () => {
    it('shows only "Unpairing…" or "Pairing…", and no note about the pairing', async () => {
      setExtensions({ ...tailscale, enabled: false })
      h.list.movedFromPaired = { [B]: true }
      const wrapper = mountRow(row({ peer: peerWith({ machine: 'm-b', provider: 'private-network-tailscale' }) }),
        settled({ out: { state: 'notRegisteredThere' }, line: { kind: 'notRegisteredThere', tone: 'warn', fix: 'pairAgain' }, offers: twoAgents }))
      expect(has(wrapper, 'node-line')).toBe(true)
      expect(has(wrapper, 'node-provider-off')).toBe(true)
      expect(has(wrapper, 'node-moved')).toBe(true)
      for (const [change, words] of [['unpairing', 'Unpairing…'], ['pairing', 'Pairing…']] as const) {
        h.dialog.changes = { [B]: change }
        await flushPromises()
        expect(text(wrapper, 'node-paired')).toContain(words)
        expect(notes(wrapper)).toBe('')
        expect(has(wrapper, 'node-unpair')).toBe(false)
        expect(has(wrapper, 'node-pair')).toBe(false)
        expect(wrapper.find(`[data-testid="node-offer-${B}-toggle"]`).exists()).toBe(false)
      }
    })

    it('a paired row that is being unpaired offers nothing more to unpair', () => {
      h.dialog.changes = { [B]: 'unpairing' }
      expect(actions(mountRow(pairedOnly({ relation: 'teammate' })))).toEqual(['Control'])
    })
  })

  describe('AC-010 a row that came from Paired nodes', () => {
    it('is brought into view with the focus, once, and says that it is controlled and still paired', async () => {
      const scroll = vi.fn()
      const original = HTMLElement.prototype.scrollIntoView
      HTMLElement.prototype.scrollIntoView = scroll
      try {
        h.list.movedFromPaired = { [B]: true }
        h.list.arrivedKey = B
        const wrapper = mountRow(row())
        await flushPromises()
        expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' })
        expect(document.activeElement).toBe(get(wrapper, 'node-row').element)
        expect(get(wrapper, 'node-row').attributes('tabindex')).toBe('-1')
        expect(h.list.arrivedKey).toBeNull()
        expect(get(wrapper, 'node-moved').attributes('role')).toBe('status')
        expect(text(wrapper, 'node-moved')).toBe('You now control studio. It is still paired.')
        // The question takes its place while he is asked about Unpair.
        await get(wrapper, 'node-unpair').trigger('click')
        expect(has(wrapper, 'node-moved')).toBe(false)
      } finally {
        HTMLElement.prototype.scrollIntoView = original
      }
    })

    it('highlights the row the list flashes; a row that did not come from there takes no focus and says nothing', async () => {
      h.list.flashKey = B
      const wrapper = mountRow(row())
      await flushPromises()
      expect(get(wrapper, 'node-row').classes()).toContain('bg-blue-50/70')
      expect(document.activeElement).not.toBe(get(wrapper, 'node-row').element)
      expect(has(wrapper, 'node-moved')).toBe(false)
    })
  })

  describe('notes', () => {
    it('a check says how long it may take only after 3 s', async () => {
      vi.useFakeTimers()
      const wrapper = mountRow(row({ peer: null }), settled({ checking: true }))
      expect(has(wrapper, 'node-line')).toBe(false)
      expect(get(wrapper, 'node-pair').attributes('disabled')).toBeDefined()
      expect(get(wrapper, 'node-dot').attributes('aria-label')).toBe('Checking')
      await vi.advanceTimersByTimeAsync(3_000)
      expect(text(wrapper, 'node-line')).toBe('Checking studio… up to 20 seconds.')
      h.list.views[B] = settled()
      await vi.advanceTimersByTimeAsync(0)
      expect(has(wrapper, 'node-line')).toBe(false)
    })

    it('not paired there: an amber line with Pair again, which opens the finish confirmation', async () => {
      const wrapper = mountRow(row(), settled({ out: { state: 'notRegisteredThere' }, offers: null, line: { kind: 'notRegisteredThere', tone: 'warn', fix: 'pairAgain' } }))
      expect(text(wrapper, 'node-line')).toMatch(/^studio doesn't know this node yet\.\s*Pair again$/)
      expect(get(wrapper, 'node-line').html()).toContain('amber')
      await get(wrapper, 'node-fix').trigger('click')
      expect(h.dialog.request).toHaveBeenCalledWith('finish', B)
    })

    it('a different node: red dot and line; Change address opens the details with the address editor', async () => {
      const wrapper = mountRow(row(), settled({ different: true, out: { state: 'different' }, offers: null, line: { kind: 'different', tone: 'error', fix: 'changeAddress' } }))
      expect(dot(wrapper).classes()).toContain('bg-red-500')
      expect(text(wrapper, 'node-line')).toContain('A different node answers at this address.')
      await get(wrapper, 'node-fix').trigger('click')
      await flushPromises()
      expect(h.list.expanded[B]).toBe(true)
      expect((get(wrapper, 'node-address-input').element as HTMLInputElement).value).toBe('http://192.0.2.31:29695')
    })

    it('a step not finished: its cause and Try again; a name taken there names the name', async () => {
      const refused = mountRow(row(), settled({ line: { kind: 'partial', tone: 'warn', fix: 'tryAgain', error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'refused' } } }))
      expect(text(refused, 'node-line')).toContain('Paired here, but not finished on studio. Nothing answers at that address and port.')
      await get(refused, 'node-fix').trigger('click')
      expect(h.dialog.request).toHaveBeenCalledWith('finish', B)
      const taken = mountRow(row({ name: 'mu' }), settled({ line: { kind: 'partial', tone: 'warn', fix: 'tryAgain', error: { code: 'PEER_NAME_TAKEN', message: 'x' }, stepName: 'Embedded Node' } }))
      expect(text(taken, 'node-line')).toContain('Paired here, but not finished on mu. mu already has a node named Embedded Node.')
      expect(text(taken, 'node-line')).toContain('Try again')
    })

    it('autobyteus-661 REQ-017: a peer online on the private network that does not answer says so as a guess; an offline one says offline', () => {
      expect(text(mountRow(row(), settled(unreachable('possiblyBlocked'))), 'node-line')).toContain('studio is online on your private network but doesn’t answer AutoByteus.')
      expect(text(mountRow(row(), settled(unreachable('offline'))), 'node-line')).toContain('studio is offline on your private network.')
    })

    it('autobyteus-737 REQ-016 AC-017: a pair over a provider that is not on says so; an unreachable line already says enough', async () => {
      const current = row({ peer: peerWith({ machine: null, provider: 'private-network-tailscale' }) })
      const wrapper = mountRow(current)
      expect(has(wrapper, 'node-provider-off')).toBe(false)
      setExtensions({ ...tailscale, enabled: false })
      await flushPromises()
      expect(text(wrapper, 'node-provider-off')).toBe('Tailscale is not on')
      // A provider no longer installed is named by its id and is not on.
      setExtensions()
      await flushPromises()
      expect(text(wrapper, 'node-provider-off')).toBe('private-network-tailscale is not on')
      expect(has(mountRow(current, settled(unreachable())), 'node-provider-off')).toBe(false)
    })
  })

  describe('autobyteus-944 AC-011 a one-click Pair over the local network', () => {
    it('asks on its own row: Allow goes on, Cancel changes nothing', async () => {
      const wrapper = mountRow(row({ peer: null }))
      expect(wrapper.find('[data-testid="local-allow-prompt"]').exists()).toBe(false)
      h.dialog.allowFirst = { key: 'another-row', then: 'pair' }
      await flushPromises()
      expect(wrapper.find('[data-testid="local-allow-prompt"]').exists()).toBe(false)
      h.dialog.allowFirst = { key: B, then: 'pair' }
      await flushPromises()
      expect(wrapper.get('[data-testid="local-allow-prompt"]').text()).toContain('the other node’s answer comes back here')
      await wrapper.get('[data-testid="local-allow-prompt"] button:last-of-type').trigger('click')
      expect(h.dialog.cancelAllow).toHaveBeenCalledTimes(1)
      expect(h.dialog.allowed).not.toHaveBeenCalled()
      const allowLocal = vi.spyOn(usePrivateNetworkNodesStore(), 'allowLocal').mockResolvedValue()
      await wrapper.get('[data-testid="local-allow-pair"]').trigger('click')
      await flushPromises()
      expect(allowLocal).toHaveBeenCalled()
      expect(h.dialog.allowed).toHaveBeenCalledTimes(1)
    })
  })

  describe('the row\'s other functions', () => {
    it('TR-020 Remove opens the Remove dialog', async () => {
      const wrapper = mountRow(row())
      await get(wrapper, 'node-remove').trigger('click')
      expect(h.dialog.request).toHaveBeenCalledWith('remove', B)
    })

    it('shows the server version and its notice for a controlled remote node only', () => {
      expect(mountRow(row()).findAllComponents({ name: 'NodeServerUpdate' })).toHaveLength(2)
      expect(mountRow(row({ isEmbedded: true })).findAllComponents({ name: 'NodeServerUpdate' })).toHaveLength(0)
      expect(mountRow(pairedOnly()).findAllComponents({ name: 'NodeServerUpdate' })).toHaveLength(0)
    })

    it('labels a computer by the app\'s rem scale, not by pixels (autobyteus-670 REQ-002)', () => {
      const wrapper = mountRow(row({ peer: peerWith({ computer: true }) }))
      const label = get(wrapper, 'node-computer-label').element.parentElement!
      expect(label.className).toContain('text-sm')
      expect(label.className).not.toMatch(/text-\[\d+px\]/)
      expect(h.computers.observe).toHaveBeenCalled()
    })

    it('363 TR-902: the agents open the list and the connection details under the row; the names are its tooltip', async () => {
      const wrapper = mountRow(row(), settled({ offers: twoAgents }))
      const toggle = wrapper.get(`[data-testid="node-offer-${B}-toggle"]`)
      expect(toggle.attributes()).toMatchObject({ title: 'Editor, Writer', 'aria-expanded': 'false' })
      expect(has(wrapper, 'node-details')).toBe(false)
      await toggle.trigger('click')
      expect(h.list.expanded[B]).toBe(true)
      const panel = get(wrapper, 'node-details')
      expect(panel.find(`[data-testid="node-offer-${B}-list"]`).exists()).toBe(true)
      expect(panel.find(`[data-testid="node-directions-${B}"]`).exists()).toBe(true)
    })

    it('VIS-010: rename by clicking the name; a name used by another node keeps the field with its message; Esc cancels', async () => {
      h.list.renameNode.mockResolvedValueOnce({ ok: false, error: 'taken' })
      const wrapper = mountRow(row())
      await get(wrapper, 'node-name').trigger('click')
      const input = get(wrapper, 'node-rename-input')
      await input.setValue('docker')
      await input.trigger('keydown', { key: 'Enter' })
      await flushPromises()
      expect(h.list.renameNode).toHaveBeenCalledWith(B, 'docker')
      expect(text(wrapper, 'node-rename-error')).toBe('Another node is already named docker.')
      await get(wrapper, 'node-rename-input').trigger('keydown', { key: 'Escape' })
      expect(has(wrapper, 'node-rename-input')).toBe(false)
    })
  })
})
