<template>
  <!-- relative: the row anchors its hidden labels, so bringing it into view does not move the app's frame -->
  <li ref="root" class="nr relative transition-colors duration-700 focus:outline-none" tabindex="-1" :class="list.flashKey === row.key ? 'bg-blue-50/70' : ''" :data-testid="`node-row-${row.key}`">
    <div class="nr-grid px-5 py-3">
      <NodeRowName :row="row" />

      <!-- Controlled nodes: what control gives (the server's version, its automatic update). Paired nodes: whose node it is. -->
      <template v-if="controlled">
        <div class="nr-cell nr-version" :data-testid="`node-control-${row.key}`">
          <span class="nr-label">{{ t('nodes.row.columns.version') }}</span>
          <NodeServerUpdate v-if="serverAsked" :row="row" part="cell" />
          <span v-else class="nr-line text-slate-400"><span aria-hidden="true">–</span><span class="sr-only">{{ t('nodes.row.versionUnknown') }}</span></span>
        </div>
        <div v-if="autoUpdates.supported()" class="nr-cell nr-auto">
          <span class="nr-label">{{ t('nodes.row.columns.auto') }}</span>
          <NodeAutoUpdate v-if="autoUpdate" part="switch" :name="row.name" :entry-id="autoUpdate.entryId" :can-update="autoUpdate.canUpdate" />
        </div>
      </template>
      <p v-else class="nr-cell nr-owner" :data-testid="`node-control-${row.key}`">
        <span class="nr-label">{{ t('nodes.row.columns.owner') }}</span>
        <span v-if="ownerText" class="nr-line min-w-0 break-all text-slate-900" :data-testid="`node-owner-${row.key}`">{{ ownerText }}</span>
        <span v-else class="nr-line text-slate-400"><span aria-hidden="true">–</span><span class="sr-only">{{ t('nodes.row.owner.unknown') }}</span></span>
      </p>

      <div class="nr-cell nr-pairing" :data-testid="`node-paired-${row.key}`">
        <span class="nr-label">{{ t(controlled ? 'nodes.row.columns.pairing' : 'nodes.row.columns.agents') }}</span>
        <NodeRowPairing ref="pairingCell" :row="row" :asking="unpairAsk" :checking-allow="checkingAllow" @ask-unpair="askUnpair" @pair-again="pairAgain" />
      </div>

      <!-- what he can do with the node, in words, in one place in both lists -->
      <div class="nr-actions">
        <template v-if="controlled">
          <button
            v-if="list.canOpen(row.key)"
            type="button"
            class="nr-link"
            :title="t(k('row.openNode'), { name: row.name })"
            :aria-label="t(k('row.openNode'), { name: row.name })"
            :data-testid="`node-open-${row.key}`"
            @click="openRow"
          >{{ t('nodes.row.open') }}</button>
          <button
            v-if="canRemove"
            type="button"
            class="nr-link nr-link--quiet nr-last"
            :title="t(k('row.removeNode'), { name: row.name })"
            :aria-label="t(k('row.removeNode'), { name: row.name })"
            :data-testid="`node-remove-${row.key}`"
            @click="dialog.request('remove', row.key)"
          >{{ t('nodes.row.remove') }}</button>
        </template>
        <template v-else>
          <button v-if="canTakeControl" ref="controlButton" type="button" class="nr-link" :aria-expanded="controlOpen" :aria-label="t('nodes.takeControl.label', { name: row.name })" :data-testid="`node-take-control-open-${row.key}`" @click="openControl">{{ t('nodes.sections.control') }}</button>
          <button v-if="canUnpairHere" ref="unpairButton" type="button" class="nr-link nr-link--quiet nr-last" :aria-expanded="unpairAsk" :aria-label="t('nodes.row.unpairLabel', { name: row.name })" :data-testid="`node-unpair-${row.key}`" @click="askUnpair">{{ t('nodes.privateNetwork.unpair') }}</button>
        </template>
      </div>

      <!-- Unpair: asked right under the pairing -->
      <NodeUnpairQuestion v-if="unpairAsk && (paired || canUnpairHere)" class="nr-question" :row-key="row.key" :name="row.name" :what="unpairWhat" :after="unpairAfter" @confirm="unpair" @cancel="cancelUnpair" />

      <!-- notes: one form for every one of them, and only when there is something to say -->
      <div class="nr-notes space-y-1.5 empty:hidden" aria-live="polite">
        <!-- this row came from Paired nodes; said once, until the page is left or its pairing changes -->
        <NodeRowNote v-if="movedHere && !unpairAsk" tone="ok" role="status" :data-testid="`node-moved-${row.key}`">{{ t('nodes.row.moved', { name: row.name }) }}</NodeRowNote>
        <NodeAccessNotice v-if="needsConnecting" :row="row" />
        <p v-if="view.checking && slowCheck" class="text-sm leading-5 text-slate-500" :data-testid="`node-line-${row.key}`">{{ t(k('row.checkingLine'), { name: row.name }) }}</p>
        <NodeRowNote v-else-if="shownLine" :tone="shownLine.tone" :data-testid="`node-line-${row.key}`"><span v-if="lineHead" class="font-medium">{{ lineHead }}</span>{{ lineHead ? ' ' : '' }}<span :class="lineHead ? 'text-slate-600' : ''">{{ lineText }}</span><template v-if="shownLine.fix" #action>&ensp;<button type="button" class="nr-link" :data-testid="`node-fix-${row.key}`" @click="runFix">{{ lineFixLabel }}</button></template></NodeRowNote>
        <NodeRowNote v-if="providerNote" tone="warn" :data-testid="`node-provider-off-${row.key}`">{{ t('nodes.privateNetwork.rowNotOn', { name: provider!.name }) }}</NodeRowNote>
        <template v-if="serverAsked">
          <NodeServerUpdate :row="row" part="notice" />
          <NodeAutoUpdate v-if="autoUpdate" part="note" :name="row.name" :entry-id="autoUpdate.entryId" :can-update="autoUpdate.canUpdate" />
        </template>
        <!-- private-network-661 (F-5): Pair again with a node this app does not control, over the local network, asks first; so
             does a one-click Pair over it (autobyteus-944), which the dialog store holds until the answer -->
        <LocalAllowPrompt v-if="askLocal" @allowed="askLocal = false; pairAgainByRequest()" @cancel="askLocal = false" />
        <LocalAllowPrompt v-if="dialog.allowFirst?.key === row.key" @allowed="dialog.allowed()" @cancel="dialog.cancelAllow()" />
        <NodeTakeControl v-if="canTakeControl && controlOpen" :row="row" @close="closeControl" />
      </div>

      <!-- details: the full offer list, then the connection details -->
      <div v-if="showDetails && expanded" class="nr-details" :data-testid="`node-details-${row.key}`">
        <RemoteCollaborationOfferList v-if="(view.offers ?? []).length" :entries="view.offers ?? []" :test-id="`node-offer-${row.key}-list`" />
        <div :class="(view.offers ?? []).length ? 'mt-4' : ''">
          <NodeConnectionDetails ref="details" :row="row" :over="provider?.name ?? ''" @guide="emit('guide')" />
        </div>
      </div>
    </div>
  </li>
</template>

<style scoped>
/* autobyteus-950: the columns stand in NodeList.vue (one set for both lists and their headings), by the width of the card,
   not the window. Below that width the cells stack, each with its label. */
.nr-grid { display: grid; align-items: start; row-gap: 0.25rem; grid-template-columns: minmax(0, 1fr) auto; column-gap: 0.75rem; }
.nr-name { grid-column: 1 / -1; grid-row: 1; }
.nr-cell.nr-auto:not(:has(button)) { display: none; }
.nr-actions { grid-column: 2; grid-row: 1; display: flex; column-gap: 1rem; }
.nr-cell { grid-column: 1 / -1; display: flex; min-width: 0; gap: 0.5rem; padding-left: 1.375rem; font-size: 0.875rem; line-height: 1.25rem; }
.nr-label { display: flex; width: 5rem; flex-shrink: 0; align-items: center; height: 1.75rem; font-size: 0.75rem; color: #94a3b8; }
.nr-question { grid-column: 1 / -1; padding: 0.25rem 0 0.25rem 1.375rem; }
.nr-notes, .nr-details { grid-column: 1 / -1; padding: 0.125rem 0 0.25rem 1.375rem; }
.nr-details { margin-top: 0.5rem; }
@container (min-width: 44rem) {
  .nr-grid { grid-template-columns: var(--nr-columns); column-gap: var(--nr-gap); row-gap: 0; }
  .nr-cell, .nr-cell.nr-auto:not(:has(button)) { display: block; padding: 0; }
  .nr-version :deep(.nr-link) { white-space: nowrap; }
  .nr-label { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
  .nr-version { grid-column: 2; }
  .nr-auto { grid-column: 3; }
  .nr-owner { grid-column: 2 / span 2; }
  .nr-pairing { grid-column: 4; }
  /* the question stands right under the pairing's first line, beside the name's second */
  .nr-name { grid-column: 1; }
  .nr-name, .nr-version { grid-row: 1 / span 2; }
  .nr-question { grid-column: 4 / -1; grid-row: 2; padding: 0 0 0.25rem; }
  .nr-notes { grid-row: 3; }
  .nr-details { grid-row: 4; }
  /* two places, the same in every row of both lists: what he does with the node, then what ends it */
  .nr-actions { grid-column: 5; display: grid; grid-template-columns: var(--nr-actions); }
  .nr-last { grid-column: 2; justify-self: start; }
  .nr-notes, .nr-details { padding-top: 0.375rem; }
}
</style>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import LocalAllowPrompt from '~/components/settings/nodes/LocalAllowPrompt.vue'
import NodeAccessNotice from '~/components/settings/nodes/NodeAccessNotice.vue'
import NodeAutoUpdate from '~/components/settings/nodes/NodeAutoUpdate.vue'
import NodeConnectionDetails from '~/components/settings/nodes/NodeConnectionDetails.vue'
import NodeRowName from '~/components/settings/nodes/NodeRowName.vue'
import NodeRowNote from '~/components/settings/nodes/NodeRowNote.vue'
import NodeRowPairing from '~/components/settings/nodes/NodeRowPairing.vue'
import NodeServerUpdate from '~/components/settings/nodes/NodeServerUpdate.vue'
import NodeTakeControl from '~/components/settings/nodes/NodeTakeControl.vue'
import NodeUnpairQuestion from '~/components/settings/nodes/NodeUnpairQuestion.vue'
import RemoteCollaborationOfferList from '~/components/settings/RemoteCollaborationOfferList.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeRowState } from '~/composables/useNodeRowState'
import { useManagedComputersStore } from '~/stores/managedComputersStore'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useNodeAutoUpdateStore } from '~/stores/nodeAutoUpdateStore'
import { useNodeChangeDialogStore } from '~/stores/nodeChangeDialogStore'
import { useNodeListStore } from '~/stores/nodeListStore'
import type { NodeRow } from '~/stores/nodeRowStatus'
import { useNodeServerUpdateStore } from '~/stores/nodeServerUpdateStore'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { causeText, failureText, NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'

/**
 * One node (extensions-ui-516 pairing-contract §9; autobyteus-950): its name and address; its server version and automatic
 * update, or whose it is; its pairing, or the agents; Open and Remove, or Control and Unpair; notes; details. The row places
 * these and holds what is open in it; its facts are `useNodeRowState`'s.
 */
const props = defineProps<{ row: NodeRow }>()
const emit = defineEmits<{ guide: [] }>()

const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const list = useNodeListStore()
const dialog = useNodeChangeDialogStore()
const network = usePrivateNetworkNodesStore()
const {
  view, controlled, needsConnecting, paired, legacy, owner, canTakeControl, canUnpairHere,
  computer, madeHere, provider, change, shownLine,
} = useNodeRowState(() => props.row)

const access = useNodeAccessStore()
onMounted(() => { void access.initialize() })
const root = ref<HTMLElement | null>(null)

// ---- control: the server's version and its automatic update, Open and Remove
/** The node's server version is an owner read: a node this desktop has no key for, or does not control, cannot answer it. */
const serverAsked = computed(() => !props.row.isEmbedded && !needsConnecting.value && controlled.value)
const autoUpdates = useNodeAutoUpdateStore()
const serverUpdates = useNodeServerUpdateStore()
/** The automatic update of a node that answered about its server, through the row's first desktop entry (autobyteus-356). */
const autoUpdate = computed(() => {
  const server = serverUpdates.entries[props.row.key]
  const entryId = props.row.entryIds[0]
  if (!serverAsked.value || !entryId || !server || server.connection === 'unknown') return null
  return { entryId, canUpdate: server.status?.inPlaceUpdate === 'available' }
})

/** shared-folders-808: a computer's state is followed while its row is shown, also one known as such only after mounting. */
const computers = useManagedComputersStore()
let releaseComputers: (() => void) | null = null
watch(() => Boolean(props.row.peer?.computer || computer.value), (isComputer) => {
  if (isComputer && !releaseComputers) releaseComputers = computers.observe()
}, { immediate: true })
onBeforeUnmount(() => releaseComputers?.())
const openRow = async (): Promise<void> => {
  // A stopped computer starts first; its window opens once it runs (autobyteus-808 DEC-031).
  if (computer.value && !(await computers.readyForWindow(computer.value.computerId))) return
  await list.openNode(props.row.key)
}
const windowNode = useWindowNodeContextStore()
/**
 * No Remove on this computer's own node, nor on a computer made here (the app would add it again; Delete in Computers
 * takes it away). Until this computer's window knows which those are, no row shows it, so it never appears and goes.
 */
const canRemove = computed(() => !props.row.isEmbedded && !madeHere.value && !(windowNode.isEmbeddedWindow && computers.status === 'loading'))

// ---- a paired node this app does not control: whose it is, Control
const ownerText = computed(() => (owner.value === 'you' ? t('nodes.row.owner.you') : owner.value === 'account' ? props.row.peer!.account! : ''))
const controlOpen = ref(false)
const controlButton = ref<HTMLButtonElement | null>(null)
const openControl = (): void => { unpairAsk.value = false; controlOpen.value = true }
const closeControl = async (): Promise<void> => {
  controlOpen.value = false
  await nextTick()
  controlButton.value?.focus()
}

// ---- pairing: Pair again with a node this app does not control, and Unpair
const checkingAllow = ref(false)
const askLocal = ref(false)
const pairAgainByRequest = (): void => {
  const peer = props.row.peer
  if (!peer || !props.row.nodeId) return
  void network.requestPair({ key: props.row.nodeId, address: peer.address, nodeId: props.row.nodeId, machine: peer.machine, name: props.row.name },
    () => list.askAll()).catch(() => list.askAgain(props.row.key))
}
/** Pair again: a controlled node in one click (both sides); another one through their Accept (asks first to allow the local network). */
const pairAgain = async (): Promise<void> => {
  if (controlled.value) { void dialog.pairDirect(props.row.key); return }
  unpairAsk.value = false
  checkingAllow.value = true
  try {
    if (await network.needsLocalAllow((props.row.peer?.address ?? '').replace(/^https?:\/\//, ''))) askLocal.value = true
    else pairAgainByRequest()
  } catch {
    list.askAgain(props.row.key)
  } finally {
    checkingAllow.value = false
  }
}

const unpairAsk = ref(false)
const unpairButton = ref<HTMLButtonElement | null>(null)
const pairingCell = ref<InstanceType<typeof NodeRowPairing> | null>(null)
const askUnpair = (): void => { controlOpen.value = false; askLocal.value = false; unpairAsk.value = true }
const cancelUnpair = async (): Promise<void> => {
  unpairAsk.value = false
  await nextTick()
  if (controlled.value) pairingCell.value?.focusUnpair()
  else unpairButton.value?.focus()
}
const unpair = (): void => { unpairAsk.value = false; void dialog.unpair(props.row.key) }
const unpairWhat = computed(() => t(legacy.value ? 'nodes.change.removeEntry' : 'nodes.change.endsPairing'))
/** One line on what he can do after it: a controlled node stays his, in the state it is in. */
const unpairAfter = computed(() => {
  if (!controlled.value) return t('nodes.change.undoUnpairPaired', { name: props.row.name })
  if (needsConnecting.value) return t('nodes.change.staysNeedsConnecting')
  return t(view.value.reachable === false ? 'nodes.change.staysNoAnswer' : 'nodes.change.staysControlled')
})

// ---- what stands under the row
const movedHere = computed(() => controlled.value && paired.value && !change.value && Boolean(list.movedFromPaired[props.row.key]))
/** DS-008: a row that just came from Paired nodes is brought into view with the focus. */
const arrive = async (): Promise<void> => {
  if (list.arrivedKey !== props.row.key || !controlled.value) return
  list.arrivedKey = null
  await nextTick()
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  root.value?.scrollIntoView?.({ block: 'center', behavior: still ? 'auto' : 'smooth' })
  root.value?.focus({ preventScroll: true })
}
watch(() => list.arrivedKey, () => { void arrive() })
onMounted(() => { void arrive() })

/** A check that takes longer than a moment says how long it may take; until then the turning dot is enough. */
const slowCheck = ref(false)
let slowTimer: ReturnType<typeof setTimeout> | undefined
watch(() => view.value.checking, (checking) => {
  clearTimeout(slowTimer)
  slowCheck.value = false
  if (checking) slowTimer = setTimeout(() => { slowCheck.value = true }, 3_000)
}, { immediate: true })
onBeforeUnmount(() => clearTimeout(slowTimer))

/** own-vpn-736 (design, C5; autobyteus-737 AC-017): a peer paired over a provider that is not on cannot be reached. */
const providerNote = computed(() => !change.value && provider.value?.on === false && shownLine.value?.kind !== 'unreachable')

const lineHead = computed(() => {
  const line = shownLine.value
  if (line?.kind === 'unreachable') return t(k('line.unreachableHead'))
  if (line?.kind === 'partial') return t(k('line.partialHead'), { name: props.row.name })
  return ''
})
const lineText = computed(() => {
  const line = shownLine.value
  const name = props.row.name
  switch (line?.kind) {
    case 'unreachable': return causeText(t, line.cause, line.host ?? '', undefined, name)
    case 'partial': return line.error ? failureText(t, line.error, { node: name, name: line.stepName }) : ''
    case 'notRegisteredThere': return t(k('line.notRegisteredThere'), { name })
    case 'notPaired': return t(k('line.notPaired'), { name })
    case 'different': return t(k('line.different'))
    case 'notRegisteredHereInfo': return t(k('line.notRegisteredHere'), { name })
    default: return ''
  }
})
const FIX_LABEL = { pairAgain: 'line.fixPairAgain', changeAddress: 'line.fixChangeAddress',
  checkAgain: 'line.fixCheckAgain', tryAgain: 'line.fixTryAgain' } as const
const lineFixLabel = computed(() => shownLine.value?.fix ? t(k(FIX_LABEL[shownLine.value.fix])) : '')

const details = ref<InstanceType<typeof NodeConnectionDetails> | null>(null)
const showDetails = computed(() => paired.value && !view.value.checking && !change.value)
const expanded = computed({ get: () => Boolean(list.expanded[props.row.key]), set: (value: boolean) => { list.expanded[props.row.key] = value } })
/** Every button that changes another node opens the confirmation first (REQ-706); Check again asks the row again. */
const runFix = async (): Promise<void> => {
  switch (shownLine.value?.fix) {
    case 'pairAgain': case 'tryAgain': return dialog.request('finish', props.row.key)
    case 'checkAgain': return list.askAgain(props.row.key)
    case 'changeAddress':
      expanded.value = true
      await nextTick()
      details.value?.startAddress()
  }
}
</script>
