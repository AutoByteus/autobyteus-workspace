<template>
  <!-- autobyteus-950: the Pairing cell of a controlled row, the Agents cell of a paired one: paired, not paired, paired
       before the update, or what is running; and what a pair gives (the agents). In Paired nodes every row is paired, so
       only the agents show there, and only a problem in words. -->
  <div class="min-w-0">
    <p v-if="change === 'unpairing'" class="nr-line">
      <span class="inline-flex items-center gap-2 text-slate-600" role="status"><span class="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />{{ t('nodes.privateNetwork.unpairing') }}</span>
    </p>
    <template v-else-if="legacy">
      <p class="nr-line gap-1.5 text-amber-700" :data-testid="`node-legacy-${row.key}`"><span class="mt-[0.6875rem] h-1.5 w-1.5 flex-shrink-0 self-start rounded-full bg-amber-500" aria-hidden="true" /><span class="py-1" :data-testid="`node-legacy-mark-${row.key}`">{{ t('nodes.pairAgain.mark') }}</span></p>
      <p class="nr-line nr-line--second gap-x-3">
        <template v-if="legacy.phase === 'waiting'">
          <span class="inline-flex items-center gap-2 text-slate-600" role="status"><span class="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />{{ t('nodes.pairAgain.waiting') }}</span>
          <button type="button" class="nr-link nr-link--quiet" :data-testid="`node-legacy-cancel-${row.key}`" @click="cancelPairAgain">{{ t('nodes.privateNetwork.cancel') }}</button>
        </template>
        <span v-else-if="legacy.phase === 'pairing' || checkingAllow" class="inline-flex items-center gap-2 text-slate-600" role="status" :data-testid="`node-pairing-${row.key}`"><span class="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />{{ t('nodes.privateNetwork.found.pairing') }}</span>
        <span v-else-if="legacyOlder" class="text-slate-600" :data-testid="`node-legacy-older-${row.key}`">{{ t('nodes.pairAgain.older', { name: row.name }) }}</span>
        <button
          v-else
          type="button"
          class="nr-link"
          :title="view.reachable !== true && !view.checking ? t(k('row.unreachableSwitch'), { name: row.name }) : undefined"
          :aria-label="t('nodes.pairAgain.label', { name: row.name })"
          :disabled="view.checking || view.reachable !== true"
          :data-testid="`node-pair-again-${row.key}`"
          @click="emit('pairAgain')"
        >{{ t('nodes.pairAgain.button') }}</button>
      </p>
    </template>
    <p v-else-if="change === 'pairing'" class="nr-line">
      <span class="inline-flex items-center gap-2 text-slate-600" role="status" :data-testid="`node-pairing-${row.key}`"><span class="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />{{ t('nodes.privateNetwork.found.pairing') }}</span>
    </p>
    <p v-else-if="paired && controlled" class="nr-line gap-x-3 text-slate-900">
      <span :title="pairedTitle" :data-testid="`node-paired-mark-${row.key}`">{{ t('nodes.privateNetwork.paired') }}</span>
      <button v-if="!asking" ref="unpairButton" type="button" class="nr-link nr-link--quiet" :aria-label="t('nodes.row.unpairLabel', { name: row.name })" :data-testid="`node-unpair-${row.key}`" @click="emit('askUnpair')">{{ t('nodes.privateNetwork.unpair') }}</button>
    </p>
    <p v-else-if="!paired" class="nr-line gap-x-3 text-slate-500">
      <span :data-testid="`node-unpaired-mark-${row.key}`">{{ t('nodes.row.notPaired') }}</span>
      <button
        v-if="row.nodeId && !needsConnecting"
        type="button"
        class="nr-link"
        :title="pairDisabled && !view.checking ? t(k('row.unreachableSwitch'), { name: row.name }) : t('nodes.privateNetwork.pairedLine')"
        :aria-label="t('nodes.privateNetwork.pairRowLabel', { name: row.name })"
        :disabled="pairDisabled"
        :data-testid="`node-pair-${row.key}`"
        @click="pair"
      >{{ t('nodes.privateNetwork.pairRow') }}</button>
    </p>
    <!-- what the paired node shares; opens the list and the connection details -->
    <button v-if="showOffer" type="button" class="nr-offer" :class="{ 'nr-offer--first': !controlled }" :aria-expanded="open" :title="offerNames || undefined" :data-testid="`node-offer-${row.key}-toggle`" @click="list.expanded[row.key] = !open">
      <span :data-testid="`node-offer-${row.key}-summary`">{{ offerText }}</span>&nbsp;<svg class="inline-block h-3.5 w-3.5 text-slate-400 transition-transform" :class="open ? 'rotate-90' : ''" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeRowState } from '~/composables/useNodeRowState'
import { useNodeChangeDialogStore } from '~/stores/nodeChangeDialogStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import type { NodeRow } from '~/stores/nodeRowStatus'
import { useNodeServerUpdateStore } from '~/stores/nodeServerUpdateStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'

const props = defineProps<{
  row: NodeRow
  /** The Unpair question of this row is open. */
  asking: boolean
  /** Pair again is asking this node whether it must allow its local network first. */
  checkingAllow: boolean
}>()
const emit = defineEmits<{ askUnpair: []; pairAgain: [] }>()
const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const list = useNodeListStore()
const dialog = useNodeChangeDialogStore()
const network = usePrivateNetworkNodesStore()
const { view, controlled, needsConnecting, paired, legacy, provider, change } = useNodeRowState(() => props.row)

/** It runs an older AutoByteus than this app: pairing again works once it is updated (autobyteus-661 REQ-012). */
const serverUpdates = useNodeServerUpdateStore()
const legacyOlder = computed(() => Boolean(legacy.value) && serverUpdates.entries[props.row.key]?.status?.target?.relation === 'newer')
const cancelPairAgain = (): void => { if (props.row.nodeId) void network.cancel(props.row.nodeId) }

/** Pair on a node this app controls: one click, no Accept, no confirmation (pairing-contract §3 case 1). */
const pairDisabled = computed(() => !props.row.nodeId || view.value.checking || dialog.preparing === props.row.key
  // A node that does not answer cannot be set up.
  || view.value.reachable !== true)
const pair = (): void => { void dialog.pairDirect(props.row.key) }

/** "Over {network}" is in the tooltip of "Paired", and in the connection details. */
const pairedTitle = computed(() => (provider.value?.name ? t('nodes.row.pairedOver', { name: provider.value.name }) : t('nodes.privateNetwork.pairedLine')))

const open = computed(() => Boolean(list.expanded[props.row.key]))
const showOffer = computed(() => paired.value && !view.value.checking && !change.value && !(props.asking && controlled.value))
/** What the paired node shares ("7 Agents · 2 Agent Teams"). */
const OFFER = 'settings.components.settings.RemoteCollaboration.offer.'
const offerText = computed(() => {
  const offers = view.value.offers
  if (offers === null) return t(k('detail.connection'))
  const agents = offers.filter((entry) => entry.kind === 'agent').length
  const teams = offers.length - agents
  return [agents && (agents === 1 ? t(`${OFFER}agentOne`) : t(`${OFFER}agentsCount`, { count: agents })),
    teams && (teams === 1 ? t(`${OFFER}teamOne`) : t(`${OFFER}teamsCount`, { count: teams }))].filter(Boolean).join(' · ') || t('nodes.row.noAgents')
})
const offerNames = computed(() => (view.value.offers ?? []).map((entry) => entry.name).sort((a, b) => a.localeCompare(b)).join(', '))

const unpairButton = ref<HTMLButtonElement | null>(null)
defineExpose({ focusUnpair: () => unpairButton.value?.focus() })
</script>

<style scoped>
.nr-offer { display: block; max-width: 100%; line-height: 1.25rem; text-align: left; border-radius: 0.25rem; color: #64748b; }
.nr-offer--first { padding: 0.25rem 0; }
.nr-offer:hover { color: #0f172a; }
.nr-offer:focus-visible { outline: none; box-shadow: 0 0 0 2px #3b82f6; }
</style>
