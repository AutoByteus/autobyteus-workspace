<template>
  <!-- autobyteus-808 (flow parts 1–3): the Computer Engine card's Shared folders. AutoByteus-Shared and the folders in it
       work at once, always; any other folder is added with the system picker (up to 10) and, while computers run, waits
       for the engine's restart. Shown in the desktop app, in this computer's own window only (DEC-034). -->
  <section id="shared-folders" class="scroll-mt-6" data-testid="shared-folders-panel">
    <div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div class="min-w-0">
        <h3 class="text-base font-semibold text-gray-900">{{ t('sharedFolders.title') }}</h3>
        <p class="mt-0.5 text-sm text-gray-500">{{ t('sharedFolders.description') }}</p>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60"
        :disabled="!store.list || store.busy"
        data-testid="shared-folders-add"
        @click="store.startPick()"
      >
        <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11" stroke-linecap="round" /></svg>
        {{ t('sharedFolders.addFolder') }}
      </button>
    </div>

    <div v-if="store.ownWindows && windows.issue" role="alert" data-testid="windows-share-error" class="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p class="min-w-0 flex-1 [overflow-wrap:anywhere]">{{ t(`windowsShare.${windows.issue.code}`, { detail: windows.issue.detail }) }}</p>
      <button type="button" class="font-medium underline" @click="windows.issue = null">{{ t('sharedFolders.dismiss') }}</button>
    </div>
    <template v-if="store.ownWindows">
      <p v-for="path in windows.stillSeen" :key="path" role="status" class="mt-3 break-all rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        <strong>{{ path }}</strong> · {{ t('windowsShare.stillSeen') }}
      </p>
    </template>

    <!-- A folder that cannot be added: its reason, until the next action or dismissed. -->
    <div
      v-if="store.refusal"
      class="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
      role="alert"
      data-testid="shared-folders-refusal"
    >
      <svg class="mt-1 h-4 w-4 flex-shrink-0 text-amber-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7.5" /><path d="M10 6.5v4M10 13.5v.01" stroke-linecap="round" /></svg>
      <p class="min-w-0 flex-1 break-words">{{ refusalText }}</p>
      <button type="button" class="-mr-1 rounded-md p-1 text-amber-700 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500" :aria-label="t('sharedFolders.dismiss')" data-testid="shared-folders-refusal-dismiss" @click="store.refusal = null">
        <svg class="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m5.5 5.5 9 9M14.5 5.5l-9 9" stroke-linecap="round" /></svg>
      </button>
    </div>

    <p v-if="store.status === 'error' && !store.list" class="mt-4 text-sm text-red-700" role="alert" data-testid="shared-folders-error">{{ t('workspace.components.workspace.tools.ComputersPanel.cannot_reach_node') }}</p>
    <ul v-if="store.list" class="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200" data-testid="shared-folders-list">
      <SharedFolderRow
        kind="shared"
        :folder="{ name: SHARED_ROOT_NAME, path: store.list.sharedRoot.path, writable: store.list.sharedRoot.writable, canBeWritable: true, missing: false, waiting: null }"
      />
      <li v-if="store.added.length || store.draft" class="flex items-baseline justify-between gap-3 bg-slate-50/70 px-4 pb-1.5 pt-3" data-testid="shared-folders-added-heading">
        <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('sharedFolders.addedHeading') }}</span>
        <span class="text-xs tabular-nums text-slate-400">{{ t('sharedFolders.addedCount', { count: store.added.length, max: store.maxAdded }) }}</span>
      </li>
      <SharedFolderRow v-for="folder in store.added" :key="folder.name" kind="added" :folder="folder" />
      <SharedFolderDraftRow v-if="store.draft" />
    </ul>

    <!-- Changes to added folders while computers run (flow 3.3): Restart now, or Later. -->
    <div
      v-if="store.waitingCount"
      class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 text-sm"
      :class="store.later ? 'border-slate-200 bg-white' : 'border-blue-200 bg-blue-50/60'"
      role="status"
      data-testid="shared-folders-restart-bar"
    >
      <svg class="h-4 w-4 flex-shrink-0" :class="store.later ? 'text-slate-400' : 'text-blue-500'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M10 6.5V10l2.5 1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
      <div class="min-w-0 flex-1 basis-60">
        <p class="text-slate-800">{{ store.later ? t('sharedFolders.restartBar.later') : t(computers.running.length === 1 ? 'sharedFolders.restartBar.ask_one' : 'sharedFolders.restartBar.ask_other', { count: computers.running.length }) }}</p>
        <p v-if="store.removedWaiting.length" class="mt-0.5 text-xs text-slate-500" data-testid="shared-folders-removed-waiting">
          {{ t('sharedFolders.restartBar.removed', { names: store.removedWaiting.join(', ') }) }}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="rounded-lg px-3 py-1.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
          :class="store.later ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50' : 'bg-blue-600 text-white hover:bg-blue-700'"
          :disabled="computers.phase !== 'idle'"
          data-testid="shared-folders-restart-now"
          @click="computers.restartAsk = true"
        >{{ t('sharedFolders.restartBar.now') }}</button>
        <button
          v-if="!store.later"
          type="button"
          class="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          data-testid="shared-folders-restart-later"
          @click="store.later = true"
        >{{ t('sharedFolders.restartBar.laterButton') }}</button>
      </div>
    </div>

    <!-- Remove from list (added folders only): the folder and its files stay. -->
    <Teleport to="body">
      <div v-if="removeFolder" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" data-testid="shared-folder-remove-overlay" @click.self="store.removeFor = null" @keydown.esc="store.removeFor = null">
        <div class="w-full max-w-md rounded-lg bg-white p-6 shadow-xl" role="alertdialog" aria-modal="true" aria-labelledby="shared-folder-remove-title" aria-describedby="shared-folder-remove-text" data-testid="shared-folder-remove-dialog">
          <h3 id="shared-folder-remove-title" class="text-lg font-semibold text-gray-900">{{ t('sharedFolders.removeDialog.title', { name: removeFolder.name }) }}</h3>
          <p id="shared-folder-remove-text" class="mt-2 break-words text-sm leading-6 text-gray-600">
            {{ t('sharedFolders.removeDialog.text', { path: store.displayPath(removeFolder.path) }) }}
            <template v-if="computers.anyRunning && !removeFolder.missing && removeFolder.waiting !== 'add'"> {{ t('sharedFolders.removeDialog.running') }}</template>
          </p>
          <p v-if="removeKept.length" class="mt-2 text-sm leading-6 text-gray-600" data-testid="shared-folder-remove-kept">
            {{ t('sharedFolders.removeDialog.kept', { names: removeKept.join(', ') }) }}
          </p>
          <div class="mt-6 flex justify-end gap-2">
            <button ref="removeCancel" type="button" class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="shared-folder-remove-cancel" @click="store.removeFor = null">{{ t('sharedFolders.cancel') }}</button>
            <button type="button" class="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2" data-testid="shared-folder-remove-confirm" @click="store.confirmRemove()">{{ t('sharedFolders.remove') }}</button>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { SHARED_ROOT_NAME, useSharedFoldersStore } from '~/stores/sharedFoldersStore';
import { useWindowsSharedFoldersStore } from '~/stores/windowsSharedFoldersStore';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import SharedFolderRow from '~/components/settings/sharedFolders/SharedFolderRow.vue';
import SharedFolderDraftRow from '~/components/settings/sharedFolders/SharedFolderDraftRow.vue';

const { t } = useLocalization();
const store = useSharedFoldersStore();
const windows = useWindowsSharedFoldersStore();
const computers = useManagedComputersStore();
const removeCancel = ref<HTMLButtonElement | null>(null);

const refusalText = computed(() => {
  const refusal = store.refusal;
  if (!refusal) return '';
  if (refusal.reason === 'full') return t('sharedFolders.refusal.full', { max: store.maxAdded });
  return t(`sharedFolders.refusal.${refusal.reason}`, { path: store.displayPath(refusal.path), name: refusal.name ?? '' });
});
const removeFolder = computed(() => store.added.find((folder) => folder.name === store.removeFor) ?? null);
/** DEC-038: the kept computers that use the folder lose it at their next start. */
const removeKept = computed(() => (removeFolder.value
  ? computers.kept.filter((computer) => computer.folders.includes(removeFolder.value!.name)).map((computer) => computer.owner.name)
  : []));
watch(() => store.removeFor, async (value) => { if (value) { await nextTick(); removeCancel.value?.focus(); } });
onMounted(() => { void store.refresh(); });
</script>

<style>
.shared-folder-row.is-recent {
  animation: shared-folder-arrive 2.4s ease-out;
}

@keyframes shared-folder-arrive {
  0%, 40% { background-color: rgb(239 246 255); }
  100% { background-color: transparent; }
}

@media (prefers-reduced-motion: reduce) {
  .shared-folder-row.is-recent { animation: none; }
}
</style>
