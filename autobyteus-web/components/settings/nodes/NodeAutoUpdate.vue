<template>
  <!-- A remote node's "Update automatically" (autobyteus-356): the desktop keeps the node on this app's version. Shown
       when the node can update in place, or while the switch is on or an outcome is to be shown. autobyteus-950: the switch
       stands under its column's heading, which is its label; an outcome is a note under the row. -->
  <div v-if="shown && part === 'switch'" class="nr-line" :data-testid="`node-auto-update-${entryId}`">
    <button
      type="button"
      role="switch"
      class="relative inline-flex h-[18px] w-8 flex-shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
      :class="enabled ? 'bg-emerald-500' : 'bg-slate-300'"
      :aria-checked="enabled"
      :aria-label="`${t(k('update.auto.label'))}: ${name}`"
      :title="`${t(k('update.auto.label'))}. ${t(k('update.auto.explain'))}`"
      :disabled="saving"
      :data-testid="`node-auto-update-toggle-${entryId}`"
      @click="toggle"
    >
      <span aria-hidden="true" class="inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform" :class="enabled ? 'translate-x-[16px]' : 'translate-x-0.5'" />
    </button>
  </div>
  <template v-else-if="shown && part === 'note'">
    <!-- a success is told on the visit on which it is new; after that the version says it -->
    <NodeRowNote v-if="outcome?.outcome === 'AUTO_UPDATED' && isNew" tone="ok" :data-testid="`node-auto-update-updated-${entryId}`">
      <span class="sr-only" :data-testid="`node-auto-update-new-${entryId}`">{{ t('settings.notifications.new') }}: </span>{{ t(k('update.auto.updated'), { version: outcome.version }) }}
    </NodeRowNote>
    <NodeRowNote v-else-if="outcome?.outcome === 'AUTO_FAILED'" tone="warn" role="alert" :data-testid="`node-auto-update-failed-${entryId}`">
      <span v-if="isNew" class="sr-only">{{ t('settings.notifications.new') }}: </span>{{ t(k('update.auto.failed')) }}
      <span v-if="outcome.reason" class="block whitespace-pre-line text-slate-600">{{ outcome.reason }}</span>
    </NodeRowNote>
    <NodeRowNote v-if="saveFailed" tone="error" role="alert" :data-testid="`node-auto-update-error-${entryId}`">{{ t(k('update.auto.saveFailed')) }}</NodeRowNote>
  </template>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import NodeRowNote from '~/components/settings/nodes/NodeRowNote.vue'
import { useLocalization } from '~/composables/useLocalization'
import { useNodeAutoUpdateStore } from '~/stores/nodeAutoUpdateStore'
import { NODES_PAGE_KEY } from '~/utils/nodeConnectionErrorText'

const props = defineProps<{
  /** The switch in its column, or the outcome under the row. */
  part: 'switch' | 'note'
  name: string
  /** The desktop entry the desktop updates the node through. */
  entryId: string
  /** The node can update in place (C1 `inPlaceUpdate === 'available'`). */
  canUpdate: boolean
}>()
const { t } = useLocalization()
const k = (key: string): string => `${NODES_PAGE_KEY}${key}`
const autoUpdates = useNodeAutoUpdateStore()
const saving = ref(false)
const saveFailed = computed(() => Boolean(autoUpdates.saveFailed[props.entryId]))

const enabled = computed(() => autoUpdates.isEnabled(props.entryId))
const outcome = computed(() => {
  const entry = autoUpdates.outcomeOf(props.entryId)
  return entry && entry.outcome !== 'PENDING' ? entry : null
})
const shown = computed(() => autoUpdates.supported() && (props.canUpdate || enabled.value || outcome.value !== null))

/** An outcome not seen before is said to be new while this row is on screen, and is marked seen at once. */
const isNew = ref(false)
watch(outcome, (current) => {
  if (props.part !== 'note' || !current || current.read) return
  isNew.value = true
  void autoUpdates.markRead(props.entryId).catch((cause) => console.warn('Failed to mark the node update seen:', cause))
}, { immediate: true })

const toggle = async (): Promise<void> => {
  if (saving.value) return
  saving.value = true
  try {
    await autoUpdates.setEnabled(props.entryId, !enabled.value)
  } finally {
    saving.value = false
  }
}
onMounted(() => { void autoUpdates.initialize() })
</script>
