import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import type { NodeRow as Row, RowView } from '~/stores/nodeRowStatus'

const h = vi.hoisted(() => ({ list: null as any, dialog: null as any }))
vi.mock('~/stores/nodeListStore', () => ({ useNodeListStore: () => h.list }))
vi.mock('~/stores/nodeChangeDialogStore', () => ({ useNodeChangeDialogStore: () => h.dialog }))

import NodeRow from '../../NodeRow.vue'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'

/**
 * one-nodes-tab UIS-002 (VIS-013, VIS-015, VIS-019, VIS-024, VIS-027): one row per node, one line, one fixing button.
 * 363 (manage-nodes-professional): the row's cells, the capsule, notices with tone icons instead of text marks, the offer
 * toggle and its panel, the server cell and notice.
 */

const B = 'srv_studioBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const peer = { nodeId: B, name: 'studio', address: 'http://192.168.2.31:29695', machine: null, account: null, provider: null, relation: 'own' as const,
  computer: false, addedAt: 'x', paired: true }
const row = (overrides: Partial<Row> = {}): Row => ({
  key: B, nodeId: B, entryIds: ['remote-1'], windowAddress: 'http://192.168.2.31:29695', peer, name: 'studio', isEmbedded: false, ...overrides,
})
const settled = (overrides: Partial<RowView> = {}): RowView => ({
  checking: false, reachable: true, different: false, out: { state: 'working' }, in: { state: 'working' }, line: null, offers: [], ...overrides,
})
const mountRow = (current: Row, view: RowView) => {
  h.list.views[current.key] = view
  // The server version line has its own tests (NodeServerUpdate.spec.ts).
  return mount(NodeRow, { props: { row: current }, global: { stubs: { NodeServerUpdate: true } } })
}
const get = (wrapper: ReturnType<typeof mountRow>, id: string) => wrapper.get(`[data-testid="${id}-${B}"]`)
/** The line's text as it reads (HTML collapses whitespace). */
const line = (wrapper: ReturnType<typeof mountRow>) => get(wrapper, 'node-line').text().replace(/\s+/g, ' ')
const summary = (wrapper: ReturnType<typeof mountRow>) => wrapper.get(`[data-testid="node-offer-${B}-summary"]`).text()
/** The tone icon of the row's notice: the warn triangle, or the circle of the other tones. */
const noticeIcon = (wrapper: ReturnType<typeof mountRow>) => get(wrapper, 'node-line').find('svg[aria-hidden="true"]')

describe('NodeRow', () => {
  beforeEach(() => {
    h.list = reactive({
      views: {} as Record<string, RowView>, facts: {}, expanded: {}, flashKey: null, thisName: 'Embedded Node', thisNodeId: 'srv_a',
      canOpen: vi.fn(() => true), openNode: vi.fn(), askAgain: vi.fn(), renameNode: vi.fn(), changeAddress: vi.fn(), unfinishedStepOf: vi.fn(() => null),
    })
    h.dialog = reactive({ preparing: null, request: vi.fn(), pairing: [] as string[], pairDirect: vi.fn(), unpairDirect: vi.fn(),
      allowFirst: null as { key: string; then: string } | null, allowed: vi.fn(), cancelAllow: vi.fn() })
  })

  it('working and paired: green dot, the Paired mark with Unpair, Open and Remove icons, the address without scheme, the offer summary', () => {
    const wrapper = mountRow(row(), settled({ offers: [{ name: 'Writer', kind: 'agent' }] }))
    expect(get(wrapper, 'node-dot').attributes('aria-label')).toBe('Reachable now')
    expect(get(wrapper, 'node-url').text()).toBe('192.168.2.31:29695')
    expect(get(wrapper, 'node-paired-mark').text()).toBe('Paired')
    expect(get(wrapper, 'node-paired').text()).toContain('Agents on both nodes can work together.')
    expect(wrapper.find(`[data-testid="node-pair-${B}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="node-agents-switch-${B}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="node-disconnect-${B}"]`).exists()).toBe(false)
    expect(get(wrapper, 'node-open').attributes('aria-label')).toBe('Open studio in its own window')
    expect(get(wrapper, 'node-remove').attributes('aria-label')).toBe('Remove studio from this AutoByteus')
    expect(wrapper.find(`[data-testid="node-line-${B}"]`).exists()).toBe(false)
    expect(summary(wrapper)).toBe('1 Agent')
  })

  it('labels a computer peer "computer" next to its name, and a normal peer not', () => {
    const computer = mountRow(row({ peer: { ...peer, name: 'cmp_0a1b2c3d4e', computer: true }, name: 'cmp_0a1b2c3d4e' }), settled())
    expect(get(computer, 'node-computer-label').text()).toBe('computer')
    // autobyteus-670 REQ-002: it sizes by the app's rem scale (11 px at the default Text size, 100% = 16 px), not by pixels.
    const classes = get(computer, 'node-computer-label').classes()
    expect(classes).toContain('text-[0.6875rem]')
    expect(classes.filter((name) => /^text-\[\d+px\]$/.test(name))).toEqual([])
    const normal = mountRow(row(), settled())
    expect(normal.find(`[data-testid="node-computer-label-${B}"]`).exists()).toBe(false)
  })

  it('shows the server version line for a remote node only', () => {
    expect(mountRow(row(), settled()).findComponent({ name: 'NodeServerUpdate' }).exists()).toBe(true)
    expect(mountRow(row({ isEmbedded: true }), settled()).findComponent({ name: 'NodeServerUpdate' }).exists()).toBe(false)
  })

  it('checking: spinner dot, "Checking … up to 20 seconds.", Pair disabled', () => {
    const wrapper = mountRow(row({ peer: null }), settled({ checking: true }))
    expect(get(wrapper, 'node-line').text()).toBe('Checking studio… up to 20 seconds.')
    expect(get(wrapper, 'node-pair').attributes('disabled')).toBeDefined()
  })

  it('not paired there: amber line; Pair again opens the finish confirmation; connection details instead of the counts', async () => {
    const wrapper = mountRow(row(), settled({ out: { state: 'notRegisteredThere' }, offers: null, line: { kind: 'notRegisteredThere', tone: 'warn', fix: 'pairAgain' } }))
    expect(line(wrapper)).toBe("studio doesn't know this node yet.Pair again")
    expect(noticeIcon(wrapper).find('path').attributes('d')).toBe('M10 3.4 17.6 16.6H2.4L10 3.4Z')
    expect(get(wrapper, 'node-line').classes()).toContain('bg-amber-50')
    expect(summary(wrapper)).toBe('Connection details')
    await get(wrapper, 'node-fix').trigger('click')
    expect(h.dialog.request).toHaveBeenCalledWith('finish', B)
  })

  it('a different node: red dot and line; Change address opens the details with the address editor', async () => {
    const wrapper = mountRow(row(), settled({ different: true, out: { state: 'different' }, offers: null, line: { kind: 'different', tone: 'error', fix: 'changeAddress' } }))
    expect(get(wrapper, 'node-dot').find('span').classes()).toContain('bg-red-500')
    expect(get(wrapper, 'node-line').text()).toContain('A different node answers at this address.')
    await get(wrapper, 'node-fix').trigger('click')
    await flushPromises()
    expect(h.list.expanded[B]).toBe(true)
    expect((get(wrapper, 'node-address-input').element as HTMLInputElement).value).toBe('http://192.168.2.31:29695')
  })

  it('VIS-013: not reachable and not paired: hollow dot, the cause, Check again; Pair is disabled with its reason', async () => {
    const wrapper = mountRow(row({ peer: null }), settled({ reachable: false, out: { state: 'notRegisteredHere' }, line: { kind: 'unreachable', tone: 'info', fix: 'checkAgain', cause: 'refused', host: 'localhost:8005' } }))
    expect(get(wrapper, 'node-dot').attributes('aria-label')).toBe('Not reachable now')
    expect(line(wrapper)).toBe('Not reachable. Nothing answers at that address and port.Check again')
    expect(get(wrapper, 'node-line').classes()).toEqual(expect.arrayContaining(['border-slate-200', 'bg-slate-50']))
    expect(noticeIcon(wrapper).find('circle').exists()).toBe(true)
    const pair = get(wrapper, 'node-pair')
    expect(pair.attributes('disabled')).toBeDefined()
    expect(pair.attributes('title')).toBe('studio is not reachable, so it cannot be paired now.')
    await get(wrapper, 'node-fix').trigger('click')
    expect(h.list.askAgain).toHaveBeenCalledWith(B)
  })

  it('autobyteus-661 REQ-017: a peer online on the private network that does not answer says so as a guess; an offline one says offline', () => {
    const blocked = mountRow(row(), settled({ reachable: false, out: { state: 'unreachable' }, line: { kind: 'unreachable', tone: 'info', fix: 'checkAgain', cause: 'possiblyBlocked' } }))
    expect(line(blocked)).toBe('Not reachable. studio is online on your private network but doesn’t answer AutoByteus. Your tailnet’s access rules may block it.Check again')
    const offline = mountRow(row(), settled({ reachable: false, out: { state: 'unreachable' }, line: { kind: 'unreachable', tone: 'info', fix: 'checkAgain', cause: 'offline' } }))
    expect(line(offline)).toBe('Not reachable. studio is offline on your private network.Check again')
  })

  it('VIS-015: a step not finished: amber line with its cause and Try again', async () => {
    const wrapper = mountRow(row(), settled({ out: { state: 'notRegisteredThere' }, offers: null,
      line: { kind: 'partial', tone: 'warn', fix: 'tryAgain', error: { code: 'PEER_UNREACHABLE', message: 'x', reason: 'refused' } } }))
    expect(line(wrapper)).toContain('Paired here, but not finished on studio. Nothing answers at that address and port.')
    await get(wrapper, 'node-fix').trigger('click')
    expect(h.dialog.request).toHaveBeenCalledWith('finish', B)
  })

  it('VIS-015 / § Naming Rule 4: a name taken there between plan and run names the name on the row\'s line', () => {
    const wrapper = mountRow(row({ name: 'mu' }), settled({ out: { state: 'working' }, in: { state: 'notRegisteredThere' }, offers: null,
      line: { kind: 'partial', tone: 'warn', fix: 'tryAgain', error: { code: 'PEER_NAME_TAKEN', message: 'x' }, stepName: 'Embedded Node' } }))
    expect(line(wrapper)).toContain('Paired here, but not finished on mu. mu already has a node named Embedded Node.')
    expect(line(wrapper)).toContain('Try again')
  })

  it('UI-001 an unpaired controlled row has exactly one Pair: its own; the line keeps its text without a button', () => {
    const wrapper = mountRow(row({ peer: null }), settled({ out: { state: 'notRegisteredHere' }, line: { kind: 'agentsOff', tone: 'info', fix: null } }))
    const pairs = wrapper.findAll('button').filter((button) => button.text().trim() === 'Pair')
    expect(pairs).toHaveLength(1)
    expect(pairs[0]!.attributes('data-testid')).toBe(`node-pair-${B}`)
    expect(wrapper.find(`[data-testid="node-fix-${B}"]`).exists()).toBe(false)
    expect(line(wrapper)).toContain("Agents here can't work with studio yet.")
  })

  it('UI-001 an unpaired row that needs connecting shows Connect (the notice) and no Pair, neither the row\'s nor the line\'s', () => {
    useNodeAccessStore().states = { 'remote-1': 'needs_connecting' }
    try {
      const wrapper = mountRow(row({ peer: null }), settled({ out: { state: 'notRegisteredHere' }, line: { kind: 'agentsOff', tone: 'info', fix: null } }))
      expect(wrapper.find(`[data-testid="node-access-connect-${B}"]`).exists()).toBe(true)
      expect(wrapper.find(`[data-testid="node-pair-${B}"]`).exists()).toBe(false)
      expect(wrapper.find(`[data-testid="node-fix-${B}"]`).exists()).toBe(false)
      expect(wrapper.findAll('button').filter((button) => button.text().trim() === 'Pair')).toHaveLength(0)
    } finally {
      useNodeAccessStore().states = {}
    }
  })

  it('TR-011 not paired: Pair is one click for a node this AutoByteus controls (no confirmation); Pairing… while it runs', async () => {
    const wrapper = mountRow(row({ peer: null }), settled({ out: { state: 'notRegisteredHere' }, line: { kind: 'agentsOff', tone: 'info', fix: null } }))
    expect(get(wrapper, 'node-pair').attributes('aria-label')).toBe('Pair with studio')
    await get(wrapper, 'node-pair').trigger('click')
    expect(h.dialog.pairDirect).toHaveBeenCalledWith(B)
    expect(h.dialog.request).not.toHaveBeenCalled()
    h.dialog.pairing = [B]
    await flushPromises()
    expect(get(wrapper, 'node-pairing').text()).toBe('Pairing…')
  })

  it('TR-019 Unpair asks below the row, then unpairs both sides; TR-020 the trash icon opens Remove', async () => {
    const wrapper = mountRow(row(), settled())
    await get(wrapper, 'node-unpair').trigger('click')
    expect(get(wrapper, 'node-unpair-confirm').text()).toContain('Unpair studio?')
    await get(wrapper, 'node-unpair-yes').trigger('click')
    await flushPromises()
    expect(h.dialog.unpairDirect).toHaveBeenCalledWith(B)
    await get(wrapper, 'node-remove').trigger('click')
    expect(h.dialog.request.mock.calls).toEqual([['remove', B]])
  })

  it('someone else\'s node (paired only): teammate line, no Open, no Remove, no server version; over the private network it is tagged', () => {
    const teammate = row({ entryIds: [], peer: { ...peer, relation: 'teammate', account: 'carol@example.com', machine: 'm-carol', provider: 'private-network-tailscale' } })
    const wrapper = mountRow(teammate, settled())
    expect(get(wrapper, 'node-paired').text()).toContain('carol@example.com')
    // Before the node's extension list is read, the provider is named by its id, and nothing says it is off.
    expect(get(wrapper, 'node-private').text()).toBe('Paired over private-network-tailscale')
    expect(wrapper.find(`[data-testid="node-provider-off-${B}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="node-open-${B}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="node-remove-${B}"]`).exists()).toBe(false)
    expect(wrapper.findAllComponents({ name: 'NodeServerUpdate' })).toEqual([])
  })

  it('autobyteus-737 REQ-016 AC-017: a peer paired over a provider says which one, and says when that provider is not on', async () => {
    const extensions = useExtensionsStore()
    const tailscale = { id: 'private-network-tailscale', name: 'Tailscale', provides: 'private-network', state: 'installed', enabled: true,
      translations: { 'zh-CN': { name: 'Tailscale', description: '' } } }
    extensions.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [tailscale] } as never
    const overTailscale = row({ entryIds: [], peer: { ...peer, account: 'alex@example.com', machine: 'm-b', provider: 'private-network-tailscale' } })
    const on = mountRow(overTailscale, settled())
    expect(get(on, 'node-private').text()).toBe('Paired over Tailscale')
    expect(on.find(`[data-testid="node-provider-off-${B}"]`).exists()).toBe(false)
    extensions.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [{ ...tailscale, enabled: false }] } as never
    const off = mountRow(overTailscale, settled())
    expect(get(off, 'node-provider-off').text()).toBe('Tailscale is not on')
    // A provider no longer installed is named by its id and is not on.
    extensions.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [] } as never
    expect(get(mountRow(overTailscale, settled()), 'node-provider-off').text()).toBe('private-network-tailscale is not on')
    // Paired by plain address: no provider tag at all.
    expect(mountRow(row({ entryIds: [] }), settled()).find(`[data-testid="node-private-${B}"]`).exists()).toBe(false)
  })

  it('autobyteus-736 VIS-015 VIS-044: a peer paired over Your VPN (provider, no machine) is tagged; while Your VPN is not on it says so with the hollow dot', async () => {
    const extensions = useExtensionsStore()
    const ownVpn = { id: 'private-network-own-vpn', name: 'Your VPN', provides: 'private-network', networkKind: 'routed', state: 'installed', enabled: true, translations: null }
    extensions.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [ownVpn] } as never
    const overVpn = row({ entryIds: [], peer: { ...peer, relation: 'teammate', address: 'http://10.77.0.5:29695', machine: null, account: null, provider: 'private-network-own-vpn' } })
    const on = mountRow(overVpn, settled())
    expect(get(on, 'node-private').text()).toBe('Paired over Your VPN')
    expect(on.find(`[data-testid="node-provider-off-${B}"]`).exists()).toBe(false)
    extensions.list = { catalog: 'verified', platform: 'darwin-arm64', extensions: [{ ...ownVpn, enabled: false }] } as never
    const off = mountRow(overVpn, settled())
    expect(get(off, 'node-provider-off').text()).toBe('Your VPN is not on')
    const dot = get(off, 'node-dot')
    expect(dot.attributes('aria-label')).toBe('Not reachable now')
    expect(dot.find('span').classes()).toContain('border-slate-400')
  })

  it('autobyteus-661 CR-T6-006: whose node it is comes from the pairing record only; peer-only own rows read own; nothing reads "you\'s"', async () => {
    const network = usePrivateNetworkNodesStore()
    network.overview = { state: 'joined', message: '', machine: { name: 'home-mac', ip: '100.88.10.10', id: 'm', account: 'alex@example.com' }, machines: [], possiblyBlocked: [] } as never
    const peerOnly = (relation: 'own' | 'teammate', account: string | null, machine: string | null) => row({ entryIds: [], peer: { ...peer, relation, account, machine, provider: machine ? 'private-network-tailscale' : null } })
    const texts = async (current: Row) => {
      const wrapper = mountRow(current, settled())
      const paired = get(wrapper, 'node-paired').text()
      await get(wrapper, 'node-unpair').trigger('click')
      return { wrapper, paired, unpair: get(wrapper, 'node-unpair-confirm').text() }
    }
    // Own, paired by an own grant, not in this desktop's list: own over the private network (the owner's account) and by address.
    for (const current of [peerOnly('own', 'alex@example.com', 'm-b'), peerOnly('own', null, null)]) {
      const { wrapper, paired, unpair } = await texts(current)
      expect(paired).toContain('Agents on both nodes can work together.')
      expect(paired).not.toContain('Teammate')
      expect(unpair).toContain('It leaves your list')
      // Not controlled from this desktop: no owner actions.
      expect(wrapper.find(`[data-testid="node-open-${B}"]`).exists()).toBe(false)
      expect(wrapper.find(`[data-testid="node-remove-${B}"]`).exists()).toBe(false)
      expect(wrapper.text()).not.toMatch(/you[’']s/)
    }
    // Someone else's: the teammate line with their account; a teammate record on the owner's own account never reads "you's".
    const carol = await texts(peerOnly('teammate', 'carol@example.com', 'm-c'))
    expect(carol.paired).toContain('Teammate · carol@example.com’s node · peer only')
    expect(carol.unpair).toContain('carol@example.com’s node has to ask to pair again')
    const ownAccount = await texts(peerOnly('teammate', 'alex@example.com', 'm-d'))
    expect(ownAccount.paired).toContain('Teammate · peer only')
    expect(ownAccount.wrapper.text()).not.toMatch(/you[’']s/)
    // An own node this desktop controls: the own line and its owner actions, as before.
    const controlled = mountRow(row({ peer: { ...peer, relation: 'own', account: 'alex@example.com', machine: 'm-b', provider: 'private-network-tailscale' } }), settled())
    expect(get(controlled, 'node-paired').text()).not.toContain('Teammate')
    expect(controlled.find(`[data-testid="node-remove-${B}"]`).exists()).toBe(true)
  })

  // autobyteus-950: paired by a request the other owner accepted (`teammate` on both), then added with its access code.
  it('autobyteus-950 AC-001 AC-005 a controlled node whose pair says teammate has Open, Remove and its server version, is no teammate, and Unpair keeps it in the list', async () => {
    const wrapper = mountRow(row({ peer: { ...peer, relation: 'teammate' } }), settled())
    expect(get(wrapper, 'node-paired').text()).toContain('Agents on both nodes can work together.')
    expect(get(wrapper, 'node-paired').text()).not.toContain('Teammate')
    expect(get(wrapper, 'node-open').attributes('aria-label')).toBe('Open studio in its own window')
    expect(wrapper.find(`[data-testid="node-remove-${B}"]`).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'NodeServerUpdate' }).exists()).toBe(true)
    await get(wrapper, 'node-unpair').trigger('click')
    expect(get(wrapper, 'node-unpair-confirm').text()).toContain('It stays in your Nodes list, and you can pair it again.')
  })

  it('autobyteus-950 AC-004 such a node that does not answer, or needs connecting, keeps Open and Remove', async () => {
    const record = { ...peer, relation: 'teammate' as const, account: 'carol@example.com' }
    const away = mountRow(row({ peer: record }), settled({ reachable: false, out: { state: 'unreachable' }, offers: null,
      line: { kind: 'unreachable', tone: 'info', fix: 'checkAgain', cause: 'offline' } }))
    expect(away.find(`[data-testid="node-open-${B}"]`).exists()).toBe(true)
    expect(get(away, 'node-paired').text()).not.toContain('Teammate')
    await get(away, 'node-remove').trigger('click')
    expect(h.dialog.request).toHaveBeenCalledWith('remove', B)

    useNodeAccessStore().states = { 'remote-1': 'needs_connecting' }
    try {
      const refused = mountRow(row({ peer: record }), settled())
      expect(refused.find(`[data-testid="node-open-${B}"]`).exists()).toBe(true)
      expect(refused.find(`[data-testid="node-remove-${B}"]`).exists()).toBe(true)
      expect(get(refused, 'node-paired').text()).not.toContain('Teammate')
    } finally {
      useNodeAccessStore().states = {}
    }
  })

  it('D-3 a pairing made before node keys: Pair again (own node: one click), no fixing line', async () => {
    const wrapper = mountRow(row({ peer: { ...peer, paired: false } }), settled({ line: { kind: 'notRegisteredThere', tone: 'warn', fix: 'pairAgain' } }))
    expect(get(wrapper, 'node-legacy-mark').text()).toBe('Paired before the update')
    expect(get(wrapper, 'node-pair-again').text()).toBe('Pair again')
    expect(wrapper.find(`[data-testid="node-line-${B}"]`).exists()).toBe(false)
    await get(wrapper, 'node-pair-again').trigger('click')
    expect(h.dialog.pairDirect).toHaveBeenCalledWith(B)
  })

  it('autobyteus-944 AC-011 a one-click pair held by the dialog asks on its own row: Allow goes on, Cancel changes nothing', async () => {
    const wrapper = mountRow(row({ peer: null }), settled())
    expect(wrapper.find('[data-testid="local-allow-prompt"]').exists()).toBe(false)
    h.dialog.allowFirst = { key: 'another-row', then: 'pair' }
    await flushPromises()
    expect(wrapper.find('[data-testid="local-allow-prompt"]').exists()).toBe(false)
    h.dialog.allowFirst = { key: B, then: 'pair' }
    await flushPromises()
    expect(wrapper.get('[data-testid="local-allow-prompt"]').text()).toContain('the other node connects back here')
    await wrapper.get('[data-testid="local-allow-prompt"] button:last-of-type').trigger('click')
    expect(h.dialog.cancelAllow).toHaveBeenCalledTimes(1)
    expect(h.dialog.allowed).not.toHaveBeenCalled()
    const allowLocal = vi.spyOn(usePrivateNetworkNodesStore(), 'allowLocal').mockResolvedValue()
    await wrapper.get('[data-testid="local-allow-pair"]').trigger('click')
    await flushPromises()
    expect(allowLocal).toHaveBeenCalled()
    expect(h.dialog.allowed).toHaveBeenCalledTimes(1)
  })

  it('autobyteus-944 AC-011 a teammate\'s Pair again waits for this node\'s answer about the address, then asks to allow or pairs', async () => {
    const network = usePrivateNetworkNodesStore()
    let answer!: (needs: boolean) => void
    const needs = vi.spyOn(network, 'needsLocalAllow').mockReturnValueOnce(new Promise((resolve) => { answer = resolve }))
    const requestPair = vi.spyOn(network, 'requestPair').mockResolvedValue('waiting')
    const wrapper = mountRow(row({ peer: { ...peer, paired: false }, entryIds: [] }), settled())
    await get(wrapper, 'node-pair-again').trigger('click')
    expect(needs).toHaveBeenCalledWith('192.168.2.31:29695')
    expect(get(wrapper, 'node-pairing').text()).toContain('Pairing')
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
  })

  it('363 TR-902: the offer toggle opens one framed panel with the list and the connection details; the names are its tooltip', async () => {
    const wrapper = mountRow(row(), settled({ offers: [{ name: 'Writer', kind: 'agent' }, { name: 'Editor', kind: 'agent' }] }))
    const toggle = wrapper.get(`[data-testid="node-offer-${B}-toggle"]`)
    expect(summary(wrapper)).toBe('2 Agents')
    expect(toggle.attributes()).toMatchObject({ title: 'Editor, Writer', 'aria-expanded': 'false' })
    expect(wrapper.find(`[data-testid="node-details-${B}"]`).exists()).toBe(false)
    await toggle.trigger('click')
    expect(h.list.expanded[B]).toBe(true)
    const panel = get(wrapper, 'node-details')
    expect(panel.find('.rounded-xl.border-slate-200').exists()).toBe(true)
    expect(panel.find(`[data-testid="node-offer-${B}-list"]`).exists()).toBe(true)
    expect(panel.find(`[data-testid="node-directions-${B}"]`).exists()).toBe(true)
  })

  it('363: a remote row renders the server cell and the server notice; only the embedded node has neither', () => {
    const parts = mountRow(row(), settled()).findAllComponents({ name: 'NodeServerUpdate' }).map((part) => part.props('part'))
    expect(parts).toEqual(['cell', 'notice'])
  })

  it('NAS-02 a node this desktop has no key for: the connect notice and no server version cell or notice (an owner read it cannot answer)', () => {
    useNodeAccessStore().states = { 'remote-1': 'needs_connecting' }
    const wrapper = mountRow(row(), settled())
    expect(wrapper.findAllComponents({ name: 'NodeServerUpdate' })).toEqual([])
    expect(wrapper.findComponent({ name: 'NodeAccessNotice' }).exists()).toBe(true)
  })

  it('VIS-010: rename by clicking the name; a name used by another node keeps the field with its message; Esc cancels', async () => {
    h.list.renameNode.mockResolvedValueOnce({ ok: false, error: 'taken' })
    const wrapper = mountRow(row(), settled())
    await get(wrapper, 'node-name').trigger('click')
    const input = get(wrapper, 'node-rename-input')
    await input.setValue('docker')
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(h.list.renameNode).toHaveBeenCalledWith(B, 'docker')
    expect(get(wrapper, 'node-rename-error').text()).toBe('Another node is already named docker.')
    await get(wrapper, 'node-rename-input').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find(`[data-testid="node-rename-input-${B}"]`).exists()).toBe(false)
  })

  it('the embedded node: name not editable, no Remove (its slot is kept); in a browser, no Open and no Open slot (DC-912)', () => {
    h.list.canOpen.mockReturnValue(false)
    h.list.hasOpen = false
    const wrapper = mountRow(row({ isEmbedded: true, name: 'Embedded Node' }), settled())
    expect(get(wrapper, 'node-name').element.tagName).toBe('P')
    expect(wrapper.find(`[data-testid="node-remove-${B}"]`).exists()).toBe(false)
    expect(wrapper.find(`[data-testid="node-open-${B}"]`).exists()).toBe(false)
    expect(wrapper.findAll('.nr-actions span.h-8.w-8')).toHaveLength(1)
  })

  it('a desktop window that cannot open this node keeps the Open slot so the icons line up', () => {
    h.list.canOpen.mockReturnValue(false)
    h.list.hasOpen = true
    const wrapper = mountRow(row(), settled())
    expect(wrapper.find(`[data-testid="node-open-${B}"]`).exists()).toBe(false)
    expect(wrapper.findAll('.nr-actions span.h-8.w-8')).toHaveLength(1)
    expect(wrapper.find(`[data-testid="node-remove-${B}"]`).exists()).toBe(true)
  })
})
