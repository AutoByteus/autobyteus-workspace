<template>
  <div class="my-2">
    <div
      class="rounded-lg border overflow-hidden transition-all duration-200"
      :class="[statusClasses, isNavigable ? 'cursor-pointer hover:bg-gray-50' : 'cursor-default']"
      :role="isNavigable ? 'button' : undefined"
      :tabindex="isNavigable ? 0 : undefined"
      @click="handleCardClick"
      @keydown.enter.prevent="handleCardClick"
      @keydown.space.prevent="handleCardClick"
    >
      <div class="flex items-center justify-between px-3 py-2 select-none">
        <div class="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
          <!-- Running shows as a spinner; every other status shows the Activity's icon and tone (one owner). -->
          <div v-if="status.isRunning" class="animate-spin h-5 w-5 border-[2.5px] border-blue-500 border-t-transparent rounded-full flex-shrink-0"></div>
          <Icon
            v-else
            :icon="status.icon"
            class="w-5 h-5 flex-shrink-0"
            :class="[TONE_ICON_CLASS[status.tone], isAwaiting ? 'animate-pulse' : '']"
            :data-testid="presentation.statusKey === 'interrupted' ? 'tool-call-status-stopped' : undefined"
          />

          <div class="min-w-0 flex flex-1 items-baseline gap-2 overflow-hidden">
            <span class="max-w-[12rem] truncate font-medium text-gray-700 text-sm">{{ presentation.toolName }}</span>
            <span
              v-if="contextSummary"
              data-test="tool-context-summary"
              class="min-w-0 flex-1 truncate text-xs text-gray-500"
              :class="summaryTextClasses"
              :title="contextSummaryTitle"
            >
              · {{ contextSummary }}
            </span>
          </div>
        </div>

        <div class="ml-3 flex flex-shrink-0 items-center gap-2">
          <template v-if="isAwaiting">
            <button
              @click.stop="deny"
              class="px-2 py-1 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded text-xs font-medium transition-colors"
              :disabled="isProcessing || activeContextStore.activeWorkspaceTarget?.access === 'read_only'"
            >
              {{ $t('workspace.components.conversation.ToolCallIndicator.deny') }}
            </button>
            <button
              @click.stop="approve"
              class="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-medium transition-colors"
              :disabled="isProcessing || activeContextStore.activeWorkspaceTarget?.access === 'read_only'"
            >
              {{ $t('workspace.components.conversation.ToolCallIndicator.approve') }}
            </button>
          </template>

          <button
            v-if="openComputerId"
            data-testid="tool-card-open-computer"
            class="px-2 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-xs font-medium transition-colors"
            :aria-label="$t('workspace.components.conversation.ToolCallIndicator.open_computer')"
            @click.stop="openComputerFromCard"
            @keydown.enter.stop
            @keydown.space.stop
          >
            {{ $t('workspace.components.conversation.ToolCallIndicator.open') }}
          </button>

          <Icon
            v-if="!isAwaiting"
            icon="heroicons:chevron-right"
            class="w-4 h-4 text-gray-400"
            aria-hidden="true"
          />
        </div>
      </div>

    </div>
    <DelegatedLaunchList v-if="presentation.launches" :key="presentation.invocationId" :launches="presentation.launches" />
  </div>
</template>

<script setup lang="ts">
import DelegatedLaunchList from './DelegatedLaunchList.vue';
import { computed, ref } from 'vue';
import { Icon } from '@iconify/vue';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useRightSideTabs } from '~/composables/useRightSideTabs';
import { useComputerFocus } from '~/composables/useComputerFocus';
import { useMobileNavigation } from '~/composables/mobile/useMobileNavigation';
import { useRemoteRun } from '~/composables/remoteRuns/useRemoteRun';
import { useWorkspaceToolReveal } from '~/composables/layout/useWorkspaceToolReveal';
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import type { ToolCardPresentation, ToolCardStatusPresentationKey } from '~/utils/toolCardPresentation';
import { toolActivityStatusPresentation, type ToolActivityTone } from '~/utils/activity/toolActivityPresentation';
import type { ToolInvocationStatus } from '~/types/segments';

const props = defineProps<{
  presentation: ToolCardPresentation;
}>();

const activeContextStore = useActiveContextStore();
const { setActiveTab } = useRightSideTabs();
const activityStore = useAgentActivityStore();
const { openComputer } = useComputerFocus();
// Taken in setup: the shell's reveal (it opens a hidden right panel) is injected.
const revealTool = useWorkspaceToolReveal();
/**
 * Open computer (autobyteus-739): on the desktop in the Computers tab, on the phone in its viewer (autobyteus-996). The
 * phone does not offer it for a run on another node, whose computers are not on this one.
 */
const phone = isMobileRemoteAccessRuntime();
// Taken in setup: the phone's navigation reads the route through `inject`.
const phoneNavigation = phone ? useMobileNavigation() : null;
const remoteRun = phone ? useRemoteRun(() => activeContextStore.activeWorkspaceTarget?.context?.state?.runId) : null;
const openComputerId = computed(() => (props.presentation.action?.kind === 'open-computer' && !remoteRun?.value
  ? props.presentation.action.computerId
  : null));
const openComputerFromCard = () => {
  const computerId = openComputerId.value;
  if (!computerId) return;
  if (phoneNavigation) void phoneNavigation.openComputer(computerId);
  else void openComputer(computerId, (tab) => (revealTool ? revealTool(tab) : setActiveTab(tab)));
};

/** The status a card key stands for; its icon and tone come from the Activity's presentation (one owner). */
const CARD_STATUS: Record<ToolCardStatusPresentationKey, ToolInvocationStatus> = {
  running: 'executing',
  success: 'success',
  error: 'error',
  approved: 'approved',
  'awaiting-approval': 'awaiting-approval',
  denied: 'denied',
  interrupted: 'interrupted',
  default: 'parsed',
};
/** The card's colour for each tone. */
const TONE_ICON_CLASS: Record<ToolActivityTone, string> = {
  green: 'text-green-500',
  red: 'text-red-500',
  cyan: 'text-cyan-500',
  slate: 'text-slate-500',
  blue: 'text-blue-500',
  amber: 'text-amber-500',
  gray: 'text-gray-400',
  neutral: 'text-gray-500',
};
const status = computed(() => toolActivityStatusPresentation(CARD_STATUS[props.presentation.statusKey]));

const isProcessing = ref(false);
const isAwaiting = computed(() => props.presentation.statusKey === 'awaiting-approval');
const isNavigable = computed(() => !isAwaiting.value);

const statusClasses = computed(() => {
  switch (props.presentation.statusKey) {
    case 'running':
      return 'bg-white border-gray-200';
    case 'success':
      return 'bg-white border-gray-200';
    case 'error':
      return 'bg-white border-red-200';
    case 'approved':
      return 'bg-white border-cyan-200';
    case 'awaiting-approval':
      return 'bg-white border-amber-200';
    case 'denied':
      return 'bg-white border-gray-200 opacity-75';
    case 'interrupted':
    default:
      return 'bg-white border-gray-200';
  }
});

const contextSummary = computed(() => props.presentation.summary?.text ?? '');
const contextSummaryTitle = computed(() => props.presentation.summary?.title ?? '');
const summaryTextClasses = computed(() => (
  props.presentation.summary?.kind === 'command' || props.presentation.summary?.kind === 'file'
    ? 'font-mono'
    : ''
));

const approve = async () => {
  if (isProcessing.value) return;
  isProcessing.value = true;
  try {
    await activeContextStore.postToolExecutionApproval(
      props.presentation.invocationId,
      true,
      null,
      props.presentation.approvalTarget,
    );
  } finally {
    isProcessing.value = false;
  }
};

const deny = async () => {
  if (isProcessing.value) return;
  isProcessing.value = true;
  try {
    await activeContextStore.postToolExecutionApproval(
      props.presentation.invocationId,
      false,
      'User denied via inline chat.',
      props.presentation.approvalTarget,
    );
  } finally {
    isProcessing.value = false;
  }
};

const goToActivity = () => {
  setActiveTab('progress');
  const agentRunId = activeContextStore.activeAgentContext?.state.runId;
  if (agentRunId) {
    activityStore.setHighlightedActivity(agentRunId, props.presentation.invocationId);
  }
};

const handleCardClick = () => {
  if (isNavigable.value) {
    if (phoneNavigation) void phoneNavigation.openCallDetails(props.presentation.invocationId);
    else goToActivity();
  }
};
</script>

<style scoped>
div {
  -webkit-font-smoothing: antialiased;
}
</style>
