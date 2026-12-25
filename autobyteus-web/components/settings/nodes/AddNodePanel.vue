<template>
  <!-- extensions-ui-516 (founder 2026-11-25), autobyteus-661 REQ-021: one form; the access code is a field of it, not a second
       mode. Pasting a code fills in the address; without a code the node is listed and asks for one ("Needs connecting"). -->
  <form class="border-y border-slate-200 bg-slate-50 px-5 pb-4 pt-3.5" data-testid="add-node-panel" @submit.prevent="submit">
    <h4 class="mb-2.5 text-sm font-semibold text-slate-900">{{ network.joined ? t('nodes.sections.addTitle') : t('nodes.sections.addTitlePlain') }}</h4>
    <div class="anp-grid gap-3" data-testid="add-node-grid">
      <div class="anp-address">
        <input
          v-model="draft.address"
          type="text"
          class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-[0.8125rem] text-slate-900 shadow-sm transition placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          :class="errors.address ? 'border-red-300' : ''"
          :placeholder="t(k('add.addressPlaceholder'))"
          :aria-label="t(k('add.address'))"
          :aria-invalid="Boolean(errors.address)"
          :disabled="busy"
          data-testid="add-node-address"
        >
        <p v-if="errors.address" class="mt-1.5 text-sm text-red-600" role="alert" data-testid="add-node-address-error">{{ errors.address }}</p>
      </div>
      <div>
        <input
          v-model="draft.name"
          type="text"
          class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          :class="errors.name ? 'border-red-300' : ''"
          :placeholder="codeRead ? t('nodes.nodeCode.namePlaceholderWithCode') : t(k('add.namePlaceholder'))"
          :aria-label="t(k('add.name'))"
          :aria-invalid="Boolean(errors.name)"
          :disabled="busy"
          data-testid="add-node-name"
        >
        <p v-if="errors.name" class="mt-1.5 text-sm text-red-600" role="alert" data-testid="add-node-name-error">{{ errors.name }}</p>
      </div>
      <div>
        <input
          v-model="draft.code"
          type="text"
          spellcheck="false"
          autocomplete="off"
          class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 shadow-sm transition placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          :class="codeError ? 'border-red-300' : ''"
          :placeholder="t('nodes.nodeCode.fieldPlaceholder')"
          :aria-label="t('nodes.nodeCode.label')"
          :aria-invalid="Boolean(codeError)"
          :disabled="busy"
          data-testid="add-node-code"
          @input="onCode"
        >
        <p v-if="codeError" class="mt-1.5 text-sm text-red-600" role="alert" data-testid="add-node-code-error">{{ codeError }}</p>
        <p v-else-if="usedAddress && !codeStep && !needsJoin" class="mt-1.5 text-xs text-emerald-700" data-testid="add-node-code-read">{{ pairedName ? t('nodes.nodeCode.readPaired', { name: pairedName }) : t('nodes.nodeCode.readOk', { address: usedAddress }) }}</p>
      </div>
      <button
        type="submit"
        class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-50"
        :disabled="busy || needsJoin"
        data-testid="add-node-submit"
      >
        <svg v-if="!busy" class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke-linecap="round" /></svg>
        <span v-else class="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
        {{ busy ? t(k('add.checking')) : t(k('add.submit')) }}
      </button>
    </div>

    <!-- private-network-661 (REQ-010): this computer reaches a private address only through its own node's private network -->
    <NodeJoinFirstNotice v-if="needsJoin && !codeError" class="mt-3" :address="usedAddress" />
    <p v-else-if="codeStep" class="mt-2 flex items-center gap-2 text-sm text-slate-600" role="status" data-testid="add-node-code-step">
      <span class="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 motion-reduce:animate-none" aria-hidden="true" />{{ codeStep }}
    </p>
    <p v-else-if="duplicate" class="mt-3 flex items-center gap-2 text-sm text-blue-700" role="status" data-testid="add-node-duplicate"><NodeNoticeIcon tone="info" />{{ t(k('add.duplicate'), { name: duplicate }) }}</p>
    <p v-else class="mt-2 text-xs leading-5 text-slate-500" data-testid="add-node-hint">{{ t('nodes.nodeCode.formHint') }}</p>
  </form>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import NodeNoticeIcon from '~/components/settings/nodes/NodeNoticeIcon.vue'
import { useLocalization } from '~/composables/useLocalization'
import { isValidNodeName, useNodeListStore } from '~/stores/nodeListStore'
import { NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'
import NodeJoinFirstNotice from '~/components/settings/nodes/NodeJoinFirstNotice.vue'
import { useAddWithAccessCode } from '~/composables/useAddWithAccessCode'
import { usePrivateNetworkNodesStore } from '~/stores/privateNetworkNodesStore'
import { accessCodeAddressFor, looksLikeAccessCode, readAccessCode } from '~/utils/accessCode'

/**
 * The always-open add form (UIS-003; extensions-ui-516, founder 2026-11-25): Address, Name, Access code, Add node in one form
 * (no "Pair with it": the row's Pair is the only pairing control, DEC-015). An access code (pairing-contract §6) fills in
 * its default address into an Address field the owner has not typed in; a typed address is used when the code names it
 * (autobyteus-944). Its setup code is exchanged for this app's owner credential, so the node is added under this
 * AutoByteus's control (`useAddWithAccessCode`). Without a code the node is listed and its row asks for one ("Needs connecting").
 */
const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const store = useNodeListStore()
/** "Add a node that isn't found" while a private network finds nodes; plain "Add a node" without one. */
const network = usePrivateNetworkNodesStore()

const draft = reactive({ address: '', name: '', code: '' })
const errors = reactive({ address: '', name: '' })
const duplicate = ref('')
const busy = ref(false)
const codeError = ref('')
const codeStep = ref('')
const codeRead = computed(() => {
  const reading = draft.code.trim() ? readAccessCode(draft.code) : null
  return reading?.ok ? reading.fields : null
})
/** Where Add would use the code (autobyteus-944): the address in the field, else the code's default one; '' without a
    code, and for an address the code does not name (Add refuses it, so nothing is promised about it). */
const usedAddress = computed(() => (codeRead.value ? accessCodeAddressFor(codeRead.value, draft.address) ?? '' : ''))
/** The code is for a node in Paired nodes (autobyteus-950 B-4): said before Add, as its row will move. */
const pairedName = computed(() => store.rows.find((row) => row.nodeId === codeRead.value?.nodeId && !row.entryIds.length && row.peer?.paired)?.name ?? '')
/** That address is on the private network, and this computer's node is not (REQ-010, G1). */
const needsJoin = computed(() => network.needsJoinFor(usedAddress.value))

/** What a pasted code last filled into the Address field: a later code replaces that, never what the owner typed. */
let filledAddress = ''
/** Pasting a code fills in its default address; a text that is not a code says so at once. */
const onCode = (): void => {
  codeError.value = ''
  if (!draft.code.trim()) return
  const code = codeRead.value
  if (!code || !looksLikeAccessCode(draft.code)) { codeError.value = t('nodes.nodeCode.errorNotCode'); return }
  if (!draft.address.trim() || draft.address === filledAddress) draft.address = filledAddress = code.address
}

const reset = (): void => { draft.address = ''; draft.name = ''; draft.code = ''; filledAddress = '' }

const adder = useAddWithAccessCode()
const addWithCode = async (): Promise<void> => {
  busy.value = true
  try {
    // Without a typed name, a node that was paired keeps the name its row had.
    const result = await adder.add(draft.code, { name: draft.name, address: draft.address, expectName: pairedName.value || undefined, onStep: (step) => { codeStep.value = step } })
    if (!result.ok) {
      if (result.field === 'duplicate') duplicate.value = result.existing
      else if (result.field === 'address') errors.address = result.message
      else codeError.value = result.message
      return
    }
    // The node is listed under control; its row's Pair is the only pairing control (DEC-015). A paired node's row moved
    // here from Paired nodes, and is brought into view.
    reset()
    if (result.cameFromPaired) store.showMoved(result.nodeId)
  } catch (cause) {
    codeError.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    codeStep.value = ''
    busy.value = false
  }
}

const submit = async (): Promise<void> => {
  if (busy.value) return
  errors.address = ''
  errors.name = ''
  codeError.value = ''
  duplicate.value = ''
  if (draft.code.trim()) {
    if (draft.name.trim() && !isValidNodeName(draft.name)) { errors.name = t(k('add.errorName')); return }
    await addWithCode(); return
  }
  busy.value = true
  try {
    const result = await store.addNode({ address: draft.address, name: draft.name })
    if (result.ok) {
      // Success is silent: the row appears and is highlighted; the form is ready for the next node.
      reset()
    } else if (result.error === 'invalid') {
      if (result.address) errors.address = t(k('add.errorAddress'))
      if (result.name) errors.name = t(k('add.errorName'))
    } else {
      duplicate.value = result.existing
    }
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
/* autobyteus-661 F-PC-01: the add band follows the Controlled nodes card's width, not the window's (autobyteus-685 C-2):
   one column below 36rem of the card; from 36rem the address takes the whole line (its example address needs it), the
   name and the access code share the next; from 56rem one line, the address the widest. Each input shows its whole
   placeholder wherever the band has more than one column (remote-nodes-page probe MN-C2). */
.anp-grid { display: grid; grid-template-columns: minmax(0, 1fr); }
@container (min-width: 36rem) {
  .anp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .anp-address { grid-column: span 2 / span 2; }
}
@container (min-width: 56rem) {
  .anp-grid { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1.4fr) auto; align-items: start; }
  .anp-address { grid-column: span 1 / span 1; }
}
</style>
