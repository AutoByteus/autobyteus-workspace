<template>
  <!-- private-network-661 (D-5, REQ-008): pair with a node this app does not control, by its plain address; it is accepted on that node. Same band as
       "Add a node" above the Controlled nodes list. -->
  <form class="border-y border-slate-200 bg-slate-50 px-5 pb-4 pt-3.5" data-testid="pair-by-address" @submit.prevent="submit">
    <h4 class="mb-2.5 text-sm font-semibold text-slate-900">{{ t('nodes.pairByAddress.title') }}</h4>
    <div class="pba-split gap-3">
      <div class="pba-field min-w-0">
        <input
          v-model="address"
          type="text"
          spellcheck="false"
          autocomplete="off"
          class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-[0.8125rem] text-slate-900 shadow-sm transition placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          :class="error ? 'border-red-300' : ''"
          :placeholder="t('nodes.pairByAddress.placeholder')"
          :aria-label="t('nodes.pairByAddress.label')"
          :aria-invalid="Boolean(error)"
          :disabled="busy"
          data-testid="pair-by-address-input"
        >
        <p v-if="error" class="mt-1.5 text-sm text-red-600" role="alert" data-testid="pair-by-address-error">{{ error }}</p>
      </div>
      <button
        type="submit"
        class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-50"
        :disabled="busy"
        data-testid="pair-by-address-submit"
      >
        <span v-if="busy" class="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
        <RemoteCollaborationIcon v-else size-class="h-4 w-4" />
        {{ busy ? t('nodes.pairByAddress.reaching') : t('nodes.pairByAddress.submit') }}
      </button>
    </div>
    <LocalAllowPrompt v-if="asking" class="mt-3" @allowed="sendAsked" @cancel="asking = null" />
    <p v-if="!error && !asking" class="mt-2 text-xs leading-5 text-slate-500" data-testid="pair-by-address-hint">{{ t('nodes.pairByAddress.hint') }}</p>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import LocalAllowPrompt from '~/components/settings/nodes/LocalAllowPrompt.vue'
import RemoteCollaborationIcon from '~/components/settings/nodes/RemoteCollaborationIcon.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeListStore } from '~/stores/nodeListStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'

/**
 * Pair by address (pairing-contract §3 case 2 over a plain address): the other node shows "<name> at <address> wants to
 * pair" until its owner Accepts or Rejects. A node this AutoByteus controls pairs from its own row (one Pair per node,
 * DC-068); this node and nodes already paired are named, not asked.
 */
const { t } = useLocalization()
const network = usePrivateNetworkNodesStore()
const list = useNodeListStore()
const address = ref('')
const error = ref('')
const busy = ref(false)
const asking = ref<string | null>(null)

const hostPort = (url: string | null | undefined): string => String(url ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase()
/** This node's own addresses: its window address, its local-network address and its private-network address. */
const thisNodeAddresses = (): string[] => [
  hostPort(list.currentNode?.baseUrl),
  network.localAddress ?? '',
  network.thisMachine ? `${network.thisMachine.ip}:8000` : '',
].filter(Boolean).map((value) => network.addressFormOf(value) ?? value)

async function submit(): Promise<void> {
  if (busy.value) return
  error.value = ''
  const typed = network.addressFormOf(address.value)
  if (!typed) { error.value = t('nodes.pairByAddress.errorFormat'); return }
  if (thisNodeAddresses().includes(typed)) { error.value = t('nodes.pairByAddress.errorThisNode'); return }
  const row = list.rows.find((candidate) => [candidate.windowAddress, candidate.peer?.address]
    .some((url) => url && network.addressFormOf(url) === typed))
  if (row) {
    const legacy = row.peer !== null && !row.peer.paired
    error.value = row.entryIds.length
      ? t(legacy ? 'nodes.pairByAddress.errorControlledAgain' : 'nodes.pairByAddress.errorControlled', { name: row.name })
      : legacy ? t('nodes.pairByAddress.errorLegacy', { name: row.name }) : t('nodes.pairByAddress.errorPaired', { name: row.name })
    return
  }
  // F-5: the other node connects back over the local network: ask first when this node does not accept that yet. The
  // node's answer can take a moment (a host name is looked up), so the button is busy from here.
  asking.value = null
  busy.value = true
  try {
    if (await network.needsLocalAllow(typed)) { asking.value = typed; return }
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : String(failure)
    return
  } finally {
    busy.value = false
  }
  await send(typed)
}
const sendAsked = async (): Promise<void> => { const typed = asking.value; asking.value = null; if (typed) await send(typed) }
async function send(typed: string): Promise<void> {
  busy.value = true
  try {
    const result = await network.pairByAddress(typed, () => list.askAll())
    if (result.ok) { address.value = ''; return }
    error.value = result.error === 'refused' ? t('nodes.pairByAddress.errorRefused', { address: result.address ?? typed })
      : result.error === 'noNode' ? t('nodes.pairByAddress.errorNoNode', { address: result.address ?? typed }) : t('nodes.pairByAddress.errorFormat')
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : String(failure)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
/* autobyteus-661 F-PC-01: these parts follow their card's width, not the window's (the card sits beside the sidebar,
   so the window's width says little about it): stacked below 36rem of the card, side by side from there. */
.pba-split { display: flex; flex-direction: column; }
@container (min-width: 36rem) {
  .pba-split { flex-direction: row; align-items: flex-start; }
  .pba-field { width: 26rem; }
}
</style>
