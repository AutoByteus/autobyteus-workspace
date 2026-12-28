<template>
  <section class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" data-test="team-tools-section">
    <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 class="text-lg font-semibold text-slate-900">{{ $t('agentTeams.components.agentTeams.form.AgentTeamToolsSection.heading') }}</h2>
        <p class="mt-1 text-sm text-slate-500">{{ $t('agentTeams.components.agentTeams.form.AgentTeamToolsSection.help') }}</p>
      </div>
      <PersonalSettingMark :base="personalBase" :active="personal" :busy="resetting" @reset="emit('reset')" />
    </div>
    <div class="mt-4">
      <DefinitionToolsField :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)" />
    </div>
  </section>
</template>

<script setup lang="ts">
import DefinitionToolsField from '~/components/definitions/DefinitionToolsField.vue'
import PersonalSettingMark from '~/components/definitions/PersonalSettingMark.vue'
import type { PersonalSettingsBase } from '~/types/personalSettings'

/** The Team form's tools: every member gets them, on top of its own. */
defineProps<{
  modelValue: string[]
  personalBase?: PersonalSettingsBase | null
  /** Whether the Team's tools are currently the user's own setting (a package Team). */
  personal: boolean
  resetting?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [names: string[]]; reset: [] }>()
</script>
