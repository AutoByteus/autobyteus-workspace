<template>
  <!-- autobyteus-661 F-PC-01: Manage Nodes' private- and local-network parts with invented data, in the app's layout (the
       sidebar beside them, as on /nodes), so their cards have the widths they have there. Copied into pages/ by
       nodes-sections-layout-probe.mjs and removed after it. The stores' server calls are stubbed: nothing is asked. -->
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
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useThisNodeAccessStore } from '~/stores/thisNodeAccessStore'
import { useRemoteCollaborationStore } from '~/stores/remoteCollaborationStore'

const network = usePrivateNetworkNodesStore()
const extensions = useExtensionsStore()
const nodeList = useNodeListStore()
const access = useThisNodeAccessStore()
const seeded = ref(false)
const noop = async (): Promise<void> => {}
const stub = (store: Record<string, unknown>, names: string[]) => { for (const name of names) store[name] = noop }

stub(network as never, ['load', 'loadFound', 'loadRequests', 'followWaiting', 'stopFollowing'])
stub(extensions as never, ['refresh'])
stub(nodeList as never, ['open', 'askAll'])
stub(access as never, ['refreshControllers', 'refreshCodeAddress'])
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
  translations: null, platforms: ['darwin-arm64'], provides: 'private-network', state, catalogVersion: '1.0.0', notAvailableReason: null, progress: null,
  installedVersion: state === 'installed' ? '1.0.0' : null, enabled: state === 'installed' ? enabled : null, ready: state === 'installed' && enabled, message, starting: false, update: 'none',
})
const MODES = {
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
  MODES[mode]()
  network.visibility = { privateNetwork: true, localNetwork: true }
  network.localNetwork = { networkId: 'lan-1', addresses: ['192.168.2.50'], allowed: true }
  network.pending = [
    { id: 'req-1', nodeId: 'srv_carol', name: 'carol-workstation-in-the-design-studio', address: 'http://192.168.2.77:29695', machine: null, account: null, receivedAt: new Date().toISOString() },
    { id: 'req-2', nodeId: 'srv_bob', name: 'bobs-laptop', address: 'http://100.88.80.81:8000', machine: 'm-bob', account: 'bob.longname@example.org', receivedAt: new Date().toISOString() },
  ]
  network.foundOnPrivate = [
    { nodeId: 'srv_linux', name: 'linux-box-in-the-basement-workshop', address: 'http://100.88.80.80:8000', mine: true, machine: { id: 'm-linux', name: 'linux-box-in-the-basement-workshop', account: ACCOUNT, sharedBy: null } },
    { nodeId: 'srv_bob2', name: 'bobs-laptop', address: 'http://100.88.80.81:8000', mine: false, machine: { id: 'm-bob', name: 'bobs-laptop', account: 'bob.longname@example.org', sharedBy: 'bob.longname@example.org' } },
  ]
  network.foundOnLocal = [
    { nodeId: 'srv_lan1', name: 'conference-room-mini-pc-second-floor', address: 'http://192.168.2.31:29695' },
    { nodeId: 'srv_lan2', name: 'erin', address: 'http://192.168.2.40:29695' },
  ]
  network.phases = { ...network.phases, srv_lan2: 'waiting' }
  if (!asked) {
    asked = true
    void network.pairByAddress('192.168.2.90:29695')
    void network.pairByAddress('studio-annex-workstation.local:29695')
  }
}
let asked = false

onMounted(() => {
  seed('setup')
  seeded.value = true;
  (window as unknown as { __nodesSectionsProbe: unknown }).__nodesSectionsProbe = { setMode: (mode: keyof typeof MODES) => seed(mode) }
})
</script>
