<template>
  <div v-if="renaming" class="w-full max-w-xs">
    <input
      ref="input" v-model="draft" type="text" maxlength="60" :aria-label="t('settings.vault.labelOf', { label: name })" :aria-invalid="Boolean(error)"
      class="-my-0.5 h-7 w-full max-lg:mb-1 max-lg:h-11 max-lg:text-base rounded-md border border-blue-400 bg-white px-2 text-sm font-medium text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
      data-testid="vault-rename-input" @input="error = ''" @keydown.enter.prevent="save(true)" @keydown.esc.prevent="close(true)" @blur="save(false)"
    />
    <p v-if="error" class="mt-1 text-sm text-red-600" role="alert" data-testid="vault-rename-error">{{ error }}</p>
  </div>
  <button
    v-else ref="button" type="button" :title="t('settings.vault.clickToRename')" :aria-label="`${t('settings.vault.clickToRename')}: ${name}`" data-testid="vault-rename"
    class="group -mx-1.5 max-lg:-my-2.5 max-lg:py-2.5 inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-md px-1.5 text-left text-sm max-lg:text-base max-lg:leading-6 font-medium leading-6 text-gray-900 transition-colors hover:bg-slate-100 focus-visible:outline-none lg:focus-visible:ring-2 lg:focus-visible:ring-blue-500"
    @click="start"
  >
    <!-- Below 1024 px the button is taller than its words; the focus frame stays around the words. -->
    <span class="-mx-1.5 inline-flex min-w-0 items-center gap-1.5 rounded-md px-1.5 max-lg:group-focus-visible:ring-2 max-lg:group-focus-visible:ring-blue-500">
      <span class="min-w-0 break-words">{{ name }}</span>
      <svg class="h-3.5 w-3.5 flex-shrink-0 text-slate-400 opacity-0 [@media(hover:none)]:opacity-100 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m13.5 4.5 2 2M4 16l.7-3.1L13.8 3.8a1.4 1.4 0 0 1 2 0l.4.4a1.4 1.4 0 0 1 0 2l-9.1 9.1L4 16Z" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </span>
  </button>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'

/** A name that the owner gives: a key or runtime account label, an access key's name. Renamed as a node on the Nodes page (NodeRow.vue): click it, type, Enter or click away; Esc cancels. A touch screen has no hover, so the pencil always shows there. */
const props = defineProps<{ name: string; /** What is wrong with a new name, or ''. */ problem: (name: string) => string; rename: (name: string) => Promise<boolean> }>()
const { t } = useLocalization()
const renaming = ref(false)
const draft = ref('')
const error = ref('')
const input = ref<HTMLInputElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)
let saving = false
const start = async () => { draft.value = props.name; error.value = ''; renaming.value = true; await nextTick(); input.value?.focus(); input.value?.select() }
/** After Enter or Esc the label has the focus again; after a click elsewhere the focus stays there. */
const close = async (focus: boolean) => { saving = true; renaming.value = false; error.value = ''; await nextTick(); saving = false; if (focus) button.value?.focus() }
const save = async (focus: boolean) => {
  if (saving || !renaming.value) return
  const typed = draft.value.trim()
  if (typed === props.name) return close(focus)
  error.value = props.problem(typed); if (error.value) return
  saving = true; const saved = await props.rename(typed); saving = false
  if (saved) await close(focus)
}
</script>
