<template>
  <!-- private-network-661 (D-6, REQ-018/019; pairing-contract §4b): AutoByteus nodes announcing on this local network, in
       neither Controlled nodes nor Paired nodes. A node also found on the private network is in both lists
       (autobyteus-944): the row clicked says which network is used. No accounts here: each row is "<name> at <address>";
       Pair is pairing by that address (its owner accepts); Control takes the node's access code, at that address. -->
  <section class="lnf-section overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="local-network-found-card">
    <div class="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
      <div class="min-w-0">
        <h3 class="text-base font-semibold text-slate-900">{{ t('nodes.localNetwork.foundTitle') }}</h3>
        <p class="mt-1 max-w-3xl text-sm text-slate-500">{{ t('nodes.localNetwork.foundLead') }}</p>
      </div>
      <button
        type="button"
        class="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        :title="t('nodes.privateNetwork.found.checkAgain')"
        :aria-label="t('nodes.privateNetwork.found.checkAgain')"
        data-testid="local-network-look-again"
        @click="lookAgain"
      >
        <svg class="h-[18px] w-[18px]" :class="network.localLooking ? 'animate-spin motion-reduce:animate-none' : ''" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M16 10a6 6 0 1 1-1.76-4.24M16 4v3.5h-3.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </div>
    <ul v-if="shown.length" class="divide-y divide-slate-100 border-t border-slate-100" data-testid="local-network-found">
      <li v-for="node in shown" :key="node.nodeId" class="px-5 py-3.5" :data-testid="`local-network-found-${node.name}`">
        <div class="lnf-split gap-3">
          <div class="flex min-w-0 items-start gap-3">
            <span class="mt-[7px] inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full bg-emerald-500" role="img" :aria-label="t('nodes.privateNetwork.found.online')" />
            <p class="min-w-0 break-words text-sm leading-6 text-slate-500"><span class="font-semibold text-slate-900">{{ node.name }}</span> {{ t('nodes.localNetwork.at') }} <span class="font-mono text-xs">{{ plain(node.address) }}</span></p>
          </div>
          <div class="lnf-actions flex flex-shrink-0 items-center gap-2">
            <template v-if="phaseOf(node) === 'waiting'">
              <span class="text-sm text-slate-600" role="status">{{ t('nodes.privateNetwork.found.waitingUnknown') }}</span>
              <button type="button" class="rounded px-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :data-testid="`local-network-cancel-${node.name}`" @click="network.cancel(keyOf(node))">{{ t('nodes.privateNetwork.found.cancel') }}</button>
            </template>
            <span v-else-if="phaseOf(node) === 'reaching' || checking.has(node.nodeId)" class="inline-flex items-center gap-2 text-sm text-slate-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ t('nodes.privateNetwork.found.pairing') }}</span>
            <template v-else-if="controlOpen !== node.nodeId">
              <span v-if="phaseOf(node) === 'declined'" class="text-sm text-slate-600" role="status">{{ t('nodes.privateNetwork.found.declinedUnknown') }}</span>
              <button type="button" :class="BUTTON" :data-testid="`local-network-control-${node.name}`" @click="openControl(node)">{{ t('nodes.sections.control') }}</button>
              <button type="button" :class="BUTTON" :data-testid="`local-network-pair-${node.name}`" :disabled="askingOnPrivate(node)" @click="pair(node)">{{ phaseOf(node) === 'declined' ? t('nodes.privateNetwork.found.pairAgain') : t('nodes.privateNetwork.found.pair') }}</button>
            </template>
          </div>
        </div>
        <p v-if="pairError[node.nodeId]" class="ml-5 mt-2 text-sm text-red-600" role="alert">{{ pairError[node.nodeId] }}</p>
        <LocalAllowPrompt v-if="askingFor === node.nodeId" class="ml-5 mt-2" @allowed="askingFor = null; sendPair(node)" @cancel="askingFor = null" />
        <!-- Control: the node's access code, inline (as under Found on your private network) -->
        <form v-if="controlOpen === node.nodeId" class="ml-5 mt-2 max-w-3xl" :data-testid="`local-network-control-form-${node.name}`" @submit.prevent="control(node)">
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
              :data-testid="`local-network-control-code-${node.name}`"
            >
            <button type="submit" class="h-9 rounded-md bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-50" :disabled="controlBusy || !controlCode.trim()">{{ t('nodes.sections.controlAdd') }}</button>
            <button type="button" class="rounded px-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :disabled="controlBusy" @click="closeControl">{{ t('nodes.privateNetwork.found.cancel') }}</button>
          </div>
          <p v-if="controlError" class="mt-1.5 text-sm text-red-600" role="alert" :data-testid="`local-network-control-error-${node.name}`">{{ controlError }}</p>
          <p v-else-if="controlStep" class="mt-1.5 flex items-center gap-2 text-sm text-slate-600" role="status"><span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ controlStep }}</p>
          <p v-else class="mt-1.5 text-xs leading-5 text-slate-500">{{ t('nodes.sections.controlHint', { name: node.name }) }}</p>
        </form>
      </li>
    </ul>
    <p v-else class="border-t border-slate-100 px-5 py-6 text-center text-sm text-slate-500" data-testid="local-network-found-empty">{{ t('nodes.localNetwork.empty') }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import LocalAllowPrompt from '~/components/settings/nodes/LocalAllowPrompt.vue'
import NodeNoticeIcon from '~/components/settings/nodes/NodeNoticeIcon.vue'
import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { foundPairKey, usePrivateNetworkNodesStore, type FoundOnLocalNetwork, type PairPhase } from '~/stores/privateNetworkNodesStore'

const { t } = useLocalization()
const network = usePrivateNetworkNodesStore()
const nodeStore = useNodeStore()
const list = useNodeListStore()
const BUTTON = 'h-8 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60'
const plain = (url: string | null | undefined): string => String(url ?? '').replace(/^https?:\/\//i, '').replace(/\/+$/, '')
/** Minus the nodes this app controls and the nodes this node is paired with. */
const shown = computed(() => network.foundOnLocal.filter((node) => !nodeStore.nodes.some((entry) => entry.nodeId === node.nodeId)
  && !list.rows.some((row) => row.nodeId === node.nodeId
    || [row.windowAddress, row.peer?.address].some((url) => url && plain(url) === plain(node.address)))))

const keyOf = (node: FoundOnLocalNetwork): string => foundPairKey('local', node.nodeId)
const phaseOf = (node: FoundOnLocalNetwork): PairPhase | undefined => network.phases[keyOf(node)]
/** The node's row under Found on your private network is asking right now: one request per node at a time. */
const askingOnPrivate = (node: FoundOnLocalNetwork): boolean => network.phases[foundPairKey('private', node.nodeId)] === 'reaching'

/** F-5: Pair while this node does not accept connections from that network asks first. */
const askingFor = ref<string | null>(null)
/** The rows whose Pair waits for this node's answer about their address. */
const checking = reactive(new Set<string>())
const pairError = reactive<Record<string, string>>({})
const failureText = (error: unknown): string => (error instanceof Error ? error.message : String(error))
async function pair(node: FoundOnLocalNetwork): Promise<void> {
  delete pairError[node.nodeId]
  checking.add(node.nodeId)
  try {
    if (await network.needsLocalAllow(node.address)) askingFor.value = node.nodeId
    else void sendPair(node)
  } catch (error) {
    pairError[node.nodeId] = failureText(error)
  } finally {
    checking.delete(node.nodeId)
  }
}
async function sendPair(node: FoundOnLocalNetwork): Promise<void> {
  delete pairError[node.nodeId]
  try {
    await network.requestPair({ key: keyOf(node), address: node.address, nodeId: node.nodeId, name: node.name }, () => list.askAll())
  } catch (error) {
    pairError[node.nodeId] = failureText(error)
  }
}
const lookAgain = (): void => { void network.lookOnLocalNetwork() }
onMounted(lookAgain)
onBeforeUnmount(() => network.stopLookingOnLocalNetwork())

const controlOpen = ref<string | null>(null)
const controlCode = ref('')
const controlError = ref('')
const controlStep = ref('')
const controlBusy = ref(false)
const adder = useAddWithAccessCode()
const openControl = (node: FoundOnLocalNetwork): void => { controlOpen.value = node.nodeId; controlCode.value = ''; controlError.value = '' }
const closeControl = (): void => { controlOpen.value = null; controlCode.value = ''; controlError.value = '' }
async function control(node: FoundOnLocalNetwork): Promise<void> {
  if (controlBusy.value) return
  controlBusy.value = true
  controlError.value = ''
  try {
    // autobyteus-944: at this row's address, so the code must name it.
    const result = await adder.add(controlCode.value, { address: node.address, expectNodeId: node.nodeId, expectName: node.name, onStep: (step) => { controlStep.value = step } })
    if (!result.ok) {
      controlError.value = result.field === 'duplicate' ? t('settings.components.settings.NodesPage.add.duplicate', { name: result.existing })
        : result.field === 'address' ? t('nodes.localNetwork.codeLacksAddress', { address: plain(node.address), name: node.name }) : result.message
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
/* autobyteus-661 F-PC-01: these parts follow their card's width, not the window's (the card sits beside the sidebar,
   so the window's width says little about it): stacked below 36rem of the card, side by side from there. */
.lnf-section { container-type: inline-size; }
.lnf-split { display: flex; flex-direction: column; }
.lnf-actions { padding-left: 1.25rem; }
@container (min-width: 36rem) {
  .lnf-split { flex-direction: row; align-items: flex-start; justify-content: space-between; }
  .lnf-actions { padding-left: 0; }
}
</style>
