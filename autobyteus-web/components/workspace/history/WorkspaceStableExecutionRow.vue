<template>
  <div
    class="workspace-team-execution-row relative flex min-h-7 w-full cursor-pointer items-center rounded-md text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    :class="rowClasses"
    :style="rowStyle"
    :data-test="`workspace-team-member-${row.teamRunId}-${row.memberAddress}`"
    data-row-kind="stable_member"
    :data-node-kind="row.memberKind"
    :data-tree-depth="row.depth"
    :data-team-run-id="row.teamRunId"
    :data-member-address="row.memberAddress"
    :aria-current="isSelected ? 'true' : undefined"
    :aria-selected="isSelected"
    :aria-busy="inspectionAttempt?.state === 'loading' ? 'true' : undefined"
    :aria-level="row.depth + 1"
    :aria-expanded="hasChildren ? expanded : undefined"
    :aria-label="accessibleLabel"
    :title="identityLabel"
    role="treeitem"
    tabindex="0"
    @click="$emit('activate', row)"
    @keydown.enter="$emit('activate', row)"
    @keydown.space.prevent="$emit('activate', row)"
  >
    <WorkspaceHierarchyBranches
      :depth="row.depth"
      :continuing-ancestor-depths="continuingAncestorDepths"
      :has-following-sibling="hasFollowingSibling"
    />

    <button
      v-if="hasChildren"
      type="button"
      class="ml-2 mr-1 inline-flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      data-test="workspace-team-member-disclosure"
      :data-team-run-id="row.teamRunId"
      :data-member-address="row.memberAddress"
      :aria-expanded="expanded"
      :aria-label="disclosureLabel"
      :title="disclosureLabel"
      @click.stop="$emit('toggle', row)"
      @keydown.enter.stop
      @keydown.space.stop
    >
      <Icon
        icon="heroicons:chevron-down-20-solid"
        class="h-3.5 w-3.5 transition-transform"
        :class="expanded ? 'rotate-0' : '-rotate-90'"
        aria-hidden="true"
      />
    </button>
    <span
      v-else
      class="ml-2 mr-1 h-3.5 w-3.5 flex-shrink-0"
      aria-hidden="true"
    />

    <div class="flex min-w-0 flex-1 items-center justify-between py-1 pr-2">
      <div class="flex min-w-0 flex-1 items-center">
        <span class="member-status inline-flex flex-shrink-0 items-center">
          <StatusDot class="mr-1.5" :status="displayedRunStatus(row.row.currentStatus, row.row.lastTurnFailed)" :background-tasks-running="backgroundTasksRunning" />
        </span>
        <!-- Its definition's picture (autobyteus-669 W-5), by the server tree's definition; else its initials. -->
        <DefinitionAvatar
          class="mr-1.5 h-4 w-4 rounded-full bg-gray-200 text-[0.5625rem] font-semibold text-gray-600"
          data-test="workspace-team-member-avatar"
          :kind="row.memberKind === 'agent_team' ? 'team' : 'agent'"
          :name="avatars.getTeamMemberDisplayName(row.row)"
          :avatar-url="definitionAvatars.avatarOf(row.memberKind === 'agent_team' ? 'team' : 'agent', row.definitionId)"
        >
          <template #fallback><span>{{ avatars.getTeamMemberInitials(row.row) }}</span></template>
        </DefinitionAvatar>
        <span class="flex min-w-0 flex-1 items-center"><span class="truncate">{{ displayName }}</span><WaitingMark :waiting="hand" /></span>
        <span
          v-if="row.leaving"
          class="ml-1.5 flex-shrink-0 rounded bg-amber-50 px-1 text-[0.6875rem] font-medium leading-4 text-amber-700"
          data-test="workspace-member-leaving"
          :title="t('workspace.history.hierarchy.leaving_title')"
        >{{ t('workspace.history.hierarchy.leaving') }}</span>
      </div>

      <span
        v-if="inspectionAttempt?.state === 'loading'"
        class="member-age ml-2 flex-shrink-0 text-xs font-medium text-indigo-700"
        role="status"
      >{{ t('workspace.task_monitor.loading') }}</span>
      <span
        v-else-if="inspectionAttempt?.state === 'error'"
        class="member-age ml-2 flex flex-shrink-0 items-center gap-1 text-xs font-medium text-red-700"
        role="alert"
      >
        <span>{{ t('workspace.task_monitor.load_error') }}</span>
        <button
          type="button"
          class="rounded px-1 py-0.5 underline focus:outline-none focus-visible:ring-1 focus-visible:ring-red-500"
          :aria-label="t('workspace.task_monitor.retry_accessible')"
          @click.stop="$emit('activate', row)"
        >{{ t('workspace.task_monitor.retry') }}</button>
      </span>
      <span v-else class="member-age ml-2 flex-shrink-0 text-xs text-gray-400">
        {{ age }}
      </span>
    </div>
    <span
      class="hierarchy-identity-tooltip pointer-events-none absolute left-2 right-2 top-full z-50 hidden break-words rounded-md bg-slate-900 px-2 py-1.5 text-left text-[0.6875rem] font-medium leading-4 text-white shadow-lg"
      role="tooltip"
    >{{ identityLabel }}</span>
  </div>
</template>

<script setup lang="ts">
import WaitingMark from '~/components/workspace/common/WaitingMark.vue';
import { useWaitingMarks } from '~/composables/userActionRequests/useWaitingMarks';
import { displayedRunStatus } from '~/utils/runStatusDisplay';
import { computed } from 'vue';
import { Icon } from '@iconify/vue';
import WorkspaceHierarchyBranches from '~/components/workspace/history/WorkspaceHierarchyBranches.vue';
import StatusDot from '~/components/workspace/common/StatusDot.vue';
import { useLocalization } from '~/composables/useLocalization';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { WorkspaceHistoryAvatarBindings } from '~/components/workspace/history/workspaceHistorySectionContracts';
import type { RunHistoryStableExecutionRow } from '~/stores/runHistoryTypes';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useRunStatusStore } from '~/stores/runStatusStore';
import { agentActivityLabel } from '~/utils/agentActivityPresentation';
import DefinitionAvatar from '~/components/common/DefinitionAvatar.vue';
import { useDefinitionAvatarStore } from '~/stores/definitionAvatarStore';

const { handAt } = useWaitingMarks();

const definitionAvatars = useDefinitionAvatarStore();

const props = defineProps<{
  row: RunHistoryStableExecutionRow;
  avatars: WorkspaceHistoryAvatarBindings;
  age: string;
  isSelected: boolean;
  hasChildren: boolean;
  expanded: boolean;
  continuingAncestorDepths: number[];
  hasFollowingSibling: boolean;
}>();

defineEmits<{
  (e: 'activate', row: RunHistoryStableExecutionRow): void;
  (e: 'toggle', row: RunHistoryStableExecutionRow): void;
}>();

const { t } = useLocalization();
const runHistoryStore = useRunHistoryStore();
const inspectionAttempt = computed(() => props.row.agentRunId
  ? runHistoryStore.getTeamMemberInspectionAttempt(props.row.teamRunId, props.row.agentRunId)
  : null);

const displayName = computed(() =>
  props.row.displayName || props.avatars.getTeamMemberDisplayName(props.row.row));

// A stable row is a configured member of the root Team; Teams are flat, so it is an Agent.
const roleLabel = computed(() => t('workspace.history.hierarchy.role.agent'));

const status = computed(() => props.row.row.currentStatus ?? AgentStatus.Offline);

/** The member's running background tasks, as its node answers them (autobyteus-448). */
const runStatus = useRunStatusStore();
const backgroundTasksRunning = computed(() => props.row.agentRunId ? runStatus.backgroundTasksOf(props.row.agentRunId) : 0);
const statusLabel = computed(() => agentActivityLabel({ status: status.value, backgroundTasksRunning: backgroundTasksRunning.value },
  t, () => t(`workspace.history.hierarchy.status.${status.value}`)));

const identityLabel = computed(() => t('workspace.history.hierarchy.identity', {
  role: roleLabel.value,
  name: displayName.value,
  address: props.row.memberAddress,
}));

/** the hand: this row's agent waits for the user, or the row is folded over one that does. */
const hand = computed(() => handAt(props.row.agentRunId, props.hasChildren && !props.expanded));
const accessibleLabel = computed(() => t('workspace.history.hierarchy.tree_item', {
  role: roleLabel.value,
  name: displayName.value,
  address: props.row.memberAddress,
  level: props.row.depth + 1,
  status: hand.value ? `${statusLabel.value}, ${t('userRequest.waiting')}` : statusLabel.value,
}));

const disclosureLabel = computed(() => t(
  props.expanded
    ? 'workspace.history.hierarchy.collapse'
    : 'workspace.history.hierarchy.expand',
  { name: displayName.value },
));

const rowStyle = computed(() => ({
  paddingLeft: `calc((${props.row.depth} + 1) * 0.875rem)`,
}));

const rowClasses = computed(() => ({
  'is-selected text-indigo-900': props.isSelected,
  'text-gray-600 hover:bg-gray-50': !props.isSelected,
}));
</script>

<style scoped>
.workspace-team-execution-row {
  isolation: isolate;
}

.workspace-team-execution-row > :not(.hierarchy-identity-tooltip):not(.hierarchy-branches) {
  position: relative;
  z-index: 2;
}

.workspace-team-execution-row.is-selected {
  border-radius: 0;
  background-color: #eef2ff;
  box-shadow: inset 2px 0 #6366f1;
}

.workspace-team-execution-row:focus-visible > .hierarchy-identity-tooltip {
  display: block;
}

.workspace-team-execution-row:focus-visible {
  z-index: 60;
}

@container workspace-history-panel (max-width: 320px) {
  .member-age {
    max-width: 0;
    margin-left: 0;
    overflow: hidden;
    opacity: 0;
    transition: max-width 120ms ease, opacity 120ms ease, margin 120ms ease;
  }

  .workspace-team-execution-row:hover .member-age,
  .workspace-team-execution-row:focus-visible .member-age,
  .workspace-team-execution-row:focus-within .member-age {
    max-width: 4rem;
    margin-left: 0.5rem;
    opacity: 1;
  }
}

@container workspace-history-panel (max-width: 280px) {
  .workspace-team-execution-row[data-tree-depth='2'] .member-status {
    max-width: 0;
    margin: 0;
    overflow: hidden;
    opacity: 0;
    transition: max-width 120ms ease, opacity 120ms ease, margin 120ms ease;
  }

  .workspace-team-execution-row[data-tree-depth='2']:hover .member-status,
  .workspace-team-execution-row[data-tree-depth='2']:focus .member-status,
  .workspace-team-execution-row[data-tree-depth='2']:focus-within .member-status {
    max-width: 2rem;
    margin-right: 0.375rem;
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .workspace-team-execution-row,
  .workspace-team-execution-row * {
    transition-duration: 0.01ms !important;
  }
}
</style>
