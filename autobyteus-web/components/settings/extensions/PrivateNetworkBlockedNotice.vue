<template>
  <!-- autobyteus-661 REQ-017 (Solution Designer CR-T5-001 (b); VIS-P1-09): AutoByteus's own notice above the network extension's
       page. It is a guess, worded as one: the node's machine is online, but it does not answer AutoByteus. -->
  <div v-if="blocked.length" class="mb-4 flex flex-col gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-5 text-amber-900" role="alert" data-testid="private-network-possibly-blocked">
    <p v-for="node in blocked" :key="node.nodeId">{{ t('nodes.privateNetwork.possiblyBlocked', { name: node.name }) }}</p>
    <p>{{ t('nodes.privateNetwork.blockedAdvice') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeListStore } from '~/stores/nodeListStore'
import { useNodeStore } from '~/stores/nodeStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { EMBEDDED_ENTRY_ID } from '~/types/node'

/**
 * The nodes this node controls or pairs with over the private network that looked blocked when last asked: the node's
 * peers (`privateNetwork.possiblyBlocked`), and the controlled nodes this window probed (CR-T5-002), each once.
 */
const { t } = useLocalization()
const network = usePrivateNetworkNodesStore()
const windowNode = useWindowNodeContextStore()
const list = useNodeListStore()
const nodeStore = useNodeStore()
const blocked = computed(() => {
  const nodes = new Map(network.possiblyBlocked.map((node) => [node.nodeId, node]))
  // Window probes went through this computer's node (AR-004): they count only while it is joined (CR-T5-004).
  if (network.thisComputerReady) {
    for (const row of list.rows) {
      const probe = list.facts[row.key]?.probe
      if (probe && !probe.ok && probe.cause === 'possiblyBlocked' && !nodes.has(row.nodeId ?? row.key)) nodes.set(row.nodeId ?? row.key, { nodeId: row.nodeId ?? row.key, name: row.name })
    }
  }
  return [...nodes.values()]
})
onMounted(() => {
  void network.load({
    isEmbeddedWindow: windowNode.isEmbeddedWindow,
    embeddedBaseUrl: nodeStore.nodes.find((entry) => entry.id === EMBEDDED_ENTRY_ID)?.baseUrl ?? null,
  })
})
</script>
