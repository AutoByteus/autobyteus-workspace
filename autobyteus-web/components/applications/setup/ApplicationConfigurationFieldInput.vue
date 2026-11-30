<template>
  <div
    :data-testid="`application-configuration-field-${field.key}`"
    class="space-y-2"
  >
    <div class="flex flex-wrap items-center gap-2">
      <label :for="inputId" class="text-sm font-semibold text-slate-900">{{ field.label }}</label>
      <span
        v-if="field.required"
        class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
      >
        {{ $t('applications.components.applications.ApplicationConfigurationSection.requiredField') }}
      </span>
      <span
        v-if="draft.kind === 'secret' && state.kind === 'SECRET'"
        :data-testid="`application-configuration-secret-state-${field.key}`"
        class="rounded-full px-2 py-0.5 text-xs font-semibold"
        :class="secretBadgeClasses"
      >
        {{ secretStateLabel }}
      </span>
    </div>
    <p v-if="field.description" class="text-sm text-slate-600">{{ field.description }}</p>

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

    <select
      v-else-if="draft.kind === 'choice' && field.kind === 'choice'"
      :id="inputId"
      class="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
      :value="draft.value"
      :disabled="disabled"
      @change="update({ kind: 'choice', value: ($event.target as HTMLSelectElement).value })"
    >
      <option value="">{{ $t('applications.components.applications.ApplicationConfigurationSection.noChoice') }}</option>
      <option v-for="option in field.options" :key="option.value" :value="option.value">{{ option.label }}</option>
    </select>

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

    <div v-else-if="draft.kind === 'secret'" class="space-y-2">
      <div v-if="draft.mode === 'replace'" class="flex flex-wrap items-center gap-2">
        <input
          :id="inputId"
          type="password"
          autocomplete="new-password"
          class="block min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100"
          :value="draft.value"
          :disabled="disabled"
          :placeholder="$t('applications.components.applications.ApplicationConfigurationSection.secretPlaceholder')"
          @input="update({ kind: 'secret', mode: 'replace', value: ($event.target as HTMLInputElement).value })"
        >
        <button
          type="button"
          :data-testid="`application-configuration-secret-cancel-${field.key}`"
          class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="disabled"
          @click="update({ kind: 'secret', mode: 'keep', value: '' })"
        >
          {{ $t('applications.components.applications.ApplicationConfigurationSection.cancelSecret') }}
        </button>
      </div>
      <div v-else-if="draft.mode === 'remove'" class="flex flex-wrap items-center gap-2 text-sm text-amber-800">
        <span>{{ $t('applications.components.applications.ApplicationConfigurationSection.secretWillBeRemoved') }}</span>
        <button
          type="button"
          :data-testid="`application-configuration-secret-undo-${field.key}`"
          class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="disabled"
          @click="update({ kind: 'secret', mode: 'keep', value: '' })"
        >
          {{ $t('applications.components.applications.ApplicationConfigurationSection.undoRemoveSecret') }}
        </button>
      </div>
      <div v-else class="flex flex-wrap items-center gap-2">
        <button
          :id="inputId"
          type="button"
          :data-testid="`application-configuration-secret-replace-${field.key}`"
          class="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="disabled || state.kind === 'SECRET' && state.secretState === 'UNAVAILABLE'"
          @click="update({ kind: 'secret', mode: 'replace', value: '' })"
        >
          {{ state.kind === 'SECRET' && state.secretState === 'SET'
            ? $t('applications.components.applications.ApplicationConfigurationSection.replaceSecret')
            : $t('applications.components.applications.ApplicationConfigurationSection.setSecret') }}
        </button>
        <button
          v-if="state.kind === 'SECRET' && state.secretState === 'SET'"
          type="button"
          :data-testid="`application-configuration-secret-remove-${field.key}`"
          class="rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="disabled"
          @click="update({ kind: 'secret', mode: 'remove', value: '' })"
        >
          {{ $t('applications.components.applications.ApplicationConfigurationSection.removeSecret') }}
        </button>
      </div>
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

const secretStateLabel = computed(() => {
  const secretState = props.state.kind === 'SECRET' ? props.state.secretState : 'NOT_SET'
  if (secretState === 'SET') return $t('applications.components.applications.ApplicationConfigurationSection.secretSet')
  if (secretState === 'UNAVAILABLE') return $t('applications.components.applications.ApplicationConfigurationSection.secretUnavailable')
  return $t('applications.components.applications.ApplicationConfigurationSection.secretNotSet')
})

const secretBadgeClasses = computed(() => {
  const secretState = props.state.kind === 'SECRET' ? props.state.secretState : 'NOT_SET'
  if (secretState === 'SET') return 'bg-emerald-100 text-emerald-800'
  if (secretState === 'UNAVAILABLE') return 'bg-red-100 text-red-800'
  return 'bg-slate-200 text-slate-700'
})
</script>
