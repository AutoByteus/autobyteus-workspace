<template>
  <!-- autobyteus-781 (UC-004, DEC-006, UIS-004): the phone always asks before an application's outside link opens in the
       system browser; it renders the link opener's pending request. Drawn by AutoByteus over the application, never by the
       page, in the phone's confirmation style: a bottom sheet with two equal buttons; from 768 px a 512 px card above the
       bottom edge. It covers only the application's screen (the right pane on an iPad). -->
  <div class="absolute inset-0 z-50 flex items-end bg-slate-950/40" data-testid="mobile-application-link-confirm" @click.self="$emit('cancel')">
    <section
      class="w-full rounded-t-3xl bg-white p-5 shadow-2xl md:mx-auto md:mb-6 md:max-w-[512px] md:rounded-3xl"
      style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="mobile-application-link-title"
    >
      <h2 id="mobile-application-link-title" class="break-words text-xl font-bold text-slate-950" data-testid="mobile-application-link-title">
        Open {{ host }} in your browser?
      </h2>
      <div class="mt-5 grid grid-cols-2 gap-3">
        <button ref="cancelButton" type="button" class="h-12 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="mobile-application-link-cancel" @click="$emit('cancel')">
          Cancel
        </button>
        <button type="button" class="h-12 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white active:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2" data-testid="mobile-application-link-open" @click="$emit('open')">
          Open
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

const props = defineProps<{ url: string }>();
defineEmits<{ (event: 'cancel'): void; (event: 'open'): void }>();
const host = computed(() => { try { return new URL(props.url).host; } catch { return props.url; } });
const cancelButton = ref<HTMLButtonElement | null>(null);
onMounted(() => cancelButton.value?.focus());
</script>
