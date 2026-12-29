<template>
  <!-- One row of the phone's Computers (autobyteus-996): a computer with its state, or the node desktop. A running one
       opens its viewer on a tap; a stopped computer that stays has Start, with the download while it starts and the
       node's refusal under it, as on the desktop's tab. -->
  <component
    :is="openable ? 'button' : 'div'"
    :type="openable ? 'button' : undefined"
    class="flex w-full items-center gap-3 px-4 py-3.5 text-left"
    :class="openable ? 'active:bg-slate-100 focus:outline-none focus-visible:bg-slate-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500' : ''"
    data-testid="mobile-computer-row"
    :data-computer="computer?.computerId ?? 'node-desktop'"
    @click="openable && $emit('open')"
  >
    <span class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl" :class="openable ? 'bg-blue-50 text-slate-700' : 'bg-slate-100 text-slate-500'">
      <Icon icon="heroicons:computer-desktop-20-solid" class="h-6 w-6" aria-hidden="true" />
    </span>
    <span class="min-w-0 flex-1">
      <span class="block break-words text-base font-semibold leading-5 text-slate-900">{{ title }}</span>
      <span v-if="state" class="mt-1 flex items-center gap-1.5 text-sm text-slate-500" data-testid="mobile-computer-row-state">
        <span class="h-2 w-2 flex-shrink-0 rounded-full" :class="DOT_CLASS[state]" aria-hidden="true" />
        <span>{{ t(`computers.state.${state}`) }}<template v-if="temporary"> · {{ t('computers.temporary') }}</template></span>
      </span>
      <span v-if="download" class="mt-1 block text-xs text-slate-500" data-testid="mobile-computer-row-download">
        {{ t(`computers.download.${download.what}`, { version: download.version ?? '', done: download.doneGb.toFixed(1), total: download.totalGb.toFixed(1), minutes: download.minutesLeft }) }}
      </span>
      <span v-else-if="note" class="mt-1 block text-sm text-slate-600" role="status" data-testid="mobile-computer-row-note">{{ note }}</span>
    </span>
    <Icon v-if="openable" icon="heroicons:chevron-right-20-solid" class="h-5 w-5 flex-shrink-0 text-slate-400" aria-hidden="true" />
    <button
      v-else-if="startable"
      type="button"
      class="h-11 flex-shrink-0 rounded-lg bg-blue-50 px-4 text-sm font-semibold text-blue-700 active:bg-blue-100 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      :disabled="store.phase !== 'idle'"
      data-testid="mobile-computer-row-start"
      @click="store.startComputer(computer!.computerId)"
    >
      {{ t('computers.start') }}
    </button>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Icon } from '@iconify/vue';
import { useLocalization } from '~/composables/useLocalization';
import { isKept, shownStateOf, useManagedComputersStore, type ShownState } from '~/stores/managedComputersStore';
import type { NodeComputer } from '~/utils/computersClient';

const props = defineProps<{
  title: string;
  /** The computer of the row; without one the row is the node desktop's. */
  computer?: NodeComputer;
  temporary?: boolean;
}>();
defineEmits<{ (event: 'open'): void }>();

const DOT_CLASS: Record<ShownState, string> = {
  running: 'bg-emerald-500',
  starting: 'bg-amber-400',
  stopping: 'bg-amber-400',
  stopped: 'bg-slate-400',
};

const { t } = useLocalization();
const store = useManagedComputersStore();
const state = computed(() => (props.computer ? shownStateOf(props.computer) : null));
const openable = computed(() => state.value === null || state.value === 'running');
/** Only a computer that stays is started by the user; a temporary one is its agent's. */
const startable = computed(() => Boolean(props.computer && isKept(props.computer)) && state.value === 'stopped');
const download = computed(() => (props.computer && state.value === 'starting' ? store.downloadOf(props.computer) : null));
const note = computed(() => {
  const said = store.note;
  if (!said || said.id !== props.computer?.computerId || state.value !== 'stopped') return null;
  return said.kind === 'runningFull' ? t('computers.note.runningFull', { max: store.limits.running }) : t('computers.refused', { message: said.message });
});
</script>
