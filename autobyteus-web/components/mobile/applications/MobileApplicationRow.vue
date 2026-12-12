<template>
  <!-- autobyteus-781 (UIS-002, VIS-002): one installed application: its icon, name, the desktop's running mark
       (ApplicationRunningChip) or "Not set up", and its description on at most two lines. A tap opens it. -->
  <button
    type="button"
    class="flex w-full items-start gap-3 px-4 py-3.5 text-left active:bg-slate-50 focus:outline-none focus-visible:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
    :aria-label="ariaLabel"
    :data-testid="`mobile-application-row-${application.id}`"
    @click="$emit('open', application.id)"
  >
    <ApplicationIconTile :application="application" size="row" class="mt-0.5" />
    <span class="min-w-0 flex-1">
      <span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
        <span class="min-w-0 truncate text-base font-semibold leading-6 text-slate-900">{{ application.name }}</span>
        <ApplicationRunningChip v-if="runningState" :application-id="application.id" />
        <!-- DEC-016: installed but its saved setup can't run yet. -->
        <span v-else-if="notSetUp" class="shrink-0 text-xs font-medium text-slate-500" :data-testid="`mobile-application-not-set-up-${application.id}`">Not set up</span>
      </span>
      <span v-if="application.description" class="mt-0.5 line-clamp-2 block text-sm leading-5 text-slate-500">{{ application.description }}</span>
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ApplicationIconTile from '~/components/applications/ApplicationIconTile.vue';
import ApplicationRunningChip from '~/components/applications/ApplicationRunningChip.vue';
import { useLocalization } from '~/composables/useLocalization';
import type { ApplicationCatalogEntry } from '~/stores/applicationStore';
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore';

const props = defineProps<{
  application: ApplicationCatalogEntry;
  /** The saved setup can't run yet (read when the list opened); the running mark takes its place. */
  notSetUp: boolean;
}>();
defineEmits<{ (event: 'open', applicationId: string): void }>();

const { t } = useLocalization();
const running = useRunningApplicationsStore();
const runningState = computed(() => running.stateOf(props.application.id));
/** "{app}, Running" / "{app}, Starting…", in the chip's words. */
const ariaLabel = computed(() => {
  const state = runningState.value;
  if (!state) return props.notSetUp ? `${props.application.name}, Not set up` : props.application.name;
  const label = t({ RUNNING: 'applications.fullMode.running', STARTING: 'applications.fullMode.startingShort', STOPPING: 'applications.fullMode.stopping' }[state]);
  return `${props.application.name}, ${label}`;
});
</script>
