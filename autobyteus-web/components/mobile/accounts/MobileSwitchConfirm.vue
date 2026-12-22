<template>
  <!-- autobyteus-902: the phone asks before a switch, because the agents it stops are often not in sight. The phone's
       confirmation style: a bottom sheet with two equal buttons, on a tablet a 512 px card. It lies above both panes. -->
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-end bg-slate-950/40" data-testid="mobile-switch-confirm" @click.self="$emit('cancel')" @keydown.esc="$emit('cancel')">
      <section
        class="max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl md:mx-auto md:mb-6 md:max-w-[512px] md:rounded-3xl"
        style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom))"
        role="alertdialog" aria-modal="true" aria-labelledby="mobile-switch-title" aria-describedby="mobile-switch-text"
      >
        <h2 id="mobile-switch-title" class="text-xl font-bold leading-7 text-slate-950 [overflow-wrap:anywhere]" data-testid="mobile-switch-title">{{ t('mobile.accounts.switchQuestion', { name, who }) }}</h2>
        <div id="mobile-switch-text" class="mt-2 space-y-1.5 text-[0.9375rem] leading-6 text-slate-600">
          <p>{{ t('mobile.accounts.effect', { node: nodeName }) }}</p>
          <p v-if="running" data-testid="mobile-switch-running">{{ running === 1 ? t('mobile.accounts.running.one') : t('mobile.accounts.running.other', { count: running }) }}</p>
        </div>
        <div class="mt-5 grid grid-cols-2 gap-3">
          <button ref="cancelButton" type="button" class="h-12 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="mobile-switch-cancel" @click="$emit('cancel')">{{ t('settings.agentRuntimes.signIn.cancel') }}</button>
          <button type="button" class="h-12 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white active:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2" data-testid="mobile-switch-yes" @click="$emit('confirm')">{{ t('settings.agentRuntimes.accounts.switch') }}</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useLocalization } from '~/composables/useLocalization';

/** `running`: this runtime's agents running on the node, as last read, idle ones too: a switch stops all of them. */
defineProps<{ name: string; who: string; nodeName: string; running: number }>();
defineEmits<{ (event: 'cancel'): void; (event: 'confirm'): void }>();

const { t } = useLocalization();
const cancelButton = ref<HTMLButtonElement | null>(null);
/** The line that was tapped gets the focus back. */
const opener = document.activeElement as HTMLElement | null;
onMounted(() => cancelButton.value?.focus());
onBeforeUnmount(() => opener?.focus?.());
</script>
