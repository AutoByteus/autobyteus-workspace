<template>
  <!-- autobyteus-83 REQ-009/010: "Switch model" on the failed turn's card. It looks like Settings' Model row because it is the
       same control: the product's model menu (runtimes, then their models), fed by the node's reading of what can run now.
       Only models that can run now are listed. The suggestion is listed first and preselected. One action: Switch and continue. -->
  <div
    ref="rootEl"
    class="turn-failure-picker mt-3 scroll-mb-4 rounded-lg border border-gray-200 bg-white p-3 text-gray-800 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
    role="group"
    :aria-label="t('turnFailure.picker.title')"
    data-testid="turn-failure-picker"
  >
    <div v-if="loading" class="flex items-center gap-2 text-sm text-gray-500" role="status" data-testid="turn-failure-picker-loading">
      <Icon icon="heroicons:arrow-path" class="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {{ t('turnFailure.picker.loading') }}
    </div>

    <template v-else>
      <p v-if="options.length === 0" class="text-sm text-gray-700 dark:text-gray-300" role="status" data-testid="turn-failure-picker-empty">
        {{ t('turnFailure.picker.empty') }}
      </p>

      <template v-else>
        <!-- The same row as Settings: label, then the product's model menu. -->
        <div class="flex min-h-[2.25rem] items-center gap-2" data-testid="turn-failure-model-row">
          <span class="w-24 flex-shrink-0 text-[0.8125rem] text-gray-900 dark:text-gray-100">{{ t('runSettings.row.model') }}</span>
          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 [&>div>button]:max-w-full [&>div]:max-w-full">
            <ChatModelMenu
              :catalog="catalog"
              :suggested="suggestedOption"
              :runtime-kind="selected?.runtimeKind ?? ''"
              :llm-model-identifier="selected?.llmModelIdentifier ?? ''"
              :model-label="selected?.label ?? ''"
              placement="auto"
              align="left"
              :drill-in="true"
              @select="onSelect"
            />
            <span
              v-if="selectedIsSuggested"
              class="flex-shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/60 dark:text-blue-200"
              data-testid="turn-failure-suggested-chip"
            >{{ t('turnFailure.picker.suggested') }}</span>
          </div>
        </div>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400" data-testid="turn-failure-picker-explain">{{ t('turnFailure.picker.explain') }}</p>
      </template>

      <div class="mt-3 flex items-center justify-end gap-2">
        <TurnFailureButton variant="secondary" :disabled="submitting" data-testid="turn-failure-picker-cancel" @click="emit('cancel')">
          {{ t('turnFailure.picker.cancel') }}
        </TurnFailureButton>
        <TurnFailureButton
          variant="primary"
          :disabled="!selected || submitting"
          :aria-busy="submitting ? 'true' : undefined"
          data-testid="turn-failure-picker-submit"
          @click="submit"
        >
          <Icon v-if="submitting" icon="heroicons:arrow-path" class="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {{ submitting ? t('turnFailure.picker.submitting') : t('turnFailure.picker.submit') }}
        </TurnFailureButton>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { Icon } from '@iconify/vue';
import ChatModelMenu from '~/components/chat/ChatModelMenu.vue';
import TurnFailureButton from '~/components/conversation/TurnFailureButton.vue';
import type { ChatModelOption } from '~/composables/chat/useChatModelCatalog';
import type { ChatModelSelection } from '~/stores/chatDraftStore';
import { useLocalization } from '~/composables/useLocalization';
import { readFallbackSuggestion } from '~/services/runContinuation/fallbackSuggestionReading';
import { nodeReadingCatalog, switchableModels, type FailedLaunch } from '~/services/runContinuation/nodeReadingCatalog';
import { readNodeRuntimes } from '~/services/runContinuation/nodeRuntimeReading';

const props = defineProps<{
  /** The agent the failed turn belongs to: the node suggests a model for it. */
  agentDefinitionId: string;
  /** The launch the turn failed on: never offered. */
  failed: FailedLaunch;
  /** A switch was sent and is waiting for the node's answer. */
  submitting: boolean;
}>();
const emit = defineEmits<{ (event: 'submit', launch: FailedLaunch): void; (event: 'cancel'): void }>();
const { t } = useLocalization();

const loading = ref(true);
const rootEl = ref<HTMLElement | null>(null);
const options = ref<ChatModelOption[]>([]);
const suggestedOption = ref<ChatModelOption | null>(null);
const selected = ref<ChatModelOption | null>(null);
const catalog = computed(() => nodeReadingCatalog(options.value));

const same = (a: FailedLaunch, b: FailedLaunch) => a.runtimeKind === b.runtimeKind && a.llmModelIdentifier === b.llmModelIdentifier;
const selectedIsSuggested = computed(() => Boolean(selected.value && suggestedOption.value && same(selected.value, suggestedOption.value)));

/** The form opens inside the chat, below the card's buttons: bring all of it into view, with as little scrolling as needed. */
const reveal = async () => {
  await nextTick();
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  rootEl.value?.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
};

// What can run now is read when the form opens (a reading is cheap and spends no tokens); the suggestion is read beside it.
// The suggestion is preselected only when it is one of the models the reading lists (never the failed or a blocked one).
onMounted(async () => {
  void reveal();
  const [report, suggestion] = await Promise.all([
    readNodeRuntimes({ force: true }),
    readFallbackSuggestion(props.agentDefinitionId, props.failed),
  ]);
  options.value = report ? switchableModels(report, props.failed) : [];
  suggestedOption.value = suggestion ? options.value.find((option) => same(option, suggestion)) ?? null : null;
  selected.value = suggestedOption.value;
  loading.value = false;
  void reveal();
});

const onSelect = (value: ChatModelSelection) => {
  const option = options.value.find((item) => same(item, value));
  if (option) selected.value = option;
};
const submit = () => {
  if (selected.value) emit('submit', { runtimeKind: selected.value.runtimeKind, llmModelIdentifier: selected.value.llmModelIdentifier });
};
</script>
