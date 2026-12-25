<template>
  <!-- autobyteus-950 (U "Under the row"): the one form of a note under a row: a small dot in its tone, the words, then what
       to do about it. No box: only its colour and its place say that it needs a look. -->
  <div class="flex items-start gap-2 text-sm leading-5" :class="TEXT[tone]">
    <span class="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full" :class="DOT[tone]" aria-hidden="true" />
    <p class="min-w-0 max-w-3xl break-words"><slot /><slot name="action" /></p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ tone: 'info' | 'warn' | 'error' | 'ok' }>()
const TEXT = { info: 'text-slate-600', warn: 'text-amber-700', error: 'text-red-700', ok: 'text-green-700' } as const
const DOT = { info: 'bg-slate-400', warn: 'bg-amber-500', error: 'bg-red-600', ok: 'bg-green-600' } as const
</script>
