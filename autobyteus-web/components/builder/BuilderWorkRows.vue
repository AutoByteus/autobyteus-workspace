<template>
  <!-- His conversations with the Agent Builder, under its menu row (autobyteus-927): an agent's with its dot; a team's with
       an arrow as well, and its members below it while it is unfolded. -->
  <ul v-if="rows.length" class="builder-rows" data-test="builder-work-rows" :aria-label="t('agentBuilder.rows.aria')">
    <li v-for="row in rows" :key="row.entry.key" class="mt-px first:mt-0.5" data-test="builder-work" :data-run-id="row.entry.runId">
      <div class="group relative">
        <button
          type="button"
          class="flex w-full min-w-0 items-center gap-2 rounded-md py-1.5 pl-3 pr-2 text-left text-[0.8125rem] leading-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          :class="row.selected ? `font-semibold text-gray-900 ${row.unfolded ? 'hover:bg-gray-100' : 'bg-gray-100'}` : 'text-gray-700 hover:bg-gray-100'"
          :aria-current="row.selected ? 'page' : undefined"
          :title="row.label"
          data-test="builder-work-row"
          @click="open(row.entry)"
        >
          <span class="flex h-4 w-4 shrink-0 items-center justify-center">
            <TeamAggregateStatusDot v-if="row.entry.kind === 'team'" :status="teamRunStatus(row.entry.team)" :background-tasks-running="teamRunBackgroundTasks(row.entry.team)" />
            <StatusDot v-else-if="row.entry.kind === 'agent'" :status="displayedRunStatus(row.entry.run.currentStatus, row.entry.run.lastTurnFailed)" :background-tasks-running="agentRunBackgroundTasks(row.entry.runId)" />
          </span>
          <span class="min-w-0 flex-1 truncate" data-test="builder-work-name">{{ row.label }}</span>
          <WaitingMark :waiting="handAt(row.entry.runId, row.entry.kind === 'team' && !row.unfolded)" />
          <!-- The bin takes the place of the age under the pointer, as in the app's run rows. -->
          <span class="min-w-6 shrink-0 text-right text-xs font-normal tabular-nums text-gray-400 group-hover:invisible group-has-[button:focus-visible]:invisible [@media(hover:none)]:invisible" data-test="builder-work-age">{{ relative(row.entry.lastActivityAt) }}</span>
        </button>
        <!-- The arrow folds or unfolds the members, and does nothing else. -->
        <button
          v-if="row.entry.kind === 'team'"
          type="button"
          class="absolute inset-y-0 left-0 inline-flex w-4 items-center justify-center rounded text-gray-400 transition-colors hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          :aria-expanded="row.unfolded"
          :aria-label="arrowLabel(row)"
          :title="arrowLabel(row)"
          data-test="builder-work-arrow"
          @click="disclosure.toggleTeam(row.entry.runId)"
        ><Icon icon="heroicons:chevron-down-20-solid" class="h-3.5 w-3.5 transition-transform motion-reduce:transition-none" :class="row.unfolded ? 'rotate-0' : '-rotate-90'" aria-hidden="true" /></button>
        <button
          type="button"
          class="absolute right-1.5 top-1/2 inline-flex -translate-y-1/2 rounded-md p-1 text-gray-400 opacity-0 transition-colors hover:bg-gray-200 hover:text-gray-700 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-indigo-500 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          :title="t('agentBuilder.delete.action')"
          :aria-label="t('agentBuilder.delete.actionFor', { title: row.label })"
          data-test="builder-work-delete"
          @click="deletion.ask(row.entry)"
        ><Icon icon="heroicons:trash-20-solid" class="h-3.5 w-3.5" aria-hidden="true" /></button>
      </div>
      <WorkspaceTeamExecutionTree
        v-if="row.entry.kind === 'team' && row.unfolded"
        :team="row.entry.team"
        :tree-label="row.label"
        :avatars="avatars"
        :is-team-selected="row.selected"
        :is-row-expanded="(rowKey: string) => disclosure.isRowExpanded(row.entry.runId, rowKey)"
        :format-relative-time="relative"
        @select="(member) => openMember(row.entry.runId, member)"
        @toggle="(member) => disclosure.toggleTeamMember(row.entry.runId, member.rowKey)"
        @open-run="openTeamRun(row.entry)"
      />
    </li>
    <li v-if="hasEarlier" class="mt-px">
      <button type="button" class="flex w-full items-center rounded-md py-1.5 pl-9 pr-3 text-left text-[0.8125rem] leading-5 text-gray-500 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500" data-test="builder-work-earlier" @click="earlierShown = true">{{ t('agentBuilder.rows.earlier') }}</button>
    </li>
  </ul>
  <BuilderDeleteDialog v-if="deletion.asked.value" :still-works="isWorking(deletion.asked.value)" @close="deletion.cancel()" @confirm="deletion.confirm()" />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import BuilderDeleteDialog from '~/components/builder/BuilderDeleteDialog.vue'
import StatusDot from '~/components/workspace/common/StatusDot.vue'
import WaitingMark from '~/components/workspace/common/WaitingMark.vue'
import TeamAggregateStatusDot from '~/components/workspace/history/TeamAggregateStatusDot.vue'
import WorkspaceTeamExecutionTree from '~/components/workspace/history/WorkspaceTeamExecutionTree.vue'
import { formatRunLabel, formatTeamRunLabel } from '~/components/workspace/history/workspaceHistoryRunLabels'
import { agentRunBackgroundTasks, teamRunBackgroundTasks, teamRunStatus } from '~/components/workspace/history/workspaceHistoryTeamBranchStatus'
import { useBuilderConversationDeletion } from '~/composables/builder/useBuilderConversationDeletion'
import { useWaitingMarks } from '~/composables/userActionRequests/useWaitingMarks'
import { useHeldRunStates } from '~/composables/useHeldRunStates'
import { useLocalization } from '~/composables/useLocalization'
import { teamRowFocusOf } from '~/composables/useRunOpening'
import { useRunHistoryAvatarState } from '~/composables/useRunHistoryAvatarState'
import { useRunListDisclosure } from '~/composables/useRunListDisclosure'
import { useShellPrimaryNavigation } from '~/composables/useShellPrimaryNavigation'
import { useToasts } from '~/composables/useToasts'
import { useWorkspaceHistorySelectionActions } from '~/composables/useWorkspaceHistorySelectionActions'
import { useAgentBuilderRunListStore } from '~/stores/agentBuilderRunListStore'
import { useAgentSelectionStore } from '~/stores/agentSelectionStore'
import { useRunHistoryStore } from '~/stores/runHistoryStore'
import type { RunHistoryTeamExecutionRow } from '~/stores/runHistoryTypes'
import { displayedRunStatus } from '~/utils/runStatusDisplay'
import type { RunListEntry } from '~/utils/runListProjection'

const emit = defineEmits<{ (event: 'run-selected', payload: { type: 'agent' | 'team'; runId: string }): void }>()

const { t } = useLocalization()
const { addToast } = useToasts()
const route = useRoute()
const router = useRouter()
const runHistoryStore = useRunHistoryStore()
const selectionStore = useAgentSelectionStore()
const list = useAgentBuilderRunListStore()
const { handAt } = useWaitingMarks()
const { agentBuilderRunId } = useShellPrimaryNavigation()
const avatars = useRunHistoryAvatarState()

const disclosure = useRunListDisclosure({ runHistoryStore, runListStore: list, selectionStore })
const selection = useWorkspaceHistorySelectionActions({
  runHistoryStore,
  selectionStore,
  setTeamExpanded: disclosure.setTeamExpanded,
  toggleTeam: disclosure.toggleTeam,
  expandTeamMemberAncestors: (_workspaceId, teamRunId, agentRunId) => disclosure.expandTeamMemberAncestors(teamRunId, agentRunId),
  emitRunSelected: (payload) => emit('run-selected', payload),
  presentTeamStreamRecoveryFeedback: (feedback) => addToast(t(feedback === 'wait'
    ? 'workspace.components.workspace.history.RunSectionPanel.stream_recovery_wait'
    : 'workspace.components.workspace.history.RunSectionPanel.stream_recovery_retry'), 'info'),
})
const deletion = useBuilderConversationDeletion({
  isOpen: (runId) => agentBuilderRunId.value === runId,
  leave: () => router.push('/agent-builder'),
})
const { isWorking } = list

// Ages move on every minute, and with them which rows are of the last day.
const minute = ref(0)
let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => { timer = setInterval(() => { minute.value += 1 }, 60_000) })
onBeforeUnmount(() => { if (timer !== null) clearInterval(timer) })
const now = computed(() => { void minute.value; return Date.now() })
const relative = (isoTime: string): string => { void minute.value; return runHistoryStore.formatRelativeTime(isoTime) }

const inPlace = computed(() => route.path.startsWith('/agent-builder') || agentBuilderRunId.value !== null)
const earlierShown = ref(false)
const standing = computed(() => list.standing({
  inPlace: inPlace.value, openRunId: agentBuilderRunId.value, earlierShown: earlierShown.value, now: now.value,
}))
const hasEarlier = computed(() => inPlace.value && standing.value.length < list.entries.length)

const rows = computed(() => standing.value.map((entry) => ({
  entry,
  label: entry.kind === 'team' ? formatTeamRunLabel(entry.team) : entry.kind === 'agent' ? formatRunLabel(entry.run.summary) : entry.name,
  unfolded: entry.kind === 'team' && disclosure.isTeamExpanded(entry.runId),
  selected: agentBuilderRunId.value === entry.runId,
})))

// A row's state comes from its node while it can change or is shown (SR-086 G-A4, autobyteus-688 C-8).
useHeldRunStates(() => {
  const shown = new Set(standing.value.map((entry) => entry.runId))
  return list.entries.filter((entry) => entry.isActive || shown.has(entry.runId))
    .map((entry) => ({ kind: entry.kind === 'team' ? 'agent_team' as const : 'agent' as const, runId: entry.runId }))
})

const arrowLabel = (row: { label: string; unfolded: boolean }): string =>
  t(row.unfolded ? 'workspace.history.hierarchy.collapse' : 'workspace.history.hierarchy.expand', { name: row.label })

/** A team's row opens it, and the open one's folds and unfolds, as in the app's run lists. */
const open = (entry: RunListEntry) => {
  if (entry.kind === 'agent') return selection.onOpenAgentRun(entry.run)
  if (entry.kind === 'team') return selection.onSelectTeam(entry.team)
}
const openTeamRun = (entry: RunListEntry) => { if (entry.kind === 'team') void selection.onOpenTeamRun(entry.team) }
const openMember = (teamRunId: string, member: RunHistoryTeamExecutionRow) => {
  const focus = teamRowFocusOf(teamRunId, member)
  if (focus) void selection.onSelectTeamMember(focus)
}
</script>

<style scoped>
/* A member's age shows under the pointer only, as in the app's narrow run list. */
.builder-rows { container: workspace-history-panel / inline-size; }
</style>
