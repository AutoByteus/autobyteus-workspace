<template>
  <!-- autobyteus-808: one Shared folders entry: name, path and its state lines; access, Open and ⋯. -->
  <li
    class="shared-folder-row relative flex flex-wrap items-center gap-x-3 gap-y-2 py-3 pl-4 pr-4 sm:flex-nowrap"
    :class="{ 'is-recent': kind === 'added' && folder.name === store.recentName }"
    :data-testid="`shared-folder-row-${testid}`"
  >
    <span
      class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
      :class="folder.missing ? 'bg-slate-100 text-slate-400' : kind === 'shared' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-500'"
      aria-hidden="true"
    >
      <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path :d="FOLDER_PATH" /></svg>
    </span>
    <div class="min-w-0 flex-1 basis-40 max-sm:pr-8">
      <div class="flex min-w-0 items-center gap-2" :class="{ 'flex-wrap': missingRoot }">
        <span class="truncate text-sm font-semibold" :class="folder.missing ? 'text-slate-500' : 'text-slate-900'" :title="t('sharedFolders.inComputer', { name: inComputerName(folder.name) })">{{ folder.name }}</span>
        <span v-if="folder.missing" class="flex-shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200" :title="missingRoot ? undefined : t('sharedFolders.missingTitle')" data-testid="shared-folder-missing">{{ t('sharedFolders.missing') }}</span>
      </div>
      <p v-if="store.copiedPath === folder.path" class="mt-0.5 text-xs font-medium text-green-700" role="status" data-testid="shared-folder-copied">{{ t('sharedFolders.copied') }}</p>
      <p v-else class="mt-0.5 text-xs text-slate-500 [overflow-wrap:anywhere]" :class="{ 'sm:truncate': !store.ownWindows }" :title="store.displayPath(folder.path)">
        {{ kind === 'shared' ? `${store.displayPath(folder.path)} · ${t(missingRoot ? 'sharedFolders.rootNotShared' : 'sharedFolders.alwaysShared')}` : store.displayPath(folder.path) }}
      </p>
      <p v-if="folder.waiting && !folder.missing" class="mt-1 flex items-center gap-1 text-xs text-blue-800" :data-testid="`shared-folder-waiting-${testid}`">
        <svg class="h-3.5 w-3.5 flex-shrink-0 text-blue-500" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M10 6.5V10l2.5 1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
        {{ t('sharedFolders.waiting') }}
      </p>
      <p v-if="kind === 'shared' && !missingRoot && store.runningKeepNote" class="mt-1 text-xs text-slate-600" data-testid="shared-folder-note">{{ t('sharedFolders.note.runningKeep') }}</p>
      <p v-if="missingRoot" class="mt-1 text-xs leading-5 text-slate-600" data-testid="shared-root-restart-help">{{ t('sharedFolders.rootNotSharedHelp') }}</p>
      <p v-else-if="kind === 'shared'" class="mt-1 text-xs leading-5 text-slate-500" data-testid="shared-folders-hint">{{ t('sharedFolders.hint') }}</p>
    </div>
    <div class="flex flex-shrink-0 items-center gap-2 max-sm:w-full">
      <template v-if="!folder.missing">
        <SharedFolderAccessSelect
          :testid="testid"
          :folder-name="folder.name"
          :writable="folder.writable"
          :can-be-writable="folder.canBeWritable"
          :kept-names="keptNames"
          @change="(writable) => store.setAccess(kind === 'shared' ? null : folder.name, writable)"
        />
        <button
          v-if="!store.ownWindows || store.canOpen(folder.path)"
          type="button"
          class="flex-shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 max-sm:px-2.5"
          :data-testid="`shared-folder-open-${testid}`"
          @click="store.open(folder.path)"
        >{{ t('sharedFolders.open') }}</button>
      </template>
      <div class="max-sm:absolute max-sm:right-2 max-sm:top-2.5">
        <RowMenu
          :label="t('sharedFolders.more', { name: folder.name })"
          :testid="`shared-folder-${testid}`"
          :items="menuItems"
          :note="kind === 'shared' && !missingRoot ? t('sharedFolders.sharedMenuNote') : undefined"
        />
      </div>
    </div>
  </li>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { SHARED_ROOT_NAME, inComputerName, useSharedFoldersStore } from '~/stores/sharedFoldersStore';
import { useManagedComputersStore } from '~/stores/managedComputersStore';
import type { AddedFolder } from '~/utils/computersClient';
import SharedFolderAccessSelect from '~/components/settings/sharedFolders/SharedFolderAccessSelect.vue';
import RowMenu from '~/components/settings/sharedFolders/RowMenu.vue';

const props = defineProps<{ folder: AddedFolder; kind: 'shared' | 'added' }>();
const { t } = useLocalization();
const store = useSharedFoldersStore();
const computers = useManagedComputersStore();
const FOLDER_PATH = 'M2.5 5.5A1.75 1.75 0 0 1 4.25 3.75h3.3c.46 0 .9.18 1.23.5l1.2 1.25h5.77c.97 0 1.75.78 1.75 1.75v7.25c0 .97-.78 1.75-1.75 1.75H4.25c-.97 0-1.75-.78-1.75-1.75z';

const missingRoot = computed(() => props.kind === 'shared' && store.ownWindows && props.folder.missing);
const testid = computed(() => (props.kind === 'shared' ? 'root' : inComputerName(props.folder.name)));
/** DEC-038: the kept computers given this entry (AutoByteus-Shared by its list name). */
const keptNames = computed(() => {
  const listName = props.kind === 'shared' ? SHARED_ROOT_NAME : props.folder.name;
  return computers.kept.filter((computer) => computer.folders.includes(listName)).map((computer) => computer.owner.name);
});
const menuItems = computed(() => [
  { id: 'copy', label: t('sharedFolders.copyPath'), run: () => { void store.copyPath(props.folder.path); } },
  ...(props.kind === 'added' ? [{ id: 'remove', label: t('sharedFolders.remove'), run: () => store.askRemove(props.folder.name) }] : []),
]);
</script>
