<template>
  <!-- phone-fold-composer-836: the folded message box at the bottom right of a phone's run conversation (VIS-002…005).
       The keyboard button always sits in the corner; while the run works, the box's own red Stop sits to its left
       (TR-006/007). A blue dot on the keyboard button: text, files or skill tags wait in the box (UC-005). Both buttons
       are 44 px and sit on the same line as the feed's centred "jump to latest" arrow; the wrapper lets taps through. -->
  <div class="pointer-events-none absolute bottom-4 right-3 z-30 flex items-center gap-2" data-testid="phone-folded-composer">
    <MessagePrimaryActionButton
      v-if="stop"
      class="pointer-events-auto !h-11 !w-11 !p-0 shadow-md"
      kind="interrupt"
      :disabled="stop === 'stopping'"
      :busy="stop === 'stopping'"
      :title="stop === 'stopping' ? t('agents.interrupt.stopping') : null"
      data-testid="phone-folded-composer-stop"
      @activate="interrupt"
    />
    <button
      type="button"
      class="pointer-events-auto relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-md active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      :aria-label="waiting ? t('agents.composerFold.openWithDraft') : t('agents.composerFold.open')"
      aria-expanded="false"
      :aria-controls="controls"
      data-testid="phone-folded-composer-open"
      @click="emit('unfold')"
    >
      <Icon icon="ph:keyboard" class="h-6 w-6" aria-hidden="true" />
      <span
        v-if="waiting"
        class="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white"
        aria-hidden="true"
        data-testid="phone-folded-composer-waiting"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Icon } from '@iconify/vue';
import MessagePrimaryActionButton from '~/components/agentInput/MessagePrimaryActionButton.vue';
import { useComposerTarget } from '~/composables/agentInput/useComposerTarget';
import { useLocalization } from '~/composables/useLocalization';
import { hasUnsentInput, resolveRunStopAction } from '~/services/runSubmission/agentPrimaryAction';

defineProps<{
  /** The composer region's id: what the keyboard button opens (`aria-controls`). */
  controls: string;
}>();
const emit = defineEmits<{ (event: 'unfold'): void }>();

const { t } = useLocalization();
const target = useComposerTarget();

const waiting = computed(() => {
  const context = target.value?.context;
  return context ? hasUnsentInput(context) : false;
});

/** The run's Stop, by the box's own rule; none on a read-only target. */
const stop = computed(() => {
  const current = target.value;
  if (!current || current.access === 'read_only') return null;
  return resolveRunStopAction({ status: current.context.state.currentStatus, interruptPending: current.context.interruptPending });
});

/** As the box's Stop: the composer target's interrupt; a failure is logged and the existing Stop feedback applies. */
const interrupt = async () => {
  if (stop.value !== 'interrupt') return;
  try {
    await target.value?.interrupt?.();
  } catch (error) {
    console.error('Error interrupting generation:', error);
  }
};
</script>
