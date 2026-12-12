<template>
  <Teleport to="body">
    <!-- New computer / Edit (flow 5.2, 5.5) -->
    <div v-if="form" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" data-testid="computer-form-overlay" @click.self="closeForm" @keydown.esc="closeForm">
      <div class="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg bg-white shadow-xl" role="dialog" aria-modal="true" aria-labelledby="computer-form-title" data-testid="computer-form">
        <div class="px-6 pb-2 pt-5">
          <h3 id="computer-form-title" class="text-lg font-semibold text-gray-900">{{ editing ? t('computers.form.editTitle', { name: editingName }) : t('computers.form.newTitle') }}</h3>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-2">
          <label class="block text-sm font-medium text-slate-700" for="computer-form-name">{{ t('computers.form.name') }}</label>
          <input
            id="computer-form-name"
            ref="nameInput"
            v-model="form.name"
            type="text"
            maxlength="40"
            class="mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2"
            :class="nameProblem ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'"
            :placeholder="t('computers.form.namePlaceholder')"
            data-testid="computer-form-name"
            @keydown.enter.prevent="submit"
          >
          <p v-if="nameProblem" class="mt-1 text-xs text-red-600" data-testid="computer-form-name-problem">{{ t(`computers.form.problem.${nameProblem}`) }}</p>

          <!-- Kind: chosen once, at creation -->
          <fieldset class="mt-5">
            <legend class="text-sm font-medium text-slate-700">{{ t('computers.form.kind') }}</legend>
            <p v-if="editing" class="mt-1 text-sm text-slate-600">{{ editing.kind === 'plain' ? t('computers.kind.plain') : t('computers.kind.autobyteus') }}</p>
            <div v-else class="mt-2 grid gap-2 sm:grid-cols-2">
              <label
                v-for="kind in KINDS"
                :key="kind"
                class="flex cursor-pointer gap-2.5 rounded-lg border p-3 text-sm"
                :class="form.kind === kind ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500' : 'border-slate-300 hover:bg-slate-50'"
                :data-testid="`computer-form-kind-${kind}`"
              >
                <input v-model="form.kind" type="radio" name="computer-kind" :value="kind" class="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600 focus:ring-blue-500">
                <span>
                  <span class="block font-medium text-slate-900">{{ t(`computers.kind.${kind}`) }}</span>
                  <span class="mt-0.5 block text-xs leading-5 text-slate-500">{{ t(`computers.kind.${kind}Line`) }}</span>
                </span>
              </label>
            </div>
          </fieldset>

          <!-- Folders, from the Shared folders list, each with its access -->
          <fieldset class="mt-5">
            <legend class="text-sm font-medium text-slate-700">{{ t('computers.form.folders') }}</legend>
            <ul class="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200" data-testid="computer-form-folders">
              <li v-for="folder in choosable" :key="folder.name">
                <label class="flex items-center gap-2.5 px-3 py-2 text-sm" :class="folder.waiting ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50'">
                  <input
                    type="checkbox"
                    class="h-4 w-4 flex-shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                    :checked="form.folders.includes(folder.name)"
                    :disabled="Boolean(folder.waiting) && !form.folders.includes(folder.name)"
                    :data-testid="`computer-form-folder-${inComputerName(folder.name)}`"
                    @change="toggleFolder(folder.name)"
                  >
                  <span class="min-w-0 flex-1 truncate" :class="folder.waiting ? 'text-slate-400' : 'text-slate-900'">{{ folder.name }}</span>
                  <span class="flex-shrink-0 text-xs text-slate-500">{{ folder.waiting ? t('computers.form.afterRestart') : folder.writable ? t('sharedFolders.access.change') : t('sharedFolders.access.read') }}</span>
                </label>
              </li>
            </ul>
          </fieldset>

          <!-- First computer of a kind: its one-time download (flow 5.2) -->
          <p v-if="!editing && store.needsDownload[form.kind]" class="mt-4 flex items-start gap-2 text-sm leading-6 text-slate-600" data-testid="computer-form-download">
            <svg class="mt-1 h-4 w-4 flex-shrink-0 text-slate-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 3.5v9m0 0-3.5-3.5M10 12.5l3.5-3.5M4 15.5h12" stroke-linecap="round" stroke-linejoin="round" /></svg>
            {{ t(form.kind === 'plain' ? 'computers.form.firstDownloadPlain' : 'computers.form.firstDownloadAutobyteus', firstDownload(form.kind, !store.needsDownload.plain)) }}
          </p>
          <p v-if="!editing && store.runningFull" class="mt-3 text-sm text-slate-600" data-testid="computer-form-running-full">{{ t('computers.form.runningFull', { max: store.limits.running }) }}</p>
          <p v-if="formError" class="mt-3 text-sm text-red-700" role="alert" data-testid="computer-form-error">{{ t('computers.refused', { message: formError }) }}</p>

          <!-- Edit: what a folder change keeps, and when it applies -->
          <template v-if="editing && foldersChanged">
            <p class="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm leading-6 text-slate-700" data-testid="computer-form-keeps">{{ t('computers.form.keeps') }}</p>
            <fieldset v-if="editing.state === 'ready'" class="mt-3 space-y-1.5" data-testid="computer-form-when">
              <legend class="sr-only">{{ t('computers.form.when') }}</legend>
              <label class="flex items-center gap-2 text-sm text-slate-800"><input v-model="form.when" type="radio" value="next" class="h-4 w-4 text-blue-600 focus:ring-blue-500" data-testid="computer-form-when-next"> {{ t('computers.form.atNextStart') }}</label>
              <label class="flex items-center gap-2 text-sm text-slate-800"><input v-model="form.when" type="radio" value="now" class="h-4 w-4 text-blue-600 focus:ring-blue-500" data-testid="computer-form-when-now"> {{ t('computers.form.restartNow') }}</label>
            </fieldset>
          </template>
        </div>
        <div class="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button type="button" class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="computer-form-cancel" @click="closeForm">{{ t('sharedFolders.cancel') }}</button>
          <button
            type="button"
            class="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50"
            :disabled="!canSubmit"
            data-testid="computer-form-submit"
            @click="submit"
          >{{ editing ? t('computers.form.save') : t('computers.form.create') }}</button>
        </div>
      </div>
    </div>

    <ComputerConfirmDialog
      v-if="deleting"
      testid="computer-delete"
      :title="t('computers.deleteDialog.title', { name: computerTitleOf(deleting, t) })"
      :text="t('computers.deleteDialog.text')"
      :confirm="t('computers.delete')"
      danger
      @cancel="store.deleteFor = null"
      @confirm="store.confirmDelete()"
    />
    <ComputerConfirmDialog
      v-if="closing"
      testid="computer-close"
      :title="t('computers.closeDialog.title', { agent: closing.owner.kind === 'run' ? closing.owner.agentName ?? '' : '' })"
      :text="t('computers.closeDialog.text')"
      :confirm="t('computers.close')"
      danger
      @cancel="store.closeFor = null"
      @confirm="store.confirmClose()"
    />
    <EngineRestartDialog v-if="store.restartAsk" />
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { firstDownload, isKept, useManagedComputersStore } from '~/stores/managedComputersStore';
import { SHARED_ROOT_NAME, inComputerName, useSharedFoldersStore } from '~/stores/sharedFoldersStore';
import type { ComputerKind } from '~/utils/computersClient';
import { computerTitleOf } from '~/components/settings/sharedFolders/computerTitle';
import ComputerConfirmDialog from '~/components/settings/sharedFolders/ComputerConfirmDialog.vue';
import EngineRestartDialog from '~/components/settings/sharedFolders/EngineRestartDialog.vue';

const { t } = useLocalization();
const store = useManagedComputersStore();
const shared = useSharedFoldersStore();
const KINDS: ComputerKind[] = ['plain', 'autobyteus'];

const form = ref<{ name: string; kind: ComputerKind; folders: string[]; when: 'now' | 'next' } | null>(null);
const formError = ref<string | null>(null);
const nameInput = ref<HTMLInputElement | null>(null);
const editing = computed(() => { const computer = store.byId(store.editFor); return computer && isKept(computer) ? computer : null; });
const editingName = computed(() => (editing.value?.owner.kind === 'user' ? editing.value.owner.name : ''));
/** The list's entries a computer can be given: AutoByteus-Shared and each added folder that is there now. */
const choosable = computed(() => (shared.list ? [
  { name: SHARED_ROOT_NAME, writable: shared.list.sharedRoot.writable, waiting: null },
  ...shared.added.filter((folder) => !folder.missing),
] : []));

watch(() => [store.newOpen, store.editFor] as const, async ([newOpen]) => {
  formError.value = null;
  const computer = editing.value;
  if (computer?.owner.kind === 'user') form.value = { name: computer.owner.name, kind: computer.kind, folders: [...computer.folders], when: 'next' };
  else if (newOpen) form.value = { name: '', kind: 'plain', folders: [], when: 'next' };
  else { form.value = null; return; }
  if (!shared.list) void shared.refresh();
  await nextTick();
  nameInput.value?.focus();
});
const closeForm = () => { store.newOpen = false; store.editFor = null; };
const toggleFolder = (name: string) => {
  if (!form.value) return;
  form.value.folders = form.value.folders.includes(name) ? form.value.folders.filter((item) => item !== name) : [...form.value.folders, name];
};
const nameProblem = computed(() => (form.value ? store.nameProblem(form.value.name, editing.value?.computerId ?? null) : null));
const foldersChanged = computed(() => Boolean(editing.value && form.value
  && [...form.value.folders].sort().join('\n') !== [...editing.value.folders].sort().join('\n')));
const canSubmit = computed(() => Boolean(form.value?.name.trim()) && !nameProblem.value);
async function submit() {
  if (!form.value || !canSubmit.value) return;
  if (editing.value) {
    await store.saveEdit(editing.value.computerId, { name: form.value.name, folders: form.value.folders, when: form.value.when });
    return;
  }
  formError.value = await store.create({ name: form.value.name, kind: form.value.kind, folders: form.value.folders });
}

const deleting = computed(() => store.byId(store.deleteFor));
const closing = computed(() => store.byId(store.closeFor));
</script>
