<template>
  <!-- application-full-mode-exit-732 (DEC-012): "Settings" with the app's fields; the vault sentence goes (a secret shows
       Set / Not set by itself); Save and Cancel appear only with unsaved changes. -->
  <article
    v-if="configuration.hasFields"
    data-testid="application-configuration-section"
    :class="articleClasses"
  >
    <h2 class="text-base font-semibold text-slate-900">
      {{ $t('applications.components.applications.ApplicationConfigurationSection.heading') }}
    </h2>

    <div class="mt-5 grid gap-x-6 gap-y-5 md:grid-cols-2">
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

    <div
      v-if="configuration.dirty || configuration.saving || configuration.saveMessage || configuration.saveError"
      data-testid="application-configuration-actions"
      :class="actionRowClasses"
    >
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
      <p
        v-if="runningNote && (configuration.dirty || configuration.saving)"
        data-testid="application-running-changes-note"
        class="basis-full text-sm text-slate-500"
      >
        {{ runningNote }}
      </p>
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
  /** While the application runs: when saved changes take effect (shown with Save). */
  runningNote?: string
}>(), {
  presentation: 'page',
  runningNote: '',
})

const { t: $t } = useLocalization()

const isPanel = computed(() => props.presentation === 'panel')
const articleClasses = computed(() => isPanel.value
  ? 'border-t border-slate-200 pt-6'
  : 'rounded-xl border border-slate-200 bg-white p-6 shadow-sm')
/**
 * While something is unsaved or saving, the row stays at the bottom of the view inside this section (autobyteus-55 REQ-023, AC-031).
 * The Configure panel's scroller has its own bottom padding (`py-5`), so there the row sticks past it, to the edge of the view.
 */
const actionRowClasses = computed(() => (
  props.configuration.dirty || props.configuration.saving
    ? `sticky ${isPanel.value ? '-bottom-5' : 'bottom-0'} z-10 -mx-1 mt-5 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white px-1 py-3`
    : 'mt-5 flex flex-wrap items-center gap-3'
))
const primaryActionClasses = ''

/** A refused draft first, then what is wrong with the saved state of the field. */
const issueFor = (key: string): string | null => {
  const draftIssue = props.configuration.fieldIssues[key]
  if (draftIssue) return draftIssue
  if (props.configuration.dirty) return null
  const view = props.configuration.view
  return view?.readiness.issues.find((issue) => issue.fieldKey === key)?.message ?? null
}
</script>
