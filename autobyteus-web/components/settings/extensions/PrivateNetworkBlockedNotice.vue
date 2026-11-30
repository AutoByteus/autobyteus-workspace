<template>
  <!-- autobyteus-661 REQ-017 (Solution Designer CR-T5-001 (b); VIS-P1-09): AutoByteus's own notice above Private Network's
       page. It is a guess, worded as one: the node's machine is online, but it does not answer AutoByteus. -->
  <div v-if="network.possiblyBlocked.length" class="mb-4 flex flex-col gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-5 text-amber-900" role="alert" data-testid="private-network-possibly-blocked">
    <p v-for="node in network.possiblyBlocked" :key="node.nodeId">{{ t('nodes.privateNetwork.possiblyBlocked', { name: node.name }) }}</p>
    <p>{{ t('nodes.privateNetwork.blockedAdvice') }}</p>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

/** The nodes this node controls or pairs with over the private network that looked blocked when last asked (the node's `privateNetwork.possiblyBlocked`). */
const { t } = useLocalization()
const network = usePrivateNetworkNodesStore()
const windowNode = useWindowNodeContextStore()
onMounted(() => { void network.load({ isEmbeddedWindow: windowNode.isEmbeddedWindow }) })
</script>
