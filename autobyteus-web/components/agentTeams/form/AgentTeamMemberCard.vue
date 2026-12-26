<template>
  <div
    class="rounded-md border p-3"
    :class="[
      selected ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200 bg-white',
      'shadow-sm',
    ]"
    @click="emit('select')"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold text-slate-900">{{ memberName }}</p>
        <p class="truncate text-xs text-slate-500">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.sourceLabel', { name: sourceName }) }}</p>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <span class="rounded-full bg-blue-50 px-2 py-0.5 text-[0.625rem] font-semibold text-blue-700">
          {{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.agentBadge') }}
        </span>

        <div
          class="inline-flex items-center gap-2 text-xs text-slate-600"
          @click.stop
        >
          <span>{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.coordinatorLabel') }}</span>
          <button
            type="button"
            role="switch"
            :aria-checked="coordinator"
            class="relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
            :class="coordinator ? 'bg-blue-600' : 'bg-slate-300'"
            @click.stop="emit('toggle-coordinator')"
          >
            <span class="sr-only">{{ $t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.toggle_coordinator') }}</span>
            <span
              aria-hidden="true"
              class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
              :class="coordinator ? 'translate-x-4' : 'translate-x-0.5'"
            />
          </button>
        </div>

        <button
          type="button"
          class="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          :aria-label="$t('agentTeams.components.agentTeams.AgentTeamDefinitionForm.remove_member')"
          @click.stop="emit('remove')"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/** One member on the Team canvas: it shows the member and says what was pressed; the form keeps the state. */
defineProps<{
  memberName: string
  sourceName: string
  selected: boolean
  coordinator: boolean
}>()
const emit = defineEmits<{ select: []; 'toggle-coordinator': []; remove: [] }>()
</script>
