<template>
  <!-- autobyteus-808 (flow 5.1): one computer of the node. A kept one: kind and folders, what its next start brings, its
       download; Open, Start/Stop and ⋯. An agent's temporary one: tagged Temporary, its conversation; Open and Close. An
       application's: its application, no actions (DEC-037). -->
  <li
    class="computer-row flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:flex-nowrap"
    :class="{ 'is-recent': computer.computerId === store.recentId }"
    :data-testid="`computer-row-${computer.computerId}`"
  >
    <span class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg" :class="kept ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'" aria-hidden="true">
      <svg class="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
        <rect x="2.75" y="3.75" width="14.5" height="9.5" rx="1.5" />
        <path d="M7 16.25h6M10 13.25v3" stroke-linecap="round" />
        <path v-if="computer.kind === 'autobyteus'" d="M8 10.5 10 6l2 4.5M8.7 9h2.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </span>
    <div class="min-w-0 flex-1 basis-48">
      <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span class="text-sm font-semibold text-slate-900 sm:truncate">{{ title }}</span>
        <span v-if="!kept" class="rounded border border-slate-200 px-1.5 py-px text-[0.6875rem] font-medium text-slate-500" :data-testid="`computer-temporary-${computer.computerId}`">{{ t('computers.temporary') }}</span>
        <span class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium" :class="STATE_STYLE[state][0]" :data-testid="`computer-state-${computer.computerId}`">
          <span class="h-1.5 w-1.5 rounded-full" :class="STATE_STYLE[state][1]" aria-hidden="true" />
          {{ t(`computers.state.${state}`) }}
        </span>
      </div>
      <template v-if="computer.owner.kind === 'user'">
        <p class="mt-0.5 text-xs text-slate-500 [overflow-wrap:anywhere]">{{ kindLabel }} · {{ computer.folders.length ? computer.folders.join(', ') : t('computers.noFolders') }}</p>
        <p v-if="missing.length && state === 'stopped'" class="mt-1 text-xs text-amber-800" :data-testid="`computer-missing-${computer.computerId}`">
          {{ t('computers.startsWithout', { names: missing.join(', ') }) }}
        </p>
        <p v-if="pending" class="mt-1 flex items-center gap-1 text-xs text-blue-800" :data-testid="`computer-pending-${computer.computerId}`">
          <svg class="h-3.5 w-3.5 flex-shrink-0 text-blue-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M10 6.5V10l2.5 1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
          {{ t('computers.pending') }}
        </p>
        <p v-if="computer.newRelease && state === 'stopped'" class="mt-1 text-xs text-slate-600" :data-testid="`computer-release-${computer.computerId}`">
          {{ t('computers.newRelease', { version: computer.newRelease }) }}
        </p>
        <div v-if="download" class="mt-2 max-w-sm" role="status" data-testid="computer-download">
          <p class="text-xs text-slate-600">{{ t(`computers.download.${download.what}`, { version: download.version ?? '', done: download.doneGb.toFixed(1), total: download.totalGb.toFixed(1), minutes: download.minutesLeft }) }}</p>
          <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
            <div class="h-full rounded-full bg-blue-600 transition-[width] duration-500" :style="{ width: `${percent}%` }" />
          </div>
          <p v-if="download.what !== 'release'" class="mt-1 text-xs text-slate-500">{{ t('computers.downloadOnce') }}</p>
        </div>
      </template>
      <p v-else class="mt-0.5 truncate text-xs text-slate-500" :title="subtitle">{{ subtitle }}</p>
      <p v-if="noteText" class="mt-1 text-xs text-slate-600" :data-testid="`computer-note-${computer.computerId}`">{{ noteText }}</p>
    </div>
    <div v-if="!application" class="flex flex-shrink-0 items-center gap-2 max-sm:w-full max-sm:pl-12">
      <button type="button" :class="BUTTON" :disabled="kept && (state === 'stopping' || store.phase !== 'idle')" :data-testid="`computer-open-${computer.computerId}`" @click="store.open(computer.computerId)">{{ t('computers.open') }}</button>
      <template v-if="!kept">
        <button type="button" :class="BUTTON" :data-testid="`computer-close-${computer.computerId}`" @click="store.closeFor = computer.computerId">{{ t('computers.close') }}</button>
        <span class="w-8 flex-shrink-0 max-sm:hidden" aria-hidden="true" />
      </template>
      <template v-else>
        <button v-if="state === 'running'" type="button" :class="BUTTON" :data-testid="`computer-stop-${computer.computerId}`" @click="store.stopComputer(computer.computerId)">{{ t('computers.stop') }}</button>
        <button v-else type="button" :class="BUTTON" :disabled="state !== 'stopped' || store.phase !== 'idle'" :data-testid="`computer-start-${computer.computerId}`" @click="store.startComputer(computer.computerId)">{{ t('computers.start') }}</button>
        <div class="max-sm:ml-auto">
          <RowMenu :label="t('computers.more', { name: title })" :testid="`computer-${computer.computerId}`" :items="menuItems" />
        </div>
      </template>
    </div>
  </li>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { useApplicationStore } from '~/stores/applicationStore';
import { useNodeListStore } from '~/stores/nodeListStore';
import { shownStateOf, useManagedComputersStore } from '~/stores/managedComputersStore';
import { useSharedFoldersStore } from '~/stores/sharedFoldersStore';
import type { NodeComputer } from '~/utils/computersClient';
import { computerTitleOf } from '~/utils/computerTitle';
import RowMenu from '~/components/settings/sharedFolders/RowMenu.vue';

const props = defineProps<{ computer: NodeComputer }>();
const { t } = useLocalization();
const store = useManagedComputersStore();
const applicationStore = useApplicationStore();
const folders = useSharedFoldersStore();
const nodeList = useNodeListStore();

const BUTTON = 'min-w-[4.25rem] flex-shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50';
const STATE_STYLE = {
  running: ['bg-green-50 text-green-700', 'bg-green-500'],
  stopped: ['bg-slate-100 text-slate-600', 'bg-slate-400'],
  starting: ['bg-blue-50 text-blue-700', 'bg-blue-500'],
  stopping: ['bg-slate-100 text-slate-600', 'bg-slate-400'],
} as const;

const kept = computed(() => props.computer.owner.kind === 'user');
const application = computed(() => (props.computer.owner.kind === 'run' ? props.computer.owner.application : null));
const state = computed(() => shownStateOf(props.computer));
const title = computed(() => computerTitleOf(props.computer, t));
const subtitle = computed(() => (props.computer.owner.kind !== 'run' ? ''
  : application.value ? t('computers.applicationLine', { application: applicationStore.nameOf(application.value.applicationId, application.value.name) })
    : props.computer.owner.conversation ?? ''));
const kindLabel = computed(() => (props.computer.kind === 'plain' ? t('computers.kind.plain') : t('computers.kind.autobyteus')));
/** A kept computer's folder missing on disk: it starts without it and says so (UC-017). */
const missing = computed(() => props.computer.folders.filter((name) => folders.added.some((folder) => folder.name === name && folder.missing)));
/** Folders saved while it ran (or left out at its start) apply at its next start (flow 5.5). */
const pending = computed(() => state.value === 'running'
  && [...props.computer.folders].sort().join('\n') !== [...props.computer.appliedFolders].sort().join('\n'));
const download = computed(() => store.downloadOf(props.computer));
const percent = computed(() => (download.value ? Math.round((download.value.doneGb / download.value.totalGb) * 100) : 0));
const noteText = computed(() => {
  const note = store.note;
  if (note?.id === props.computer.computerId) {
    return note.kind === 'runningFull' ? t('computers.note.runningFull', { max: store.limits.running }) : t('computers.refused', { message: note.message });
  }
  const own = props.computer.note;
  if (own?.code === 'createdStopped' && state.value === 'stopped') return t('computers.note.createdStopped', { max: store.limits.running });
  if (own?.code === 'startFailed' && state.value === 'stopped') return t('computers.refused', { message: own.message });
  return '';
});

/** Open its AutoByteus (DEC-031, flow 5.8): its own window, as the Nodes page's Open; a stopped computer starts first. */
const openAutobyteus = async () => {
  const nodeId = props.computer.nodeId;
  if (!nodeId || !(await store.readyForWindow(props.computer.computerId))) return;
  await nodeList.openNode(nodeId);
};
const menuItems = computed(() => [
  ...(props.computer.kind === 'autobyteus' ? [{ id: 'open-autobyteus', label: t('computers.openAutobyteus'), run: () => { void openAutobyteus(); } }] : []),
  { id: 'edit', label: t('computers.edit'), run: () => { store.editFor = props.computer.computerId; } },
  { id: 'delete', label: t('computers.delete'), danger: true, run: () => { store.deleteFor = props.computer.computerId; } },
]);
</script>
