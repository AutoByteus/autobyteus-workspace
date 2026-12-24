<template>
  <!-- autobyteus-736 (UIS-004): AutoByteus nodes on this node's VPN that are visible ("Visible on my VPN"), in neither
       Controlled nodes nor Paired nodes. For Your VPN they are those that answered a look through its range; a VPN the
       owner runs (autobyteus-945) knows its computers. Neither VPN says who owns a node, so every row offers both: Control
       takes the node's access code (which carries its VPN address); Pair asks its owner, who accepts. Same rows, buttons
       and inline access-code form as Found on your local network. -->
  <section id="found-on-vpn" ref="card" class="vf-section scroll-mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="vpn-found-card">
    <div class="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
      <div class="min-w-0">
        <h3 class="text-base font-semibold text-slate-900">{{ t('nodes.ownVpn.foundTitle') }}</h3>
        <p class="mt-1 max-w-3xl text-sm text-slate-500">{{ ownerRun ? t('nodes.abVpn.foundLead') : t('nodes.ownVpn.foundLead') }}</p>
      </div>
      <button
        v-if="lookState !== 'tooLarge' && lookState !== 'rangeUnknown'"
        type="button"
        class="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        :title="t('nodes.privateNetwork.found.checkAgain')"
        :aria-label="t('nodes.privateNetwork.found.checkAgain')"
        data-testid="vpn-look-again"
        @click="lookAgain"
      >
        <svg class="h-[18px] w-[18px]" :class="looking ? 'animate-spin motion-reduce:animate-none' : ''" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M16 10a6 6 0 1 1-1.76-4.24M16 4v3.5h-3.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </div>
    <p v-if="lookState === 'rangeUnknown'" class="border-t border-slate-100 px-5 py-6 text-center text-sm text-slate-500" data-testid="vpn-found-range-unknown">{{ t('nodes.ownVpn.rangeUnknownLook') }}</p>
    <p v-else-if="lookState === 'tooLarge'" class="border-t border-slate-100 px-5 py-6 text-center text-sm text-slate-500" data-testid="vpn-found-too-large">{{ t('nodes.ownVpn.tooLarge', { range: range }) }}</p>
    <p v-else-if="looking && !shown.length" class="flex items-center justify-center gap-2 border-t border-slate-100 px-5 py-6 text-sm text-slate-500" role="status" data-testid="vpn-found-looking">
      <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ ownerRun ? t('nodes.abVpn.looking') : t('nodes.ownVpn.looking', { range: range }) }}
    </p>
    <ul v-else-if="shown.length" class="divide-y divide-slate-100 border-t border-slate-100" data-testid="vpn-found">
      <li v-for="node in shown" :key="node.nodeId" class="px-5 py-3.5" :data-testid="`vpn-found-${node.name}`">
        <div class="vf-split gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <span class="mt-[7px] inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full bg-emerald-500" role="img" :aria-label="t('nodes.privateNetwork.found.online')" />
            <p class="min-w-0 break-words text-sm leading-6 text-slate-500"><span class="font-semibold text-slate-900">{{ node.name }}</span> {{ t('nodes.localNetwork.at') }} <span class="font-mono text-xs">{{ plain(node.address) }}</span></p>
          </div>
          <div class="vf-actions flex flex-shrink-0 items-center gap-2">
            <template v-if="phaseOf(node) === 'waiting'">
              <span class="text-sm text-slate-600" role="status">{{ t('nodes.privateNetwork.found.waitingUnknown') }}</span>
              <button type="button" class="rounded px-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :data-testid="`vpn-cancel-${node.name}`" @click="network.cancel(keyOf(node))">{{ t('nodes.privateNetwork.found.cancel') }}</button>
            </template>
            <span v-else-if="phaseOf(node) === 'reaching'" class="inline-flex items-center gap-2 text-sm text-slate-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ t('nodes.privateNetwork.found.pairing') }}</span>
            <template v-else-if="controlOpen !== node.nodeId">
              <span v-if="phaseOf(node) === 'declined'" class="text-sm text-slate-600" role="status">{{ t('nodes.privateNetwork.found.declinedUnknown') }}</span>
              <button type="button" :class="BUTTON" :data-testid="`vpn-control-${node.name}`" @click="openControl(node)">{{ t('nodes.sections.control') }}</button>
              <button type="button" :class="BUTTON" :data-testid="`vpn-pair-${node.name}`" :disabled="askingOnLocal(node)" @click="pair(node)">{{ phaseOf(node) === 'declined' ? t('nodes.privateNetwork.found.pairAgain') : t('nodes.privateNetwork.found.pair') }}</button>
            </template>
          </div>
        </div>
        <p v-if="pairError[node.nodeId]" class="ml-5 mt-2 text-sm text-red-600" role="alert">{{ pairError[node.nodeId] }}</p>
        <!-- Control: the node's access code, inline (as under Found on your local network) -->
        <form v-if="controlOpen === node.nodeId" class="ml-5 mt-2 max-w-3xl" :data-testid="`vpn-control-form-${node.name}`" @submit.prevent="control(node)">
          <p class="mb-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-900"><NodeNoticeIcon class="mt-0.5" tone="warn" />{{ t('nodes.sections.unknownWarning') }}</p>
          <div class="flex flex-wrap items-center gap-2">
            <input
              v-model="controlCode"
              type="text"
              spellcheck="false"
              autocomplete="off"
              class="h-9 min-w-0 flex-1 basis-64 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 shadow-sm placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              :class="controlError ? 'border-red-300' : ''"
              :placeholder="t('nodes.nodeCode.fieldPlaceholder')"
              :aria-label="t('nodes.nodeCode.codeLabel', { name: node.name })"
              :disabled="controlBusy"
              :data-testid="`vpn-control-code-${node.name}`"
            >
            <button type="submit" class="h-9 rounded-md bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-50" :disabled="controlBusy || !controlCode.trim()" :data-testid="`vpn-control-add-${node.name}`">{{ t('nodes.sections.controlAdd') }}</button>
            <button type="button" class="rounded px-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :disabled="controlBusy" @click="closeControl">{{ t('nodes.privateNetwork.found.cancel') }}</button>
          </div>
          <p v-if="controlError" class="mt-1.5 text-sm text-red-600" role="alert" :data-testid="`vpn-control-error-${node.name}`">{{ controlError }}</p>
          <p v-else-if="controlStep" class="mt-1.5 flex items-center gap-2 text-sm text-slate-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ controlStep }}</p>
          <p v-else class="mt-1.5 text-xs leading-5 text-slate-500">{{ t('nodes.ownVpn.controlHint', { name: node.name }) }}</p>
        </form>
      </li>
    </ul>
    <p v-else class="border-t border-slate-100 px-5 py-6 text-center text-sm text-slate-500" data-testid="vpn-found-empty">{{ ownerRun ? t('nodes.abVpn.empty') : t('nodes.ownVpn.empty') }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import NodeNoticeIcon from '~/components/settings/nodes/NodeNoticeIcon.vue'
import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { useExtensionsStore } from '~/stores/extensionsStore'
import { useOwnVpnStore, type FoundOnVpn } from '~/stores/ownVpnStore'
import { foundPairKey, usePrivateNetworkNodesStore, type PairPhase } from '~/stores/privateNetworkNodesStore'

const { t } = useLocalization()
const vpn = useOwnVpnStore()
const network = usePrivateNetworkNodesStore()
const nodeStore = useNodeStore()
const list = useNodeListStore()
const BUTTON = 'h-8 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60'
const plain = (url: string | null | undefined): string => String(url ?? '').replace(/^https?:\/\//i, '').replace(/\/+$/, '')
const range = computed(() => vpn.status?.vpn?.range ?? '')
/** autobyteus-945: a VPN the owner runs lists its computers itself; Your VPN is looked through, address by address. */
const extensions = useExtensionsStore()
const ownerRun = computed(() => extensions.networkExtension?.ownerRun === true)
const checking = ref(false)
type Found = FoundOnVpn & { machine?: { id: string } | null }
const listed = computed<readonly Found[]>(() => (ownerRun.value ? network.foundOnPrivate : vpn.found))
const lookState = computed(() => (ownerRun.value ? null : vpn.lookState))
const looking = computed(() => (ownerRun.value ? checking.value : vpn.looking))
async function lookAgain(): Promise<void> {
  if (!ownerRun.value) return void await vpn.look()
  checking.value = true
  try { await network.loadFound() } finally { checking.value = false }
}
/** autobyteus-945: "Show the nodes on this VPN" on the VPN's page comes here. */
const card = ref<HTMLElement | null>(null)
const route = useRoute()
onMounted(() => { if (route?.hash === '#found-on-vpn') card.value?.scrollIntoView({ block: 'start' }) })
/** Minus the nodes this app controls and the nodes this node is paired with. */
const shown = computed(() => listed.value.filter((node) => !nodeStore.nodes.some((entry) => entry.nodeId === node.nodeId)
  && !list.rows.some((row) => row.nodeId === node.nodeId
    || [row.windowAddress, row.peer?.address].some((url) => url && plain(url) === plain(node.address)))))

const keyOf = (node: Found): string => foundPairKey('private', node.nodeId)
const phaseOf = (node: Found): PairPhase | undefined => network.phases[keyOf(node)]
/** The node's row under Found on your local network is asking right now: one request per node at a time (autobyteus-944). */
const askingOnLocal = (node: Found): boolean => network.phases[foundPairKey('local', node.nodeId)] === 'reaching'
const pairError = reactive<Record<string, string>>({})
async function pair(node: Found): Promise<void> {
  delete pairError[node.nodeId]
  try {
    // A machine of the network's list is paired over it.
    await network.requestPair({ key: keyOf(node), address: node.address, nodeId: node.nodeId, name: node.name, ...(node.machine ? { machine: node.machine.id } : {}) }, () => list.askAll())
  } catch (error) {
    pairError[node.nodeId] = error instanceof Error ? error.message : String(error)
  }
}

const controlOpen = ref<string | null>(null)
const controlCode = ref('')
const controlError = ref('')
const controlStep = ref('')
const controlBusy = ref(false)
const adder = useAddWithAccessCode()
const openControl = (node: Found): void => { controlOpen.value = node.nodeId; controlCode.value = ''; controlError.value = '' }
const closeControl = (): void => { controlOpen.value = null; controlCode.value = ''; controlError.value = '' }
async function control(node: Found): Promise<void> {
  if (controlBusy.value) return
  controlBusy.value = true
  controlError.value = ''
  try {
    const result = await adder.add(controlCode.value, { expectNodeId: node.nodeId, expectName: node.name, onStep: (step) => { controlStep.value = step } })
    if (!result.ok) {
      controlError.value = result.field === 'duplicate' ? t('settings.components.settings.NodesPage.add.duplicate', { name: result.existing }) : result.message
      return
    }
    closeControl()
  } finally {
    controlStep.value = ''
    controlBusy.value = false
  }
}
</script>

<style scoped>
/* As Found on your local network: the row follows the card's width, stacked below 36rem of the card. */
.vf-section { container-type: inline-size; }
.vf-split { display: flex; flex-direction: column; }
.vf-actions { padding-left: 1.25rem; }
@container (min-width: 36rem) {
  .vf-split { flex-direction: row; align-items: flex-start; justify-content: space-between; }
  .vf-actions { padding-left: 0; }
}
</style>
