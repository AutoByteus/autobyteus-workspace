<template>
  <section class="this-node-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid="this-node-card">
    <div class="px-5 pb-4 pt-5">
      <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t(k('thisNode.title')) }}</h3>
      <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1" data-testid="this-node-name">
        <span class="text-lg font-semibold leading-7 text-slate-900">{{ nodeName }}</span>
        <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize leading-4 text-slate-600">{{ nodeTypeLabel }}</span>
      </div>
      <p v-if="baseUrl" class="mt-0.5 break-all font-mono text-xs text-slate-500" data-testid="this-node-url">{{ baseUrl }}</p>
    </div>

    <!-- extensions-ui-516 (pairing-contract §9): no node-level collaboration switch; a node works with the nodes it is paired with. -->
    <PrivateNetworkCard part="thisNode" />

    <!-- private-network-661 (D-6, REQ-018): visible on the local network, with or without a private network -->
    <LocalNetworkVisibility :node-name="nodeName" />

    <!-- extensions-ui-516 (DEC-015 item 7), autobyteus-661 REQ-022: who controls this node, with Revoke (owner windows) -->
    <ThisNodeControllers v-if="isOwnerWindow" />

    <!-- extensions-ui-516 (DEC-015 item 6), autobyteus-661 REQ-021: Create access code only where the code can work, i.e. the
         node has an address another computer reaches (the node says so: GET /rest/node-access/access-codes/address). -->
    <div v-if="isOwnerWindow && access.codeAddress" class="border-t border-slate-100 px-5 py-3" data-testid="this-node-control">
      <button
        type="button"
        class="-ml-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        :aria-expanded="controlOpen"
        data-testid="this-node-control-toggle"
        @click="controlOpen = !controlOpen"
      >
        <svg class="h-4 w-4 text-slate-400 transition-transform" :class="controlOpen ? 'rotate-90' : ''" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
        {{ t('nodes.nodeCode.controlTitle') }}
      </button>
      <div v-if="controlOpen" class="mt-2 max-w-3xl pb-1">
        <p class="text-sm leading-6 text-slate-500">{{ t('nodes.nodeCode.controlLead') }}</p>
        <div class="mt-3">
          <NodeCodePanel :node-name="nodeName" @used="access.refreshControllers()" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import LocalNetworkVisibility from '~/components/settings/nodes/LocalNetworkVisibility.vue'
import NodeCodePanel from '~/components/settings/nodes/NodeCodePanel.vue'
import PrivateNetworkCard from '~/components/settings/nodes/PrivateNetworkCard.vue'
import ThisNodeControllers from '~/components/settings/nodes/ThisNodeControllers.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useThisNodeAccessStore } from '~/stores/thisNodeAccessStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'

/**
 * "This node" (extensions-ui-516 UIS-004; autobyteus-661): its name, type and address; its private-network line
 * (`PrivateNetworkCard part="thisNode"`); "Visible on my local network"; in owner windows, Controlled by and Create access code.
 * Pairing is per node, in the lists below (pairing-contract §9).
 */
defineProps<{ nodeName: string; nodeTypeLabel: string; baseUrl?: string }>()

const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const controlOpen = ref(false)
const access = useThisNodeAccessStore()
const windowNode = useWindowNodeContextStore()
const nodeAccess = useNodeAccessStore()
/** Owner actions (NA-5, NA-11): a desktop window holding the node's owner credential; never a browser or a phone. */
const isOwnerWindow = computed(() => typeof window !== 'undefined' && Boolean(window.electronAPI)
  && (windowNode.isEmbeddedWindow || nodeAccess.stateOf(windowNode.entryId) === 'connected'))

const refresh = (): void => { if (isOwnerWindow.value) void access.refreshCodeAddress() }
onMounted(refresh)
watch(isOwnerWindow, refresh)
</script>

<style scoped>
/* autobyteus-661 F-PC-01: This node's parts lay out by this card's width (@container in PrivateNetworkCard, NodeCodePanel). */
.this-node-card { container-type: inline-size; }
</style>
