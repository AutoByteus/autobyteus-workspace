<template>
  <div
    ref="rootEl"
    class="turn-failure-picker mt-3 w-full max-w-lg scroll-mb-4 rounded-xl border border-gray-200 bg-white px-4 pb-3 text-gray-800 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
    :class="mobile && options.length ? 'pt-1' : 'pt-2'"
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

      <!-- Settings controls use a light surface, including inside the dark failure card. -->
      <fieldset v-else class="min-w-0 dark:rounded-lg dark:bg-white dark:px-3 dark:text-gray-800" :disabled="submitting">
        <MobileRuntimeModelRows
          v-if="mobile"
          :runtime-kind="runtimeKind"
          :llm-model-identifier="model"
          :llm-config="llmConfig"
          :allowed="options"
          :suggested="suggestedOption"
          :disabled="submitting"
          @update:runtime-kind="runtimeKind = $event; chosenByPerson = true"
          @update:llm-model-identifier="model = $event; chosenByPerson = true"
          @update:llm-config="llmConfig = $event; chosenByPerson = true"
        />
        <RunSettingsCard
          v-else
          :values="{ runtimeKind, llmModelIdentifier: model, llmConfig, workspace: null, autoExecuteTools: false }"
          :fields="['model', 'thinking']"
          :catalog="catalog"
          :suggested="suggestedOption"
          @change="change"
        />
      </fieldset>

      <p
        v-if="proposalNote"
        class="mt-2 flex items-start gap-1.5 text-xs text-gray-600 dark:text-gray-300"
        role="status"
        aria-live="polite"
        data-testid="turn-failure-picker-proposal"
        :data-status="reading?.status ?? 'none'"
      >
        <Icon v-if="asking" icon="heroicons:arrow-path" class="mt-0.5 h-3.5 w-3.5 flex-shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        <Icon v-else icon="heroicons:sparkles-20-solid" class="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
        <span class="min-w-0 break-words">{{ proposalNote }}</span>
      </p>

      <div class="flex items-center justify-end gap-2" :class="mobile ? 'mt-3' : 'mt-2'">
        <TurnFailureButton variant="secondary" :class="{ 'min-h-11 shrink-0 !px-5': mobile }" :disabled="submitting" data-testid="turn-failure-picker-cancel" @click="emit('cancel')">
          {{ t('turnFailure.picker.cancel') }}
        </TurnFailureButton>
        <TurnFailureButton
          v-if="options.length"
          variant="primary"
          :class="{ 'min-h-11 flex-1': mobile }"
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import RunSettingsCard from '~/components/run-settings/RunSettingsCard.vue';
import MobileRuntimeModelRows from '~/components/mobile/newRun/MobileRuntimeModelRows.vue';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import type { ContinueTurnSwitchTo } from '~/services/runContinuation/continueTurnTypes';
import TurnFailureButton from '~/components/conversation/TurnFailureButton.vue';
import type { ChatModelOption } from '~/composables/chat/useChatModelCatalog';
import type { RunMemberSettingChange } from '~/types/runSettings/RunSettings';
import { useLocalization } from '~/composables/useLocalization';
import {
  readSwitchProposal, SWITCH_PROPOSAL_POLL_MS, type RunRoot, type SwitchProposalReading,
} from '~/services/runContinuation/switchProposalReading';
import { nodeReadingCatalog, switchableChatOptions, type FailedLaunch } from '~/services/runContinuation/nodeReadingCatalog';
import { readNodeRuntimes } from '~/services/runContinuation/nodeRuntimeReading';

const props = defineProps<{
  /** The conversation's root: the switch proposal is read for it (autobyteus-771). */
  root: RunRoot;
  /** The run and turn that failed. */
  agentRunId: string;
  turnId: string;
  /** `usage_limit` may arrive after the card (a runtime that classifies late): the proposal is read again then. */
  errorKind: 'usage_limit' | null;
  /** The launch the turn failed on: never offered. */
  failed: FailedLaunch;
  /** A switch was sent and is waiting for the node's answer. */
  submitting: boolean;
}>();
const emit = defineEmits<{ (event: 'submit', launch: ContinueTurnSwitchTo): void; (event: 'cancel'): void }>();
const { t } = useLocalization();

const loading = ref(true);
const rootEl = ref<HTMLElement | null>(null);
const options = ref<ChatModelOption[]>([]);
const suggestedOption = ref<ChatModelOption | null>(null);
const mobile = isMobileRemoteAccessRuntime();
const runtimeKind = ref('');
const model = ref('');
const llmConfig = ref<Record<string, unknown> | null>(null);
const selected = computed(() => options.value.find(item => item.runtimeKind === runtimeKind.value && item.llmModelIdentifier === model.value));
const catalog = computed(() => nodeReadingCatalog(options.value));

const same = (a: FailedLaunch, b: FailedLaunch) => a.runtimeKind === b.runtimeKind && a.llmModelIdentifier === b.llmModelIdentifier;

/** The form opens inside the chat, below the card's buttons: bring all of it into view, with as little scrolling as needed. */
const reveal = async () => {
  await nextTick();
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  rootEl.value?.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
};

/**
 * The node's proposal (autobyteus-771 DS-B): the stored one, or while the Model Router is being asked (until the request window ends after
 * the failure) the history pick, read again every 3 s until it is ready. A proposal is preselected only when it is one of
 * the models the reading lists, and never over the person's own choice.
 */
const reading = ref<SwitchProposalReading | null>(null);
const chosenByPerson = ref(false);
const asking = computed(() => reading.value?.status === 'asking');
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let disposed = false;

const preselect = (next: SwitchProposalReading | null) => {
  reading.value = next;
  if (chosenByPerson.value) return;
  const proposal = next?.proposal ?? null;
  suggestedOption.value = proposal ? options.value.find((option) => same(option, proposal)) ?? null : null;
  runtimeKind.value = suggestedOption.value?.runtimeKind ?? '';
  model.value = suggestedOption.value?.llmModelIdentifier ?? '';
  llmConfig.value = suggestedOption.value ? proposal!.llmConfig : null;
};

const readProposal = async () => {
  if (pollTimer) clearTimeout(pollTimer);
  pollTimer = null;
  const next = await readSwitchProposal(props.root, props.agentRunId, props.turnId);
  if (disposed) return;
  preselect(next);
  if (next?.status === 'asking') pollTimer = setTimeout(() => { void readProposal(); }, SWITCH_PROPOSAL_POLL_MS);
};

const proposalNote = computed(() => {
  const current = reading.value;
  if (!current) return '';
  if (current.status === 'asking') return t('turnFailure.picker.asking');
  if (current.proposedBy === 'model_router' && current.proposal) {
    return current.reason ? t('turnFailure.picker.routerReason', { reason: current.reason }) : t('turnFailure.picker.routerProposed');
  }
  return current.routerFailure ? t('turnFailure.picker.routerNoAnswer') : '';
});

// What can run now is read when the form opens (a reading is cheap and spends no tokens), then the proposal.
onMounted(async () => {
  void reveal();
  const report = await readNodeRuntimes({ force: true });
  options.value = report ? switchableChatOptions(report, props.failed) : [];
  await readProposal();
  loading.value = false;
  void reveal();
});
watch(() => props.errorKind, (kind, previous) => {
  if (kind === 'usage_limit' && previous !== 'usage_limit' && !loading.value) void readProposal();
});
onBeforeUnmount(() => {
  disposed = true;
  if (pollTimer) clearTimeout(pollTimer);
});

const change = (event: RunMemberSettingChange) => {
  if (event.field === 'thinking') { llmConfig.value = event.llmConfig; chosenByPerson.value = true; }
  if (event.field !== 'model' || (selected.value && same(selected.value, event.choice))) return;
  chosenByPerson.value = true;
  runtimeKind.value = event.choice.runtimeKind;
  model.value = event.choice.llmModelIdentifier;
  llmConfig.value = null;
};
const submit = () => {
  if (selected.value && !props.submitting) emit('submit', {
    runtimeKind: selected.value.runtimeKind, llmModelIdentifier: selected.value.llmModelIdentifier, llmConfig: llmConfig.value,
  });
};
</script>
