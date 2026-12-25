<template>
  <!-- autobyteus-661 F-PC-01: Manage Nodes' private- and local-network parts with invented data, in the app's layout (the
       sidebar beside them, as on /nodes), so their cards have the widths they have there. Copied into pages/ by
       nodes-sections-layout-probe.mjs and removed after it. The stores' server calls are stubbed: nothing is asked.
       autobyteus-950: with rows in both node lists (a paired computer with a long name, one not paired, one paired before
       the update; another person's and the owner's own paired node). -->
  <div class="h-full flex flex-col overflow-hidden bg-slate-50" data-test="nodes-sections">
    <div class="flex-1 overflow-auto px-6 py-6 lg:px-8">
      <div v-if="seeded" class="mx-auto w-full max-w-7xl space-y-6">
        <ThisNodeCard node-name="Studio Mac" node-type-label="Embedded" base-url="http://127.0.0.1:29695" />
        <!-- The access-code panel shows in This node only in a desktop window (window.electronAPI); here it sits in a card
             of This node's width and container, as it does there. -->
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" style="container-type: inline-size" data-testid="fixture-access-code-card">
          <div class="px-5 py-3"><NodeCodePanel node-name="Studio Mac" /></div>
        </section>
        <PrivateNetworkCard part="requests" />
        <NodeList />
        <PrivateNetworkCard part="found" />
        <LocalNetworkFoundCard />
      </div>
      <ProviderSwitchDialog />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ThisNodeCard from '~/components/settings/nodes/ThisNodeCard.vue'
import NodeCodePanel from '~/components/settings/nodes/NodeCodePanel.vue'
import PrivateNetworkCard from '~/components/settings/nodes/PrivateNetworkCard.vue'
import NodeList from '~/components/settings/nodes/NodeList.vue'
import LocalNetworkFoundCard from '~/components/settings/nodes/LocalNetworkFoundCard.vue'
import ProviderSwitchDialog from '~/components/settings/nodes/ProviderSwitchDialog.vue'
import { useOwnVpnStore, type OwnVpnStatus, type SwitchPreview } from '~/stores/ownVpnStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useThisNodeAccessStore } from '~/stores/thisNodeAccessStore'
import { useRemoteCollaborationStore } from '~/stores/remoteCollaborationStore'
import { useRemoteCollaborationOffersStore } from '~/stores/remoteCollaborationOffersStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useNodeServerUpdateStore } from '~/stores/nodeServerUpdateStore'
import { useManagedComputersStore } from '~/stores/managedComputersStore'

const network = usePrivateNetworkNodesStore()
const extensions = useExtensionsStore()
const nodeList = useNodeListStore()
const access = useThisNodeAccessStore()
const seeded = ref(false)
const noop = async (): Promise<void> => {}
const stub = (store: Record<string, unknown>, names: string[]) => { for (const name of names) store[name] = noop }

stub(network as never, ['load', 'loadFound', 'loadRequests', 'followWaiting', 'stopFollowing', 'lookOnLocalNetwork', 'stopLookingOnLocalNetwork'])
stub(extensions as never, ['refresh'])
stub(nodeList as never, ['open', 'askAll'])
stub(access as never, ['refreshControllers', 'refreshCodeAddress'])
const serverUpdates = useNodeServerUpdateStore()
stub(serverUpdates as never, ['watch', 'unwatch', 'refresh'])
const computers = useManagedComputersStore()
stub(computers as never, ['refresh'])
;(computers as unknown as { observe: () => () => void }).observe = () => () => {}

/** autobyteus-950: the rows of both lists, as if each node had answered. */
const seedRows = () => {
  const nodeStore = useNodeStore()
  const at = '2026-11-01T10:00:00.000Z'
  const rows = [
    { id: 'srv_wide', name: 'linux-box-in-the-basement-workshop', listed: true, paired: true, relation: 'own', account: ACCOUNT, agents: 7 },
    { id: 'srv_gamma', name: 'gamma', listed: true },
    { id: 'srv_old', name: 'old-mac-mini-under-the-stairs', listed: true, paired: false, relation: null },
    { id: 'srv_bob', name: 'bobs-laptop', paired: true, relation: 'teammate', account: 'bob.longname@example.org', agents: 1 },
    { id: 'srv_home', name: 'home-server', paired: true, relation: 'own', account: null, agents: 0 },
  ]
  const addressOf = (index: number) => `http://192.0.2.${10 + index}:29695`
  nodeStore.nodes = [...nodeStore.nodes, ...rows.flatMap((row, index) => (row.listed ? [{ id: `entry-${row.id}`, name: row.name, baseUrl: addressOf(index),
    nodeType: 'remote', nodeId: row.id, capabilities: {}, capabilityProbeState: 'ready', isSystem: false, createdAt: at, updatedAt: at }] : []))] as never
  useRemoteCollaborationStore().peers = rows.flatMap((row, index) => (row.paired === undefined ? [] : [{
    nodeId: row.id, name: row.name, address: addressOf(index), paired: row.paired, relation: row.relation, account: row.account ?? null, machine: null }])) as never
  nodeList.thisNodeId = 'srv_this'
  const offers = useRemoteCollaborationOffersStore()
  rows.forEach((row, index) => {
    if (row.paired) offers.peers[row.id] = { phase: 'available', checkedAt: at, entries: Array.from({ length: row.agents ?? 0 }, (_, n) => ({ name: `Agent ${n + 1}`, kind: 'agent' as const })) }
    nodeList.facts[row.id] = { probe: { ok: true, nodeId: row.id }, remote: { peers: row.paired ? [{ nodeId: 'srv_this', paired: true }] as never : [] },
      availability: row.paired ? { available: true } as never : undefined, checkedAt: at }
    if (row.listed) {
      serverUpdates.entries[row.id] = { address: addressOf(index), connection: 'ok', followed: false, requesting: false, refusal: null,
        status: { inPlaceUpdate: 'available', version: '1.5.11-beta.6', target: { version: '1.6.0', relation: row.id === 'srv_gamma' ? 'newer' : 'same' } } }
    }
  })
}
// autobyteus-736: Your VPN's states come from the seed below; the switch dialog reads a seeded preview.
const vpn = useOwnVpnStore()
stub(vpn as never, ['refresh', 'look'])
let preview: SwitchPreview | null = null
;(vpn as unknown as { switchPreview: () => Promise<SwitchPreview | null> }).switchPreview = async () => preview
// A pair request by address waits for the other owner (no node is asked): the outgoing requests come from the store's own
// pairByAddress, as on the page.
;(useRemoteCollaborationStore() as unknown as { pair: () => Promise<unknown> }).pair = async () => ({ state: 'waiting', requestId: `r-${Math.random()}` })
;
(access as unknown as { createAccessCode: () => Promise<unknown> }).createAccessCode = async () => ({
  ok: true, code: { accessCode: 'abps_INVENTED-FOR-A-LAYOUT-CHECK-NOT-A-CODE', expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(), address: '100.88.80.80:8000' },
})

const ACCOUNT = 'owner@example.com'
const machines = [
  { name: 'studio-mac', ip: '100.88.10.10', id: 'm-studio', account: ACCOUNT, sharedBy: null, online: true },
  { name: 'linux-box-in-the-basement-workshop', ip: '100.88.80.80', id: 'm-linux', account: ACCOUNT, sharedBy: null, online: true },
  { name: 'bobs-laptop', ip: '100.88.80.81', id: 'm-bob', account: 'bob.longname@example.org', sharedBy: 'bob.longname@example.org', online: true },
]
const item = (state: 'notInstalled' | 'installed', message: string | null, enabled = state === 'installed') => ({
  id: 'private-network-tailscale', name: 'Tailscale', description: 'Connect your AutoByteus nodes through your Tailscale account.',
  translations: null, platforms: ['darwin-arm64'], provides: 'private-network', networkKind: null, state, catalogVersion: '1.0.0', notAvailableReason: null, progress: null,
  installedVersion: state === 'installed' ? '1.0.0' : null, enabled: state === 'installed' ? enabled : null, ready: state === 'installed' && enabled, message, starting: false, update: 'none',
})
const ownVpn = (enabled = true) => ({
  id: 'private-network-own-vpn', name: 'Your VPN', description: 'Use the VPN this computer is already on, such as WireGuard or OpenVPN.',
  translations: { 'zh-CN': { name: '你的 VPN', description: '使用这台电脑已经连接的 VPN。' } }, platforms: ['darwin-arm64'], provides: 'private-network', networkKind: 'routed',
  state: 'installed', catalogVersion: '1.0.0', notAvailableReason: null, progress: null, installedVersion: '1.0.0', enabled, ready: enabled, message: null, starting: false, update: 'none',
})
const WG = { address: '10.77.0.2', range: '10.77.0.0/24', interface: 'utun4' }
const OFFICE = { address: '10.200.14.9', range: null, interface: 'utun7' }
/** Your VPN on, Tailscale installed and off (the switch link), with the VPN status the node would answer. */
const vpnMode = (status: OwnVpnStatus) => () => {
  extensions.list = { catalog: 'ok', platform: 'darwin-arm64', extensions: [item('installed', null, false), ownVpn()] } as never
  vpn.status = status
  network.overview = status.state === 'using'
    ? { state: 'joined', message: 'Using your VPN: 10.77.0.2 on 10.77.0.0/24.', machine: null, machines: [], possiblyBlocked: [] } as never
    : { state: 'notJoined', message: '', machine: null, machines: [], possiblyBlocked: [] } as never
  vpn.found = status.state === 'using'
    ? [{ nodeId: 'srv_vpn1', name: 'office-linux-build-server-rack-two', address: 'http://10.77.0.5:29695' }, { nodeId: 'srv_vpn2', name: 'nas', address: 'http://10.77.0.9:8000' }]
    : []
  vpn.lookState = status.state === 'using' ? 'using' : null
}
const MODES = {
  // autobyteus-736 (UI/UX spec own-vpn-736): Your VPN's This node states and Found on your VPN.
  vpnOffer: vpnMode({ state: 'found', vpn: null, offers: [WG], previous: null }),
  vpnSeveral: vpnMode({ state: 'found', vpn: null, offers: [WG, OFFICE], previous: null }),
  vpnChanged: vpnMode({ state: 'changed', vpn: null, offers: [OFFICE], previous: '10.77.0.0/24' }),
  vpnOff: vpnMode({ state: 'vpnOff', vpn: null, offers: [], previous: '10.77.0.0/24' }),
  noVpn: vpnMode({ state: 'noVpn', vpn: null, offers: [], previous: null }),
  vpnInUse: vpnMode({ state: 'using', vpn: { address: WG.address, range: WG.range }, offers: [], previous: null }),

  // Not set up: no network provider installed (the catalog offers Tailscale; the card does not; autobyteus-737 REQ-014).
  setup: () => {
    extensions.list = { catalog: 'ok', platform: 'darwin-arm64', extensions: [item('notInstalled', null)] } as never
    network.overview = null
  },
  // Tailscale installed but turned off: "Provider: Tailscale", the off sentence, Open Tailscale.
  off: () => {
    extensions.list = { catalog: 'ok', platform: 'darwin-arm64', extensions: [item('installed', 'Tailscale is off on this node.', false)] } as never
    network.overview = null
  },
  // Installed, not on the network yet: the extension's own (long) sentence beside Open Tailscale.
  notReady: () => {
    extensions.list = { catalog: 'ok', platform: 'darwin-arm64', extensions: [item('installed', 'Not on your Tailscale network yet. Sign in with Tailscale below.')] } as never
    network.overview = { state: 'notJoined', message: 'Not on your Tailscale network yet. Sign in with Tailscale below, or use an auth key from the admin console.', machine: null, machines: [] }
  },
  // Joined: the visibility switch, requests over the network, both Found lists, outgoing requests.
  joined: () => {
    extensions.list = { catalog: 'ok', platform: 'darwin-arm64', extensions: [item('installed', 'Connected to your Tailscale network as studio-mac.')] } as never
    network.overview = { state: 'joined', message: 'Connected to your Tailscale network as studio-mac.', machine: { name: 'studio-mac', ip: '100.88.10.10', id: 'm-studio', account: ACCOUNT }, machines, possiblyBlocked: [] }
  },
} as const

const seed = (mode: keyof typeof MODES) => {
  vpn.switchFor = null
  vpn.status = null
  vpn.found = []
  vpn.lookState = null
  MODES[mode]()
  network.visibility = { privateNetwork: true, localNetwork: true }
  network.localNetwork = { networkId: 'lan-1', addresses: ['192.168.2.50'], allowed: true }
  network.pending = [
    { id: 'req-1', nodeId: 'srv_carol', name: 'carol-workstation-in-the-design-studio', address: 'http://192.168.2.77:29695', machine: null, account: null, receivedAt: new Date().toISOString() },
    { id: 'req-2', nodeId: 'srv_bob', name: 'bobs-laptop', address: 'http://100.88.80.81:8000', machine: 'm-bob', account: 'bob.longname@example.org', receivedAt: new Date().toISOString() },
  ]
  network.foundOnPrivate = [
    { nodeId: 'srv_linux', name: 'linux-box-in-the-basement-workshop', address: 'http://100.88.80.80:8000', mine: true, provider: 'private-network-tailscale', machine: { id: 'm-linux', name: 'linux-box-in-the-basement-workshop', account: ACCOUNT, sharedBy: null } },
    { nodeId: 'srv_bob2', name: 'bobs-laptop', address: 'http://100.88.80.81:8000', mine: false, provider: 'private-network-tailscale', machine: { id: 'm-bob', name: 'bobs-laptop', account: 'bob.longname@example.org', sharedBy: 'bob.longname@example.org' } },
  ]
  network.foundOnLocal = [
    { nodeId: 'srv_lan1', name: 'conference-room-mini-pc-second-floor', address: 'http://192.168.2.31:29695' },
    { nodeId: 'srv_lan2', name: 'erin', address: 'http://192.168.2.40:29695' },
    // autobyteus-944: a node found on both networks is in both Found lists, each row with that network's address.
    { nodeId: 'srv_linux', name: 'linux-box-in-the-basement-workshop', address: 'http://192.168.2.45:8000' },
  ]
  network.phases = { ...network.phases, 'local:srv_lan2': 'waiting' }
  if (!asked) {
    asked = true
    void network.pairByAddress('192.168.2.90:29695')
    void network.pairByAddress('studio-annex-workstation.local:29695')
  }
}
let asked = false

onMounted(() => {
  seed('setup')
  seedRows()
  seeded.value = true;
  (window as unknown as { __nodesSectionsProbe: unknown }).__nodesSectionsProbe = {
    setMode: (mode: keyof typeof MODES) => seed(mode),
    // The switch dialog (UIS-005): to Your VPN with two VPNs to choose from, or back to Tailscale with peers paired over Your VPN.
    openSwitch: (to: 'private-network-own-vpn' | 'private-network-tailscale') => {
      preview = to === 'private-network-own-vpn'
        ? { from: 'private-network-tailscale', toRouted: true, vpn: { connected: true, address: null, range: null, several: 2, offers: [WG, OFFICE] }, pairedOver: [{ nodeId: 'srv_bob', name: 'bobs-laptop' }], needsSetup: false, endsFor: [] }
        : { from: 'private-network-own-vpn', toRouted: false, vpn: { connected: true, address: WG.address, range: WG.range, several: 1, offers: [] }, pairedOver: [{ nodeId: 'srv_vpn2', name: 'nas' }], needsSetup: false, endsFor: [] }
      vpn.switchFor = to
    },
  }
})
</script>
