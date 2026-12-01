<template>
  <article
    v-if="configuration.hasFields"
    data-testid="application-configuration-section"
    :class="articleClasses"
  >
    <div class="min-w-0">
      <h3 class="text-lg font-semibold text-slate-900">
        {{ $t('applications.components.applications.ApplicationConfigurationSection.heading') }}
      </h3>
      <p class="mt-2 text-sm leading-6 text-slate-600">
        {{ $t('applications.components.applications.ApplicationConfigurationSection.description') }}
      </p>
    </div>

    <div class="mt-5 grid gap-5">
      <ApplicationConfigurationFieldInput
        v-for="entry in configuration.view?.fields ?? []"
        :key="entry.field.key"
        :field="entry.field"
        :state="entry.state"
        :draft="configuration.drafts[entry.field.key]!"
        :issue="issueFor(entry.field.key)"
        :disabled="configuration.saving"
        @update:draft="configuration.updateDraft(entry.field.key, $event)"
      />
    </div>

    <div data-testid="application-configuration-actions" :class="actionRowClasses">
      <button
        type="button"
        data-testid="application-configuration-save"
        class="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
        :class="primaryActionClasses"
        :disabled="!configuration.canSave"
        @click="configuration.save()"
      >
        {{ configuration.saving
          ? $t('applications.components.applications.ApplicationConfigurationSection.saving')
          : $t('applications.components.applications.ApplicationConfigurationSection.save') }}
      </button>
      <button
        type="button"
        data-testid="application-configuration-reset"
        class="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
        :class="primaryActionClasses"
        :disabled="configuration.saving || !configuration.dirty"
        @click="configuration.reset()"
      >
        {{ $t('applications.components.applications.ApplicationConfigurationSection.cancelChanges') }}
      </button>
      <p v-if="configuration.saveMessage" class="text-sm text-emerald-700">{{ configuration.saveMessage }}</p>
      <p
        v-else-if="configuration.saveError"
        data-testid="application-configuration-save-error"
        class="text-sm text-red-700"
      >
        {{ configuration.saveError }}
      </p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ApplicationConfigurationFieldInput from '~/components/applications/setup/ApplicationConfigurationFieldInput.vue'
import type { useApplicationConfiguration } from '~/composables/useApplicationConfiguration'
import { useLocalization } from '~/composables/useLocalization'

const props = withDefaults(defineProps<{
  configuration: ReturnType<typeof useApplicationConfiguration>
  presentation?: 'page' | 'panel'
}>(), {
  presentation: 'page',
})

const { t: $t } = useLocalization()

const isPanel = computed(() => props.presentation === 'panel')
const articleClasses = computed(() => isPanel.value
  ? 'rounded-2xl border border-slate-200 bg-slate-50/60 p-4'
  : 'rounded-2xl border border-slate-200 bg-slate-50/60 p-5')
const actionRowClasses = computed(() => isPanel.value ? 'mt-5 flex flex-col gap-3' : 'mt-5 flex flex-wrap items-center gap-3')
const primaryActionClasses = computed(() => isPanel.value ? 'w-full justify-center' : '')

/** A refused draft first, then what is wrong with the saved state of the field. */
const issueFor = (key: string): string | null => {
  const draftIssue = props.configuration.fieldIssues[key]
  if (draftIssue) return draftIssue
  if (props.configuration.dirty) return null
  const view = props.configuration.view
  return view?.readiness.issues.find((issue) => issue.fieldKey === key)?.message ?? null
}
</script>
