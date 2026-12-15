<template>
  <!-- autobyteus-771 UC-007: a delegation to another node that waits for the person's launch choice, under its delegate_task call. -->
  <section
    class="mt-2 w-full max-w-xl rounded-xl border px-4 py-3 text-gray-800 shadow-sm dark:text-gray-100"
    :class="start?.status === 'CANCELLED' ? 'border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800' : 'border-amber-200 bg-amber-50 dark:border-amber-700 dark:bg-gray-900'"
    role="group"
    :aria-labelledby="titleId"
    data-testid="delegation-launch-card"
    :data-status="start?.status ?? 'LOADING'"
  >
    <p :id="titleId" class="flex items-start gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100" data-testid="delegation-launch-title">
      <Icon :icon="titleIcon" class="mt-0.5 h-4 w-4 flex-shrink-0" :class="{ 'animate-spin motion-reduce:animate-none': start?.status === 'STARTING' }" aria-hidden="true" />
      <span class="min-w-0 break-words">{{ title }}</span>
    </p>

    <p v-if="!start && !loading" class="mt-1 text-sm text-gray-600 dark:text-gray-300" data-testid="delegation-launch-gone">{{ t('delegationCard.gone') }}</p>

    <template v-if="start?.status === 'WAITING'">
      <p v-if="optionsError" class="mt-2 text-sm text-red-700 dark:text-red-400" role="alert" data-testid="delegation-launch-options-error">
        {{ t('delegationCard.optionsError', { node: start.node, reason: optionsError }) }}
      </p>
      <p v-else-if="optionsLoading" class="mt-2 flex items-center gap-2 text-sm text-gray-500" role="status" data-testid="delegation-launch-options-loading">
        <Icon icon="heroicons:arrow-path" class="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        {{ t('delegationCard.optionsLoading', { node: start.node }) }}
      </p>
      <p v-else-if="!options.length" class="mt-2 text-sm" role="status">{{ t('delegationCard.empty', { node: start.node }) }}</p>
      <div v-else class="mt-3 flex flex-col gap-4">
        <DelegationLaunchRow
          v-for="need in start.needsLaunch"
          :key="need.address"
          :need="need"
          :node="start.node"
          :options="options"
          :schema="schemaFor(chosen[need.address]) ?? {}"
          :model-value="chosen[need.address] ?? null"
          :disabled="acting"
          @update:model-value="chosen[need.address] = $event"
        />
        <p v-if="settingsError" class="text-sm text-red-700 dark:text-red-400" role="alert">
          {{ settingsError }}
          <button type="button" class="font-semibold underline" @click="retrySettings">{{ t('delegationCard.retry') }}</button>
        </p>
        <p v-else-if="settingsLoading" class="text-xs" role="status">{{ t('delegationCard.optionsLoading', { node: start.node }) }}</p>
        <p v-else-if="unavailable" class="text-sm" role="status">{{ t('delegationCard.unavailable', { node: start.node }) }}</p>
      </div>
    </template>

    <p v-if="start?.lastError" class="mt-2 flex items-start gap-1.5 text-sm text-red-800 dark:text-red-300" role="status" data-testid="delegation-launch-error">
      <Icon icon="heroicons:information-circle-20-solid" class="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span class="min-w-0 break-words">{{ start.lastError }}</span>
    </p>
    <p v-if="refusal" class="mt-2 text-sm font-medium text-red-800 dark:text-red-300" role="status" data-testid="delegation-launch-refusal">{{ refusal }}</p>
    <p v-if="start?.noticeUndelivered" class="mt-2 text-xs text-gray-600 dark:text-gray-300" data-testid="delegation-launch-notice-undelivered">
      {{ t('delegationCard.noticeUndelivered', { reason: start.noticeUndelivered }) }}
    </p>

    <div v-if="start?.status === 'WAITING'" class="mt-3 flex items-center justify-end gap-2">
      <TurnFailureButton variant="secondary" :class="{ 'min-h-11 shrink-0 !px-5': mobile }" :disabled="acting" data-testid="delegation-launch-cancel" @click="cancel">
        {{ t('delegationCard.cancel') }}
      </TurnFailureButton>
      <TurnFailureButton
        variant="primary"
        :class="{ 'min-h-11 flex-1': mobile }"
        :disabled="acting || !ready"
        :aria-busy="acting ? 'true' : undefined"
        data-testid="delegation-launch-start"
        @click="submit"
      >
        <Icon v-if="acting" icon="heroicons:arrow-path" class="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        {{ acting ? t('delegationCard.starting') : t('delegationCard.start') }}
      </TurnFailureButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import TurnFailureButton from '~/components/conversation/TurnFailureButton.vue';
import DelegationLaunchRow from '~/components/conversation/DelegationLaunchRow.vue';
import { peerModelSettings } from '~/services/delegationCard/peerModelSettings';
import type { ChatModelOption } from '~/composables/chat/useChatModelCatalog';
import { useLocalization } from '~/composables/useLocalization';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import { switchableChatOptions } from '~/services/runContinuation/nodeReadingCatalog';
import {
  cancelPendingRemoteStart, PENDING_START_POLL_MS, readPendingRemoteStart, readRemoteLaunchOptions, startPendingRemoteStart,
  type ChosenRemoteLaunch, type PendingRemoteStart, type PendingStartAction,
} from '~/services/delegationCard/pendingRemoteStarts';

const props = defineProps<{
  /** The delegate_task result's `pending_start_id`. */
  pendingStartId: string;
  /** The other node's name, from the same result (the title before the card is read). */
  node: string;
  /** The delegating agent's run: the card's held delegations are its. */
  agentRunId: string;
}>();
const { t } = useLocalization();
const mobile = isMobileRemoteAccessRuntime();
const titleId = `delegation-launch-title-${props.pendingStartId}`;

const start = ref<PendingRemoteStart | null>(null);
const loading = ref(true);
const options = ref<ChatModelOption[]>([]);
const optionsLoading = ref(false);
const optionsError = ref('');
const chosen = reactive<Record<string, ChosenRemoteLaunch | null>>({});
const acting = ref(false);
const refusal = ref('');
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let disposed = false;

const title = computed(() => {
  const current = start.value;
  const node = current?.node ?? props.node;
  if (!current) return t('delegationCard.title.waiting', { target: '…', node, count: 0 });
  switch (current.status) {
    case 'STARTED': return t('delegationCard.title.started', { target: current.target, node, run: current.startedRunId ?? '' });
    case 'CANCELLED': return t('delegationCard.title.cancelled', { target: current.target, node });
    case 'STARTING': return t('delegationCard.title.starting', { target: current.target, node });
    default: return t('delegationCard.title.waiting', { target: current.target, node, count: current.needsLaunch.length });
  }
});
const TITLE_ICONS: Record<PendingRemoteStart['status'], string> = {
  WAITING: 'heroicons:pause-circle-20-solid', STARTING: 'heroicons:arrow-path',
  STARTED: 'heroicons:check-circle-20-solid', CANCELLED: 'heroicons:x-circle-20-solid',
};
const titleIcon = computed(() => TITLE_ICONS[start.value?.status ?? 'WAITING']);

// One focused read per selected peer runtime, shared by all members of this card.
type SettingsRead = { schemas: ReturnType<typeof peerModelSettings>; error: string | null };
const settings = reactive(new Map<string, SettingsRead | null>());
const selections = computed(() => start.value?.status === 'WAITING'
  ? start.value.needsLaunch.map(need => chosen[need.address]) : []);
const runtimes = computed(() => [...new Set(selections.value.flatMap(choice => choice?.runtimeKind ? [choice.runtimeKind] : []))]);
const readSettings = async (runtime: string) => {
  settings.set(runtime, null);
  const { report, error } = await readRemoteLaunchOptions(props.pendingStartId, runtime);
  if (!disposed) settings.set(runtime, { schemas: report ? peerModelSettings(report, runtime) : new Map(), error });
};
watch(runtimes, (selected) => {
  for (const runtime of selected) if (!settings.has(runtime)) void readSettings(runtime);
});
const retrySettings = () => {
  for (const runtime of runtimes.value) if (settings.get(runtime)?.error) void readSettings(runtime);
};
const schemaFor = (choice?: ChosenRemoteLaunch | null) => choice && settings.get(choice.runtimeKind)?.schemas.get(choice.llmModelIdentifier);
const settingsError = computed(() => runtimes.value.map(runtime => settings.get(runtime)?.error).find(Boolean));
const settingsLoading = computed(() => runtimes.value.some(runtime => !settings.get(runtime)));
const unavailable = computed(() => selections.value.some(choice => choice?.llmModelIdentifier && !schemaFor(choice)));

/** Every agent has a model confirmed by the peer's focused report. */
const ready = computed(() => selections.value.length > 0 && selections.value.every(schemaFor));

/** Each agent starts preselected with the other node's proposal, when that node can run it now. */
const preselect = (current: PendingRemoteStart) => {
  for (const need of current.needsLaunch) {
    const selected = chosen[need.address];
    if (selected !== undefined) {
      // Keep edits for still-available models; never resubmit a choice the refreshed catalog dropped.
      if (selected && !options.value.some(option => option.runtimeKind === selected.runtimeKind
        && (!selected.llmModelIdentifier || option.llmModelIdentifier === selected.llmModelIdentifier))) chosen[need.address] = null;
      continue;
    }
    const suggestion = need.suggestion;
    const usable = suggestion && options.value.some((option) => option.runtimeKind === suggestion.runtimeKind
      && option.llmModelIdentifier === suggestion.llmModelIdentifier);
    chosen[need.address] = usable ? { address: need.address, runtimeKind: suggestion.runtimeKind,
      llmModelIdentifier: suggestion.llmModelIdentifier, llmConfig: suggestion.llmConfig } : null;
  }
};

/** The other node's options are read once the card waits (not stored: its runtimes change). */
const readOptions = async () => {
  if (optionsLoading.value || options.value.length) return;
  optionsLoading.value = true;
  const answer = await readRemoteLaunchOptions(props.pendingStartId);
  if (disposed) return;
  options.value = answer.report ? switchableChatOptions(answer.report, { runtimeKind: '', llmModelIdentifier: '' }) : [];
  optionsError.value = answer.report ? '' : answer.error ?? '';
  optionsLoading.value = false;
};

const show = async (current: PendingRemoteStart | null) => {
  // A refused Start (including on another screen) can mean the peer's catalog changed (W3).
  if (current?.status === 'WAITING' && current.lastError
      && (current.at !== start.value?.at || current.lastError !== start.value?.lastError)) {
    options.value = [];
    settings.clear();
  }
  start.value = current;
  if (current?.status === 'WAITING') {
    await readOptions();
    if (!disposed && options.value.length) preselect(current);
  }
};

const read = async () => {
  if (pollTimer) clearTimeout(pollTimer);
  pollTimer = null;
  const current = await readPendingRemoteStart(props.agentRunId, props.pendingStartId);
  if (disposed) return;
  if (!acting.value) await show(current);
  loading.value = false;
  // Another screen may act first: a waiting or starting card reads again until it ends.
  if (!disposed && current && (current.status === 'WAITING' || current.status === 'STARTING')) {
    pollTimer = setTimeout(() => { void read(); }, PENDING_START_POLL_MS);
  }
};

const settle = async (action: PendingStartAction) => {
  refusal.value = action.refusal ?? '';
  if (action.pendingStart) await show(action.pendingStart);
  acting.value = false;
  void read();
};
const submit = async () => {
  if (!start.value || !ready.value || acting.value) return;
  acting.value = true;
  refusal.value = '';
  const launches = start.value.needsLaunch.map((need) => chosen[need.address]!);
  await settle(await startPendingRemoteStart(props.pendingStartId, launches));
};
const cancel = async () => {
  if (!start.value || acting.value) return;
  acting.value = true;
  refusal.value = '';
  await settle(await cancelPendingRemoteStart(props.pendingStartId));
};

onMounted(() => { void read(); });
onBeforeUnmount(() => {
  disposed = true;
  if (pollTimer) clearTimeout(pollTimer);
});
</script>
