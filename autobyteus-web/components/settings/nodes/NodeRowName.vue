<template>
  <!-- who: status dot, name (click to rename), "computer" with its state; the address under them -->
  <div class="nr-name min-w-0">
    <div class="nr-name-head flex min-w-0 items-start gap-2.5">
      <span class="nr-line w-3 flex-shrink-0 justify-center" role="img" :aria-label="dotLabel" :title="dotLabel" :data-testid="`node-dot-${row.key}`">
        <span v-if="view.checking" class="inline-block h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" />
        <span v-else class="inline-block h-2 w-2 rounded-full" :class="dotClass" />
      </span>
      <div class="min-w-0 flex-1">
        <template v-if="renaming">
          <input
            ref="renameInput"
            v-model="renameDraft"
            type="text"
            class="h-7 w-full max-w-xs rounded-md border border-blue-400 bg-white px-2 text-sm font-semibold text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
            :aria-label="t(k('rename.label'), { name: row.name })"
            :aria-invalid="Boolean(renameError)"
            :data-testid="`node-rename-input-${row.key}`"
            @keydown.enter.prevent="saveRename"
            @keydown.esc.prevent="cancelRename"
            @blur="saveRename"
          >
          <p v-if="renameError" class="mt-1 text-sm text-red-600" role="alert" :data-testid="`node-rename-error-${row.key}`">{{ renameError }}</p>
        </template>
        <div v-else class="flex min-w-0 flex-wrap items-center gap-x-2">
          <p v-if="row.isEmbedded" class="nr-line min-w-0 text-base font-semibold text-slate-900" :data-testid="`node-name-${row.key}`"><span class="truncate">{{ row.name }}</span></p>
          <button
            v-else
            type="button"
            class="nr-line group -mx-1.5 max-w-[calc(100%+0.75rem)] gap-1.5 rounded-md px-1.5 text-left text-base font-semibold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            :title="t(k('row.rename'))"
            :aria-label="`${t(k('row.rename'))}: ${row.name}`"
            :data-testid="`node-name-${row.key}`"
            @click="startRename"
          >
            <span class="truncate">{{ row.name }}</span>
            <svg class="-mr-5 h-3.5 w-3.5 flex-shrink-0 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m13.5 4.5 2 2M4 16l.7-3.1L13.8 3.8a1.4 1.4 0 0 1 2 0l.4.4a1.4 1.4 0 0 1 0 2l-9.1 9.1L4 16Z" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
          <!-- a computer (autobyteus-808 DEC-031), in plain words, with its state while it does not run; Open starts it -->
          <span v-if="computerLabelled" class="nr-line whitespace-nowrap text-sm text-slate-500"><span :data-testid="`node-computer-label-${row.key}`">{{ t(k('row.computerLabel')) }}</span><span v-if="computerState" class="mx-1.5 text-slate-300" aria-hidden="true">·</span><span v-if="computerState" :data-testid="`node-computer-state-${row.key}`">{{ t(`computers.state.${computerState}`) }}</span></span>
        </div>
      </div>
    </div>
    <p v-if="!renaming" class="nr-under break-all pl-[1.375rem] font-mono text-xs leading-5 text-slate-500" :data-testid="`node-url-${row.key}`">{{ shownUrl }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeRowState } from '~/composables/useNodeRowState'
import { useNodeListStore } from '~/stores/nodeListStore'
import type { NodeRow } from '~/stores/nodeRowStatus'
import { failureText, NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'

const props = defineProps<{ row: NodeRow }>()
const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const list = useNodeListStore()
const { view, computerLabelled, computerState, provider } = useNodeRowState(() => props.row)

const shownUrl = computed(() => (props.row.windowAddress ?? props.row.peer?.address ?? '').replace(/^https?:\/\//, ''))
/** A pair over a network provider that is not on cannot be reached over it (autobyteus-737 AC-017). */
const providerOff = computed(() => provider.value?.on === false)
const dotClass = computed(() => computerState.value ? 'bg-slate-300' : view.value.different ? 'bg-red-500'
  : providerOff.value ? 'border-[1.5px] border-slate-400 bg-white'
  : view.value.reachable === true ? 'bg-emerald-500'
    : view.value.reachable === false ? 'border-[1.5px] border-slate-400 bg-white' : 'bg-slate-300')
const dotLabel = computed(() => computerState.value ? t(`computers.state.${computerState.value}`) : view.value.checking ? t(k('row.checking'))
  : view.value.reachable === true && !view.value.different && !providerOff.value ? t(k('row.reachable')) : t(k('row.notReachable')))

// ---- rename: click the name, type, Enter or click away (Esc cancels)
const renaming = ref(false)
const renameDraft = ref('')
const renameError = ref('')
const renameInput = ref<HTMLInputElement | null>(null)
let renameSaving = false
const startRename = async (): Promise<void> => {
  renameDraft.value = props.row.name
  renameError.value = ''
  renaming.value = true
  await nextTick()
  renameInput.value?.focus()
  renameInput.value?.select()
}
const cancelRename = (): void => { renameSaving = true; renaming.value = false; renameError.value = ''; renameSaving = false }
const saveRename = async (): Promise<void> => {
  if (renameSaving || !renaming.value) return
  if (renameDraft.value.trim() === props.row.name) { renaming.value = false; renameError.value = ''; return }
  renameSaving = true
  const result = await list.renameNode(props.row.key, renameDraft.value)
  renameSaving = false
  if (result.ok) { renaming.value = false; renameError.value = ''; return }
  renameError.value = result.error === 'taken' ? t(k('rename.errorTaken'), { name: renameDraft.value.trim() })
    : result.failure && result.failure.code !== 'PEER_NAME_INVALID' ? failureText(t, result.failure, { node: props.row.name }) : t(k('rename.errorName'))
}
</script>

<style scoped>
/* While the cells stack (card under 44rem) this block takes the row's two columns: the name, on two lines if it is long,
   stands beside the actions, and the address runs under them. */
.nr-name { display: grid; grid-template-columns: subgrid; }
.nr-name-head { grid-column: 1; }
.nr-under { grid-column: 1 / -1; }
.truncate { white-space: normal; overflow-wrap: anywhere; }
@container (min-width: 44rem) {
  .nr-name { display: block; }
  .truncate { white-space: nowrap; }
}
</style>
