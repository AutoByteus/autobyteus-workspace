<template>
  <section class="fixed inset-0 z-10 flex h-[100dvh] flex-col bg-white text-slate-900" data-testid="mobile-run-screen" data-state="open">
    <header class="relative flex h-14 flex-shrink-0 items-center border-b border-slate-200 bg-white pl-1 pr-1">
      <button type="button" class="relative flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-slate-600 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" v-if="!split" :aria-label="backLabel" data-testid="mobile-run-back" @click="$emit('back')">
        <Icon icon="heroicons:arrow-left-20-solid" class="h-6 w-6" aria-hidden="true" />
        <WaitingBadge v-if="anotherWaits" place="right-1 top-1.5" />
      </button>
      <div class="flex h-12 min-w-0 flex-1 items-center gap-2 px-2" data-testid="mobile-run-title">
        <span class="h-2.5 w-2.5 flex-shrink-0 rounded-full" :class="dotClass" aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-base font-semibold leading-5" data-testid="mobile-run-name">{{ displayName }}</span>
          <span class="flex min-w-0 items-center gap-1.5">
            <RemoteNodeChip v-if="remote" :node-name="remote.nodeName" />
            <span class="min-w-0 truncate text-xs leading-4 text-slate-500" data-testid="mobile-run-subtitle">{{ subtitle }}</span>
          </span>
        </span>
      </div>
      <MobileRunMenu :show-messages="showMessages" :show-computers="showComputers" @open-view="$emit('open-view', $event)" />
    </header>

    <WorkspaceRecoveryNotice v-if="recoveryNotice" class="flex-shrink-0" :message="recoveryNotice" data-testid="mobile-run-recovery-notice" />
    <div v-if="unreachable" class="min-h-0 flex-1 overflow-y-auto" data-testid="mobile-run-unreachable">
      <RemoteRunNotice :node-name="remote?.nodeName ?? ''" @retry="remoteView.retry()" />
    </div>
    <!-- The conversation's root clips (`overflow: clip`), so it is no scroll container: focusing the composer cannot
         scroll it, and with the keyboard open the bar stays at the top and the composer sits right above the keyboard
         (CRR-006 F-10; an `overflow: hidden` box can still be scrolled by focus, and kept that scroll after the resize). -->
    <AgentEventMonitor
      v-else
      :read-only="readOnly"
      :conversation="target.context.state.conversation"
      :run-id="target.context.state.runId"
      :agent-name="displayName"
      :agent-avatar-url="target.context.config.agentAvatarUrl || null"
      :inter-agent-sender-name-by-id="senderNameByAgentRunId"
      :presentation-revision="target.context.state.eventMonitorPresentationRevision"
      :history-context="target.context"
      :browse-subject="target.browse"
      :composer-placeholder="remoteView.composerPlaceholder(null)"
      class="min-h-0 flex-1 !overflow-clip"
      data-testid="mobile-run-conversation"
    />
    <MobileActivityDetail v-if="navigation.openCallId.value" :run-id="target.context.state.runId"
      :activity-id="navigation.openCallId.value" @back="navigation.back()" />
  </section>
</template>

<script setup lang="ts">
import { displayedRunStatus } from '~/utils/runStatusDisplay';
import { computed } from 'vue';
import { Icon } from '@iconify/vue';
import { useKeyboardResizesContent } from '~/composables/mobile/useKeyboardResizesContent';
import { useMobileSplitLayout } from '~/composables/mobile/useMobileSplitLayout';
import AgentEventMonitor from '~/components/workspace/agent/AgentEventMonitor.vue';
import WaitingBadge from '~/components/workspace/common/WaitingBadge.vue';
import { useWaitingMarks } from '~/composables/userActionRequests/useWaitingMarks';
import RemoteNodeChip from '~/components/workspace/remote/RemoteNodeChip.vue';
import RemoteRunNotice from '~/components/workspace/remote/RemoteRunNotice.vue';
import MobileRunMenu from '~/components/mobile/runScreen/MobileRunMenu.vue';
import WorkspaceRecoveryNotice from '~/components/workspace/common/WorkspaceRecoveryNotice.vue';
import { useTeamStreamRecoveryStore } from '~/stores/teamStreamRecoveryStore';
import { useAgentRunStreamReachabilityStore } from '~/stores/agentRunStreamReachabilityStore';
import MobileActivityDetail from '~/components/mobile/views/MobileActivityDetail.vue';
import { useMobileNavigation, type MobileView } from '~/composables/mobile/useMobileNavigation';
import { useTargetConversation } from '~/composables/workspace/useTargetConversation';
import type { ActiveAgentWorkspaceTarget } from '~/types/workspace/activeAgentWorkspaceTarget';
import { useLocalization } from '~/composables/useLocalization';
import { mobileRunSubjectLine } from '~/utils/mobile/mobileRunSubjectLine';

const props = defineProps<{ target: ActiveAgentWorkspaceTarget; parentName: string | null }>();
defineEmits<{ (event: 'back'): void; (event: 'open-view', view: MobileView): void }>();
/** iPad landscape (autobyteus-279): the list is beside the run, so the run has no ←. */
const navigation = useMobileNavigation();
useKeyboardResizesContent();
const split = useMobileSplitLayout();

const { displayName, readOnly, senderNameByAgentRunId, remoteView } = useTargetConversation(() => props.target);
const { t } = useLocalization();
const remote = remoteView.remote;
const unreachable = remoteView.unreachable;

/** The run's own stream lost its node and could not reconnect (autobyteus-738 D-2): the bar says so, the body stays. */
const reachability = useAgentRunStreamReachabilityStore();
const subjectLine = computed(() => mobileRunSubjectLine({
  status: displayedRunStatus(props.target.context.state.currentStatus, props.target.context.state.lastTurnFailed),
  backgroundTasksRunning: props.target.context.state.backgroundTasksRunning,
  unreachable: unreachable.value || reachability.isNotReachable(props.target.context.state.runId), parentName: props.parentName, t,
}));
const dotClass = computed(() => subjectLine.value.dotClass);
/** A Team member's stream that keeps failing to recover says so, as on the desktop (autobyteus-541 D-A5). */
const recoveryStates = useTeamStreamRecoveryStore();
const recoveryNotice = computed(() => props.target.kind === 'standalone_team_member'
  && recoveryStates.stateOf(props.target.team.rootRunId) === 'exhausted'
  ? t('workspace.team.recovery.exhausted') : null);
const subtitle = computed(() => subjectLine.value.subtitle);
/** the way back carries the hand while another agent waits. */
const { anyWaits } = useWaitingMarks();
const anotherWaits = computed(() => anyWaits(props.target.context.state.runId));
const backLabel = computed(() => [t('userRequest.backToRuns'), anotherWaits.value && t('userRequest.waiting')].filter(Boolean).join('. '));

/**
 * Messages for every target with a messages view, as the desktop's tab (autobyteus-565 DEC-001): a Team's or an Org's
 * member, and a standalone run (every message its agent sent or received) or a run it delegated.
 */
const showMessages = computed(() => 'collaborationMessages' in props.target);

/** Computers, for every run on the paired node: a remote run's computers are on another node (DEC-S3-2). */
const showComputers = computed(() => !remote.value);
</script>
