<template>
  <!-- autobyteus-808: a picked folder the node could not list under its own name (characters a computer cannot take, or
       a name already listed): its name is given here, starting from the node's suggestion. -->
  <li class="flex flex-wrap items-start gap-3 bg-slate-50 py-3 pl-4 pr-4 sm:flex-nowrap" data-testid="shared-folders-draft">
    <span class="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-500" aria-hidden="true">
      <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2.5 5.5A1.75 1.75 0 0 1 4.25 3.75h3.3c.46 0 .9.18 1.23.5l1.2 1.25h5.77c.97 0 1.75.78 1.75 1.75v7.25c0 .97-.78 1.75-1.75 1.75H4.25c-.97 0-1.75-.78-1.75-1.75z" /></svg>
    </span>
    <div class="min-w-0 flex-1 basis-48">
      <input
        ref="input"
        :value="draft.name"
        type="text"
        maxlength="40"
        class="w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2"
        :class="draft.problem ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'"
        :placeholder="t('sharedFolders.namePlaceholder')"
        :aria-label="t('sharedFolders.nameLabel')"
        :aria-invalid="draft.problem ? 'true' : undefined"
        data-testid="shared-folders-name-input"
        @input="store.setDraftName(($event.target as HTMLInputElement).value)"
        @keydown.enter.prevent="store.submitDraft()"
        @keydown.esc.prevent="store.cancelDraft()"
      >
      <p class="mt-1.5 truncate text-xs" :class="draft.problem ? 'text-red-600' : 'text-slate-500'" data-testid="shared-folders-draft-line">{{ line }}</p>
    </div>
    <div class="flex flex-shrink-0 items-center gap-2 pt-0.5">
      <button
        type="button"
        class="rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50"
        :disabled="!draft.name.trim() || Boolean(draft.problem) || store.busy"
        data-testid="shared-folders-draft-submit"
        @click="store.submitDraft()"
      >{{ store.busy ? t('sharedFolders.working') : t('sharedFolders.add') }}</button>
      <button
        type="button"
        class="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        data-testid="shared-folders-draft-cancel"
        @click="store.cancelDraft()"
      >{{ t('sharedFolders.cancel') }}</button>
    </div>
  </li>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useLocalization } from '~/composables/useLocalization';
import { useSharedFoldersStore } from '~/stores/sharedFoldersStore';

const { t } = useLocalization();
const store = useSharedFoldersStore();
const input = ref<HTMLInputElement | null>(null);
const draft = computed(() => store.draft!);
const line = computed(() => (draft.value.problem === 'chars' ? t('sharedFolders.problem.chars')
  : draft.value.problem === 'taken' ? t('sharedFolders.problem.taken', { name: draft.value.takenBy ?? draft.value.name.trim() })
    : `${store.displayPath(draft.value.path)} · ${t('sharedFolders.pickedHint')}`));
onMounted(() => input.value?.focus());
</script>
