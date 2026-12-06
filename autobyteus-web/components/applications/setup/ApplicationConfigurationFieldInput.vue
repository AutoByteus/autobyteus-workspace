<template>
  <div
    :data-testid="`application-configuration-field-${field.key}`"
    class="space-y-1.5"
  >
    <!-- application-full-mode-exit-732: the label matches the Agents fields; "Required" is a quiet word, not a badge. -->
    <div class="flex flex-wrap items-center gap-2">
      <label :for="inputId" class="text-sm font-medium text-slate-700">{{ field.label }}</label>
      <span
        v-if="field.required"
        class="text-xs text-slate-400"
      >
        {{ $t('applications.components.applications.ApplicationConfigurationSection.requiredField') }}
      </span>
      <!-- Founder (round 3): a secret saves like any field. An optional saved secret can be removed (on Save). -->
      <button
        v-if="draft.kind === 'secret' && secretState === 'SET' && !field.required && draft.mode !== 'remove'"
        type="button"
        :data-testid="`application-configuration-secret-remove-${field.key}`"
        class="ml-auto text-xs font-medium text-slate-500 hover:text-red-700 focus:outline-none focus-visible:underline disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="disabled"
        @click="update({ kind: 'secret', mode: 'remove', value: '' })"
      >
        {{ $t('applications.components.applications.ApplicationConfigurationSection.removeSecret') }}
      </button>
    </div>
    <p v-if="field.description" class="text-xs text-slate-500">{{ field.description }}</p>

    <input
      v-if="draft.kind === 'text'"
      :id="inputId"
      type="text"
      class="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
      :value="draft.value"
      :disabled="disabled"
      @input="update({ kind: 'text', value: ($event.target as HTMLInputElement).value })"
    >

    <input
      v-else-if="draft.kind === 'number'"
      :id="inputId"
      type="number"
      inputmode="decimal"
      class="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
      :value="draft.value"
      :disabled="disabled"
      @input="update({ kind: 'number', value: ($event.target as HTMLInputElement).value })"
    >

    <label v-else-if="draft.kind === 'boolean'" class="inline-flex items-center gap-2 text-sm text-slate-700">
      <input
        :id="inputId"
        type="checkbox"
        class="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        :checked="draft.value === true"
        :disabled="disabled"
        @change="update({ kind: 'boolean', value: ($event.target as HTMLInputElement).checked })"
      >
      <span>{{ $t('applications.components.applications.ApplicationConfigurationSection.enabled') }}</span>
    </label>

    <div v-else-if="draft.kind === 'choice' && field.kind === 'choice'" class="relative">
      <select
        :id="inputId"
        class="block w-full appearance-none rounded-md border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
        :value="draft.value"
        :disabled="disabled"
        @change="update({ kind: 'choice', value: ($event.target as HTMLSelectElement).value })"
      >
        <option value="">{{ $t('applications.components.applications.ApplicationConfigurationSection.noChoice') }}</option>
        <option v-for="option in field.options" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <Icon icon="heroicons:chevron-down-20-solid" class="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
    </div>

    <fieldset v-else-if="draft.kind === 'multiChoice' && field.kind === 'multiChoice'" :id="inputId" class="space-y-1">
      <label v-for="option in field.options" :key="option.value" class="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          class="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          :checked="draft.value.includes(option.value)"
          :disabled="disabled"
          @change="toggleOption(option.value, ($event.target as HTMLInputElement).checked)"
        >
        <span>{{ option.label }}</span>
      </label>
    </fieldset>

    <!-- Founder (round 3): no Replace / Set secret step. The secret is a password field: "Saved" or "Not set" as its
         placeholder, type a new one and the section's Save saves it with the other settings. -->
    <div v-else-if="draft.kind === 'secret'" class="space-y-1.5">
      <p v-if="draft.mode === 'remove'" class="flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        <span>{{ $t('applications.components.applications.ApplicationConfigurationSection.secretWillBeRemoved') }}</span>
        <button
          type="button"
          :data-testid="`application-configuration-secret-undo-${field.key}`"
          class="font-medium text-blue-600 hover:text-blue-700 focus:outline-none focus-visible:underline"
          :disabled="disabled"
          @click="update({ kind: 'secret', mode: 'keep', value: '' })"
        >
          {{ $t('applications.components.applications.ApplicationConfigurationSection.undoRemoveSecret') }}
        </button>
      </p>
      <input
        v-else
        :id="inputId"
        type="password"
        autocomplete="new-password"
        :data-testid="`application-configuration-secret-input-${field.key}`"
        class="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
        :value="draft.mode === 'replace' ? draft.value : ''"
        :disabled="disabled || secretState === 'UNAVAILABLE'"
        :placeholder="secretPlaceholder"
        @input="onSecretInput(($event.target as HTMLInputElement).value)"
      >
      <p v-if="secretState === 'UNAVAILABLE'" class="text-xs text-amber-700">
        {{ $t('applications.components.applications.ApplicationConfigurationSection.secretUnavailable') }}
      </p>
    </div>

    <p
      v-if="issue"
      :data-testid="`application-configuration-issue-${field.key}`"
      class="text-sm text-red-700"
    >
      {{ issue }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed } from 'vue'
import type {
  ApplicationConfigurationFieldDeclaration,
  ApplicationConfigurationFieldState,
} from '@autobyteus/application-sdk-contracts'
import type { ApplicationConfigurationDraft } from '~/composables/useApplicationConfiguration'
import { useLocalization } from '~/composables/useLocalization'

const props = defineProps<{
  field: ApplicationConfigurationFieldDeclaration
  state: ApplicationConfigurationFieldState
  draft: ApplicationConfigurationDraft
  /** What is wrong with this field now (a refused draft, an invalid saved value, a missing required value). */
  issue: string | null
  disabled: boolean
}>()
const emit = defineEmits<{
  (e: 'update:draft', value: ApplicationConfigurationDraft): void
}>()

const { t: $t } = useLocalization()

const inputId = computed(() => `application-configuration-${props.field.key}`)
const update = (draft: ApplicationConfigurationDraft): void => emit('update:draft', draft)

const toggleOption = (value: string, checked: boolean): void => {
  if (props.draft.kind !== 'multiChoice') return
  const next = checked ? [...props.draft.value, value] : props.draft.value.filter((entry) => entry !== value)
  update({ kind: 'multiChoice', value: next })
}

const secretState = computed(() => (props.state.kind === 'SECRET' ? props.state.secretState : 'NOT_SET'))
const secretPlaceholder = computed(() => {
  if (secretState.value === 'SET') return $t('applications.components.applications.ApplicationConfigurationSection.secretSet')
  if (secretState.value === 'UNAVAILABLE') return ''
  return $t('applications.components.applications.ApplicationConfigurationSection.secretNotSet')
})
/** Typing a secret changes it on Save; an emptied field keeps the saved one. */
const onSecretInput = (value: string): void => {
  update(value ? { kind: 'secret', mode: 'replace', value } : { kind: 'secret', mode: 'keep', value: '' })
}
</script>
