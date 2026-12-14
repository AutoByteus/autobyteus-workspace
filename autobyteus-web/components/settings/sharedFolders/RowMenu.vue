<template>
  <!-- autobyteus-808: a row's ⋯ menu (Shared folders and Computers): the row's less frequent actions, and an optional
       calm line that says what the menu cannot do and where to do it. -->
  <div ref="root" class="relative flex-shrink-0">
    <button
      type="button"
      class="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      :aria-label="label"
      aria-haspopup="menu"
      :aria-expanded="open ? 'true' : 'false'"
      :data-testid="`${testid}-more`"
      @click.stop="open = !open"
    >
      <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.5" /><circle cx="10" cy="10" r="1.5" /><circle cx="15.5" cy="10" r="1.5" /></svg>
    </button>
    <div
      v-if="open"
      class="absolute right-0 top-full z-30 mt-1 w-60 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
      role="menu"
      :data-testid="`${testid}-menu`"
      @keydown.esc="open = false"
    >
      <p v-if="note" class="border-b border-slate-100 px-3 pb-2 pt-1.5 text-xs leading-5 text-slate-500" :data-testid="`${testid}-menu-note`">{{ note }}</p>
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        role="menuitem"
        class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
        :class="item.danger ? 'text-red-700' : 'text-slate-700'"
        :data-testid="`${testid}-${item.id}`"
        @click.stop="open = false; item.run()"
      >
        {{ item.label }}
      </button>
      <p v-if="footnote" class="border-t border-slate-100 px-3 pt-2 text-xs leading-5 text-slate-500">{{ footnote }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineProps<{ label: string; testid: string; items: { id: string; label: string; run: () => void; danger?: boolean }[]; note?: string; footnote?: string }>()
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const outside = (event: MouseEvent) => { if (!root.value?.contains(event.target as Node)) open.value = false }
const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') open.value = false }
onMounted(() => { document.addEventListener('click', outside); document.addEventListener('keydown', onKey) })
onBeforeUnmount(() => { document.removeEventListener('click', outside); document.removeEventListener('keydown', onKey) })
</script>
