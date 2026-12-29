<template>
  <!-- extensions-ui-516 (founder 2026-11-26): the list is two named sections; each node is in exactly one.
       "Controlled nodes": this AutoByteus has a desktop entry for it (controlled, or added by address and still needing a code).
       "Paired nodes": paired with this node and not controlled by this AutoByteus; that does not make a node someone else's. -->
  <section class="nodes-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="node-list-card">
    <div class="px-5 pb-4 pt-5">
      <h3 class="text-base font-semibold text-slate-900">{{ t('nodes.sections.controlledTitle') }}</h3>
      <p class="mt-1 max-w-3xl text-sm text-slate-500">{{ t('nodes.sections.controlledLead') }}</p>
    </div>
    <!-- Add a node: above the list (founder 2026-11-26) -->
    <AddNodePanel />
    <div v-if="controlled.length" class="nl-table">
      <div class="nl-columns" aria-hidden="true">
        <span>{{ t('nodes.row.columns.node') }}</span>
        <span>{{ t('nodes.row.columns.version') }}</span>
        <span>{{ autoUpdates.supported() ? t('nodes.row.columns.auto') : '' }}</span>
        <span>{{ t('nodes.row.columns.pairing') }}</span>
      </div>
      <ul class="divide-y divide-slate-100" data-testid="node-list">
        <NodeRow v-for="row in controlled" :key="row.key" :row="row" @guide="emit('guide')" />
      </ul>
    </div>
    <p v-else class="border-t border-slate-100 px-5 py-6 text-center text-sm text-slate-500" data-testid="node-list-empty">{{ t(access.supported() ? 'nodes.sections.controlledEmpty' : 'nodes.sections.controlledEmptyBrowser') }}</p>
  </section>

  <section class="nodes-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="paired-list-card">
    <div class="px-5 pb-4 pt-5">
      <h3 class="text-base font-semibold text-slate-900">{{ t('nodes.sections.pairedTitle') }}</h3>
      <p class="mt-1 max-w-3xl text-sm text-slate-500">{{ t(access.supported() ? 'nodes.sections.pairedLead' : 'nodes.sections.pairedLeadBrowser') }}</p>
    </div>
    <!-- private-network-661 (D-5): pair with another node by its address, above the list like Add a node -->
    <PairByAddressPanel />
    <div v-if="pairedOnly.length || network.outgoing.length" class="nl-table">
      <div class="nl-columns" aria-hidden="true">
        <span>{{ t('nodes.row.columns.node') }}</span>
        <span class="col-span-2">{{ t('nodes.row.columns.owner') }}</span>
        <span>{{ t('nodes.row.columns.agents') }}</span>
      </div>
      <ul class="divide-y divide-slate-100" data-testid="paired-list">
        <!-- this node's requests by address: waiting to be accepted, or declined -->
        <li v-for="request in network.outgoing" :key="request.key" class="nl-request px-5 py-3 text-sm" :data-testid="`pair-request-${request.address}`">
          <p class="nr-line gap-2.5">
            <span class="flex w-3 flex-shrink-0 justify-center" aria-hidden="true"><span v-if="request.phase === 'waiting'" class="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" /><span v-else class="h-2 w-2 rounded-full bg-slate-300" /></span>
            <span class="min-w-0 break-all font-mono text-xs text-slate-900">{{ request.address }}</span>
          </p>
          <p v-if="request.phase === 'waiting'" class="nl-request-text nr-line text-slate-500" role="status">{{ t('nodes.pairByAddress.waiting') }}</p>
          <p v-else class="nl-request-text nr-line text-slate-500" role="status" :data-testid="`pair-request-declined-${request.address}`">{{ t('nodes.pairByAddress.declined') }}</p>
          <div class="nl-request-actions">
            <button v-if="request.phase === 'waiting'" type="button" class="nr-link nr-link--quiet nl-last" :data-testid="`pair-request-cancel-${request.address}`" @click="network.cancel(request.key)">{{ t('nodes.privateNetwork.cancel') }}</button>
            <template v-else>
              <button type="button" class="nr-link" :data-testid="`pair-request-again-${request.address}`" @click="pairAgain(request.key, request.address)">{{ t('nodes.privateNetwork.found.pairAgain') }}</button>
              <button type="button" class="nr-link nr-link--quiet nl-last" :aria-label="t('nodes.pairByAddress.dismiss')" :title="t('nodes.pairByAddress.dismiss')" :data-testid="`pair-request-dismiss-${request.address}`" @click="network.dismiss(request.key)">{{ t('nodes.row.remove') }}</button>
            </template>
          </div>
        </li>
        <NodeRow v-for="row in pairedOnly" :key="row.key" :row="row" @guide="emit('guide')" />
      </ul>
    </div>
    <p v-else class="px-5 py-6 text-center text-sm text-slate-500" data-testid="paired-list-empty">{{ t('nodes.sections.pairedEmpty') }}</p>
  </section>

  <NodeChangeDialog @guide="emit('guide')" />
</template>

<style scoped>
/* The rows lay themselves out by the width of this card (container queries), not by the window's. */
.nodes-card { container-type: inline-size; }
.nl-columns { display: none; }
.nl-table { border-top: 1px solid #f1f5f9; }
/* autobyteus-661 F-PC-01: an outgoing request's row follows the card's width, not the window's. */
.nl-request { display: grid; grid-template-columns: minmax(0, 1fr); }
.nl-request-text, .nl-request-actions { padding-left: 1.375rem; }
.nl-request-actions { display: flex; column-gap: 1rem; }
/* autobyteus-950: one set of columns for the headings and the rows of both lists, so all of them stand under each other. */
@container (min-width: 44rem) {
  .nl-table {
    --nr-gap: 0.75rem; --nr-actions: 3.25rem 1fr; border-top: 0;
    --nr-columns: minmax(0, 1fr) 7rem 4.75rem 9.25rem 7.75rem;
  }
  .nl-columns { display: grid; grid-template-columns: var(--nr-columns); column-gap: var(--nr-gap); padding: 0.75rem 1.25rem 0.5rem; border-bottom: 1px solid #e2e8f0; font-size: 0.75rem; font-weight: 500; line-height: 1rem; color: #64748b; }
  .nl-columns > :first-child { padding-left: 1.375rem; }
  .nl-request { grid-template-columns: var(--nr-columns); column-gap: var(--nr-gap); }
  .nl-request-text { grid-column: 2 / span 3; padding: 0; }
  .nl-request-actions { grid-column: 5; display: grid; grid-template-columns: var(--nr-actions); padding: 0; }
  .nl-last { grid-column: 2; justify-self: start; }
}
@container (min-width: 60rem) {
  .nl-table { --nr-gap: 1.5rem; --nr-columns: minmax(0, 1.5fr) minmax(0, 1fr) 6rem minmax(0, 1.2fr) 7.75rem; }
}
</style>

<style>
/* autobyteus-950: shared by the row and its parts: a line, and an action in words (blue to do, dark grey to end). */
.nodes-card .nr-line { display: flex; min-height: 1.75rem; align-items: center; }
.nodes-card .nr-line--second { min-height: 1.25rem; }
.nodes-card .nr-link { margin: 0 -0.25rem; justify-self: start; min-height: 1.75rem; min-width: 0; border-radius: 0.25rem; padding: 0 0.25rem; font-size: 0.875rem; font-weight: 500; line-height: 1.25rem; color: #1d4ed8; }
.nodes-card p .nr-link { min-height: 0; }
.nodes-card .nr-actions .nr-link, .nodes-card .nl-request-actions .nr-link { flex-shrink: 0; white-space: nowrap; }
.nodes-card .nr-link:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 2px; }
.nodes-card .nr-link:focus-visible { outline: none; box-shadow: 0 0 0 2px #3b82f6; }
.nodes-card .nr-link:disabled { cursor: not-allowed; color: #94a3b8; }
.nodes-card .nr-link--quiet { color: #475569; }
.nodes-card .nr-link--quiet:hover:not(:disabled) { color: #b91c1c; }
</style>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import AddNodePanel from '~/components/settings/nodes/AddNodePanel.vue'
import NodeChangeDialog from '~/components/settings/nodes/NodeChangeDialog.vue'
import NodeRow from '~/components/settings/nodes/NodeRow.vue'
import PairByAddressPanel from '~/components/settings/nodes/PairByAddressPanel.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useManagedComputersStore } from '~/stores/managedComputersStore'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeAutoUpdateStore } from '~/stores/nodeAutoUpdateStore'
import { useNodeChangeDialogStore } from '~/stores/nodeChangeDialogStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

/**
 * "Controlled nodes" (with Add a node above its list) and "Paired nodes" (with Pair by address and this node's requests
 * by address) (extensions-ui-516 UIS-006, UIS-007; 661 D-5): every node once; each row is asked when the tab opens.
 */
const emit = defineEmits<{ guide: [] }>()
const { t } = useLocalization()
const store = useNodeListStore()
const autoUpdates = useNodeAutoUpdateStore()
/** A browser window has no list of the app: it cannot say which nodes he controls (REQ-013). */
const access = useNodeAccessStore()
const computers = useManagedComputersStore()
const windowNode = useWindowNodeContextStore()
const dialog = useNodeChangeDialogStore()
const network = usePrivateNetworkNodesStore()
/** A desktop entry means this AutoByteus lists the node to control it; a node only this node knows (its peer) is paired, not controlled. */
const controlled = computed(() => store.rows.filter((row) => row.entryIds.length > 0))
const pairedOnly = computed(() => store.rows.filter((row) => row.entryIds.length === 0))

const pairAgain = (key: string, address: string): void => {
  network.dismiss(key)
  void network.pairByAddress(address, () => store.askAll()).catch(() => undefined)
}

onMounted(() => {
  void store.open()
  // This computer's own window knows the computers made here, paired or not: its node is asked once (autobyteus-950 DS-006).
  if (windowNode.isEmbeddedWindow) void computers.refresh()
})
// Leaving the tab: answers on their way are ignored, a confirmation not running closes, and waiting requests stop being followed.
onBeforeUnmount(() => { store.close(); dialog.cancel(); dialog.cancelAllow(); network.stopFollowing() })
</script>
