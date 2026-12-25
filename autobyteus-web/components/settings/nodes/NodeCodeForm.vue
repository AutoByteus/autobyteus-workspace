<template>
  <form class="text-sm leading-5" @submit.prevent="emit('submit')" @keydown.esc="onEscape">
    <NodeRowNote v-if="lead" tone="warn"><span class="font-medium">{{ lead }}</span> <span class="text-slate-600">{{ t('nodes.nodeCode.needsText', { name }) }}</span><template #action>&ensp;<button type="button" class="nr-link" :aria-expanded="help" :data-testid="helpTestId" @click="help = !help">{{ t('nodes.nodeCode.howTo') }}</button></template></NodeRowNote>
    <p v-else class="text-slate-600">{{ t('nodes.nodeCode.needsText', { name }) }}&ensp;<button type="button" class="nr-link" :aria-expanded="help" :data-testid="helpTestId" @click="help = !help">{{ t('nodes.nodeCode.howTo') }}</button></p>
    <div :class="lead ? 'pl-3.5' : ''">
      <dl v-if="help" class="ncf-help mt-2 text-xs leading-5 text-slate-600" :data-testid="`${helpTestId}-ways`">
        <template v-for="way in WAYS" :key="way">
          <dt class="font-medium text-slate-700">{{ t(`nodes.nodeCode.way.${way}`) }}</dt>
          <dd><span :class="way === 'app' ? '' : 'font-mono'">{{ t(`nodes.nodeCode.way.${way}Text`) }}</span><span v-if="way === 'docker'" class="block">{{ t('nodes.nodeCode.way.dockerName') }} <span class="font-mono">autobyteus-docker status</span></span></dd>
        </template>
      </dl>
      <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <input
          ref="field"
          v-model="code"
          type="text"
          spellcheck="false"
          autocomplete="off"
          class="h-8 w-72 max-w-full rounded-md border bg-white px-2.5 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          :class="error ? 'border-red-300' : 'border-slate-300'"
          :placeholder="t('nodes.nodeCode.fieldPlaceholder')"
          :aria-label="t('nodes.nodeCode.codeLabel', { name })"
          :aria-invalid="Boolean(error)"
          :disabled="busy"
          :data-testid="fieldTestId"
        >
        <button type="submit" class="h-8 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50" :disabled="busy || blocked || !code.trim()" :data-testid="submitTestId">{{ submitLabel }}</button>
        <button v-if="cancelLabel" type="button" class="nr-link nr-link--quiet" :disabled="busy" @click="emit('cancel')">{{ cancelLabel }}</button>
      </div>
      <p v-if="error" class="mt-1.5 text-red-700" role="alert" :data-testid="errorTestId">{{ error }}</p>
      <p v-else-if="step" class="mt-1.5 flex items-center gap-2 text-slate-600" role="status"><span class="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500 motion-reduce:animate-none" aria-hidden="true" />{{ step }}</p>
      <slot v-else />
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import NodeRowNote from '~/components/settings/nodes/NodeRowNote.vue'
import { useLocalization } from '~/composables/useLocalization'

/**
 * autobyteus-950: an access code pasted in a row, the same for a node that needs connecting and for Control on a paired
 * node: one short line, the field, its button, and the ways to get a code only when asked for.
 */
const props = defineProps<{
  name: string
  /** What is wrong ("Needs connecting."), when the form is a note about the row; none when it was opened by a click. */
  lead?: string
  submitLabel: string
  /** With a Cancel button, Esc closes the form too. */
  cancelLabel?: string
  busy: boolean
  /** Something stands in the way of using this code (said in the slot). */
  blocked?: boolean
  /** What is being done with the code. */
  step?: string
  error: string
  fieldTestId: string
  submitTestId: string
  helpTestId: string
  errorTestId?: string
}>()
const emit = defineEmits<{ submit: []; cancel: [] }>()
const code = defineModel<string>({ required: true })
const { t } = useLocalization()
const WAYS = ['app', 'docker', 'server'] as const
const help = ref(false)
const field = ref<HTMLInputElement | null>(null)
const onEscape = (event: KeyboardEvent): void => {
  if (!props.cancelLabel) return
  event.preventDefault()
  emit('cancel')
}
defineExpose({ focus: () => field.value?.focus() })
</script>

<style scoped>
.ncf-help { display: grid; grid-template-columns: minmax(0, 1fr); overflow-wrap: anywhere; }
.ncf-help dd + dt { margin-top: 0.375rem; }
@container (min-width: 36rem) {
  .ncf-help { grid-template-columns: max-content minmax(0, 1fr); column-gap: 1rem; row-gap: 0.125rem; }
  .ncf-help dd + dt { margin-top: 0; }
}
</style>
