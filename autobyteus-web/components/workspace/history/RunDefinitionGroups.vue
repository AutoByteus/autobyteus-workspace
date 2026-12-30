<template>
  <!-- The definition groups of one section (a workspace's or a Project's): agent groups, then Teams, then Orgs, with their
       runs and delegated rows. The section owns its own row, expansion key and empty/loading states. Several root
       nodes, so the section's spacing applies to the groups as before. -->
  <div
    v-for="agentNode in node.agents"
    :key="agentNode.agentDefinitionId"
    class="rounded-md"
  >
    <div
      class="group/agent-header flex items-center justify-between rounded-md px-2 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-50"
    >
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center text-left"
        data-test="workspace-agent-row"
        :data-workspace-root="node.workspaceRootPath"
        :data-agent-definition-id="agentNode.agentDefinitionId"
        :aria-expanded="state.isAgentExpanded(workspacePresentationId, agentNode.agentDefinitionId)"
        @click="state.toggleAgent(workspacePresentationId, agentNode.agentDefinitionId)"
      >
        <Icon
          icon="heroicons:chevron-down-20-solid"
          class="mr-1 h-3.5 w-3.5 text-gray-400 transition-transform"
          :class="state.isAgentExpanded(workspacePresentationId, agentNode.agentDefinitionId) ? 'rotate-0' : '-rotate-90'"
        />
        <DefinitionAvatar
          class="mr-1.5 h-5 w-5 rounded-full bg-gray-200 text-[0.625rem] font-semibold text-gray-600"
          kind="agent"
          :name="agentNode.agentName"
          :avatar-url="definitionAvatars.avatarOf('agent', agentNode.agentDefinitionId)"
          :initials="avatars.getAgentInitials(agentNode.agentName)"
        />
        <span class="truncate font-medium">{{ agentNode.agentName }}</span>
        <span class="ml-1 text-xs text-gray-400">({{ agentNode.runs.length }})</span>
        <WaitingMark :waiting="!state.isAgentExpanded(workspacePresentationId, agentNode.agentDefinitionId) && anyOf(agentNode.runs.map((run) => run.runId))" />
      </button>

      <div class="ml-2 flex flex-shrink-0 items-center gap-1">
      <button
        v-if="actions.onArchiveAgentGroup && canArchiveAgentGroup(agentNode)"
        type="button"
        :data-test="`workspace-agent-group-archive-${agentNode.agentDefinitionId}`"
        class="inline-flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-amber-50 hover:text-amber-600 focus:opacity-100 md:opacity-0 md:group-hover/agent-header:opacity-100 md:group-focus-within/agent-header:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
        :title="$t('workspace.history.groupArchive.archiveAll')"
        :aria-label="$t('workspace.history.groupArchive.archiveAll')"
        :disabled="isGroupArchiving(agentGroupArchiveKey(node.workspaceRootPath, agentNode.agentDefinitionId))"
        @click.stop="actions.onArchiveAgentGroup(node, agentNode)"
      >
        <Icon icon="heroicons:archive-box-20-solid" class="h-3.5 w-3.5" />
      </button>
      <!-- autobyteus-732 (H): no new run in an application's own folder (it would be the user's run there). -->
      <button
        v-if="!folderOwner"
        type="button"
        class="inline-flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
        :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.new_run_with_this_agent')"
        @click="createAgentRun(agentNode.agentDefinitionId)"
      >
        <Icon icon="heroicons:plus-20-solid" class="h-4 w-4" />
      </button>
      </div>
    </div>

    <div
      v-if="state.isAgentExpanded(workspacePresentationId, agentNode.agentDefinitionId)"
      class="ml-3 space-y-0.5"
    >
      <template v-for="run in agentNode.runs" :key="run.runId">
      <button
        type="button"
        data-test="workspace-agent-run-row"
        :data-run-id="run.runId"
        :aria-current="state.selectedRunId === run.runId && !collaboration.selectedChild(run.runId) ? 'true' : undefined"
        class="group/run-row flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors"
        :class="state.selectedRunId === run.runId && !collaboration.selectedChild(run.runId)
          ? 'bg-indigo-50 text-indigo-900'
          : 'text-gray-700 hover:bg-gray-50'"
        @click="selectAgentRun(run)"
      >
        <div class="min-w-0 flex items-center">
          <StatusDot class="mr-2" :status="displayedRunStatus(run.currentStatus, run.lastTurnFailed)" :background-tasks-running="agentRunBackgroundTasks(run.runId)" />
          <span class="truncate">
            {{ formatRunLabel(run.summary) }}
          </span>
          <WaitingMark :waiting="handAt(run.runId)" />
        </div>
        <div class="ml-2 flex flex-shrink-0 items-center gap-1">
          <button
            v-if="run.isActive"
            type="button"
            data-test="terminate-agent-run"
            :data-run-id="run.runId"
            class="inline-flex h-5 w-5 items-center justify-center rounded text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:text-gray-400 disabled:hover:text-gray-400 disabled:hover:bg-transparent disabled:cursor-not-allowed disabled:opacity-50"
            :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.terminate_run')"
            :aria-label="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.terminate_run')"
            :disabled="state.isRunTerminating(run.runId)"
            @click.stop="actions.onTerminateRun(run.runId)"
          >
            <Icon icon="heroicons:stop-20-solid" class="h-3.5 w-3.5" />
          </button>
          <button
            v-else-if="run.source === 'draft'"
            type="button"
            class="inline-flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-red-50 hover:text-red-600 md:opacity-0 md:group-hover/run-row:opacity-100 md:group-focus-within/run-row:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
            :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.remove_draft_run')"
            :disabled="state.isRunDeleting(run.runId)"
            @click.stop="actions.onDeleteRun(run)"
          >
            <Icon icon="heroicons:trash-20-solid" class="h-3.5 w-3.5" />
          </button>
          <button
            v-else-if="run.source === 'history' && !run.isActive"
            type="button"
            class="inline-flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-amber-50 hover:text-amber-600 md:opacity-0 md:group-hover/run-row:opacity-100 md:group-focus-within/run-row:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
            :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.archive_run')"
            :disabled="state.isRunArchiving(run.runId) || state.isRunDeleting(run.runId)"
            @click.stop="actions.onArchiveRun(run)"
          >
            <Icon icon="heroicons:archive-box-20-solid" class="h-3.5 w-3.5" />
          </button>
          <!-- autobyteus-732 (G): no delete on a run an installed application started; Archive stays. -->
          <button
            v-if="run.source === 'history' && !run.isActive && !applicationOwnerOfRun(run.runId)"
            type="button"
            class="inline-flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-red-50 hover:text-red-600 md:opacity-0 md:group-hover/run-row:opacity-100 md:group-focus-within/run-row:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
            :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.delete_run_permanently')"
            :disabled="state.isRunDeleting(run.runId) || state.isRunArchiving(run.runId)"
            @click.stop="actions.onDeleteRun(run)"
          >
            <Icon icon="heroicons:trash-20-solid" class="h-3.5 w-3.5" />
          </button>
          <span class="text-xs text-gray-400">
            {{ formatRelativeTime(run.lastActivityAt) }}
          </span>
        </div>
      </button>
      <!-- Task Agents and task Teams brought into this run with `@`. -->
      <AgentRunTaskRows
        :run-id="run.runId"
        :label="formatRunLabel(run.summary)"
        :run-selected="state.selectedRunId === run.runId"
        :has-collaboration="run.hasCollaboration === true"
        @select-run="actions.onSelectRun(run)"
        @open-run="selectAgentRun(run)"
      />
      </template>
    </div>
  </div>

  <div
    v-if="teams.length > 0"
    class="mt-1 space-y-0.5"
  >
    <div class="px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-gray-400">
      Teams
    </div>
    <div
      v-for="group in groupedTeamDefinitions"
      :key="group.key"
      class="rounded-md"
    >
      <div class="group/team-header flex items-center rounded-md px-2 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-50">
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center text-left"
        :data-test="`workspace-team-definition-row-${group.key}`"
        :aria-expanded="state.isTeamDefinitionExpanded(workspacePresentationId, group.key)"
        @click="state.toggleTeamDefinition(workspacePresentationId, group.key)"
      >
        <Icon
          icon="heroicons:chevron-down-20-solid"
          class="mr-1 h-3.5 w-3.5 text-gray-400 transition-transform"
          :class="state.isTeamDefinitionExpanded(workspacePresentationId, group.key) ? 'rotate-0' : '-rotate-90'"
        />
        <TeamAggregateStatusDot
          class="mr-1.5"
          :status="teamDefinitionGroupStatus(group.runs)"
          :background-tasks-running="teamDefinitionGroupBackgroundTasks(group.runs)"
        />
        <DefinitionAvatar
          class="mr-1.5 h-5 w-5 rounded-full bg-gray-200 text-[0.625rem] font-semibold text-gray-600"
          kind="team"
          :name="group.teamDefinitionName"
          :avatar-url="definitionAvatars.avatarOf('team', group.representativeRun.teamDefinitionId)"
          icon-class="h-3.5 w-3.5"
        />
        <span class="truncate font-medium">{{ group.teamDefinitionName }}</span>
        <span class="ml-1 text-xs text-gray-400">({{ group.runs.length }})</span>
        <WaitingMark :waiting="!state.isTeamDefinitionExpanded(workspacePresentationId, group.key) && anyOf(group.runs.map((run) => run.teamRunId))" />
      </button>
      <button
        v-if="actions.onArchiveTeamGroup"
        type="button"
        :data-test="`workspace-team-group-archive-${group.key}`"
        class="ml-2 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-amber-50 hover:text-amber-600 focus:opacity-100 md:opacity-0 md:group-hover/team-header:opacity-100 md:group-focus-within/team-header:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
        :title="$t('workspace.history.groupArchive.archiveAll')"
        :aria-label="$t('workspace.history.groupArchive.archiveAll')"
        :disabled="isGroupArchiving(teamGroupArchiveKey(workspacePresentationId, group.key))"
        @click.stop="actions.onArchiveTeamGroup(workspacePresentationId, group)"
      >
        <Icon icon="heroicons:archive-box-20-solid" class="h-3.5 w-3.5" />
      </button>
      <!-- Projects mode only (DEC-017): another run of this Team under the Project. -->
      <button
        v-if="projectScope && actions.onCreateProjectRun"
        type="button"
        :data-test="`project-team-group-add-${group.key}`"
        class="ml-1 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-gray-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        :title="$t('projectsTree.newTeamRun')"
        :aria-label="$t('projectsTree.newTeamRun')"
        @click.stop="actions.onCreateProjectRun(projectScope.projectId, { kind: 'team', definitionId: group.teamDefinitionId })"
      >
        <Icon icon="heroicons:plus-20-solid" class="h-4 w-4" aria-hidden="true" />
      </button>
      </div>

      <div v-if="state.isTeamDefinitionExpanded(workspacePresentationId, group.key)" class="ml-3 mt-0.5 space-y-0.5">
        <div
          v-for="team in group.runs"
          :key="team.teamRunId"
          class="rounded-md"
        >
          <div class="group/team-row flex items-center justify-between rounded-md px-2 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-50">
            <!-- The arrow only folds or unfolds the Team run; the row opens it (autobyteus-751). -->
            <button
              type="button"
              class="mr-1 inline-flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              data-test="workspace-team-run-disclosure"
              :aria-expanded="state.isTeamExpanded(team.teamRunId)"
              :aria-label="teamArrowLabel(team)"
              :title="teamArrowLabel(team)"
              @click="state.toggleTeam(team.teamRunId)"
            >
              <Icon
                icon="heroicons:chevron-down-20-solid"
                class="h-3.5 w-3.5 transition-transform"
                :class="state.isTeamExpanded(team.teamRunId) ? 'rotate-0' : '-rotate-90'"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              class="flex min-w-0 flex-1 items-center text-left"
              :data-test="`workspace-team-row-${team.teamRunId}`"
              :aria-expanded="state.isTeamExpanded(team.teamRunId)"
              @click="actions.onSelectTeam(team, node.workspaceId)"
            >
              <TeamAggregateStatusDot
                class="mr-1.5"
                :status="teamRunStatus(team)"
                :background-tasks-running="teamRunBackgroundTasks(team)"
              />
              <span class="truncate font-medium">{{ formatTeamRunLabel(team) }}</span>
              <WaitingMark :waiting="handAt(team.teamRunId, !state.isTeamExpanded(team.teamRunId))" />
            </button>

            <div class="ml-2 flex flex-shrink-0 items-center gap-1">
              <button
                v-if="team.isActive"
                type="button"
                class="inline-flex h-5 w-5 items-center justify-center rounded text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:text-gray-400 disabled:hover:text-gray-400 disabled:hover:bg-transparent disabled:cursor-not-allowed disabled:opacity-50"
                :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.terminate_team')"
                :aria-label="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.terminate_team')"
                :disabled="state.isTeamTerminating(team.teamRunId)"
                @click.stop="actions.onTerminateTeam(team.teamRunId)"
              >
                <Icon icon="heroicons:stop-20-solid" class="h-3.5 w-3.5" />
              </button>
              <button
                v-if="!team.isActive && team.deleteLifecycle === 'READY'"
                type="button"
                class="inline-flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-amber-50 hover:text-amber-600 md:opacity-0 md:group-hover/team-row:opacity-100 md:group-focus-within/team-row:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
                :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.archive_team_history')"
                :disabled="state.isTeamArchiving(team.teamRunId) || state.isTeamDeleting(team.teamRunId) || state.isTeamTerminating(team.teamRunId)"
                @click.stop="actions.onArchiveTeam(team)"
              >
                <Icon icon="heroicons:archive-box-20-solid" class="h-3.5 w-3.5" />
              </button>
              <button
                v-if="!team.isActive && team.deleteLifecycle === 'READY' && !applicationOwnerOfRun(team.teamRunId)"
                type="button"
                class="inline-flex h-5 w-5 items-center justify-center rounded text-gray-400 transition-[opacity,color,background-color] duration-150 hover:bg-red-50 hover:text-red-600 md:opacity-0 md:group-hover/team-row:opacity-100 md:group-focus-within/team-row:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
                :title="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.delete_team_history_permanently')"
                :aria-label="$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.delete_team_history_permanently')"
                :disabled="state.isTeamDeleting(team.teamRunId) || state.isTeamArchiving(team.teamRunId) || state.isTeamTerminating(team.teamRunId)"
                @click.stop="actions.onDeleteTeam(team)"
              >
                <Icon icon="heroicons:trash-20-solid" class="h-3.5 w-3.5" />
              </button>
              <span class="text-xs text-gray-400">
                {{ formatRelativeTime(team.lastActivityAt) }}
              </span>
            </div>
          </div>

          <WorkspaceTeamExecutionTree
            v-if="state.isTeamExpanded(team.teamRunId)"
            :team="team"
            :tree-label="formatTeamRunLabel(team)"
            :avatars="avatars"
            :is-team-selected="state.isTeamRunSelected(team.teamRunId)"
            :is-row-expanded="(rowKey: string) => isTeamDisplayRowExpanded(team, rowKey)"
            :format-relative-time="formatRelativeTime"
            @select="(row: import('~/stores/runHistoryTypes').RunHistoryTeamExecutionRow) => selectTeamDisplayRow(team, row)"
            @toggle="(row: import('~/stores/runHistoryTypes').RunHistoryTeamExecutionRow) => toggleTeamDisplayRow(team, row)"
            @open-run="actions.onOpenTeamRun(team, node.workspaceId)"
          />
        </div>
      </div>
    </div>
  </div>

  <WorkspaceAgentOrgHistoryCollection
    :workspace-id="workspacePresentationId"
    :groups="node.agentOrgDefinitions ?? []"
    :state="state"
    :actions="actions"
  />
</template>

<script setup lang="ts">
import WaitingMark from '~/components/workspace/common/WaitingMark.vue';
import { useWaitingMarks } from '~/composables/userActionRequests/useWaitingMarks';
import { displayedRunStatus } from '~/utils/runStatusDisplay';
import { teamRowFocusOf } from '~/composables/useRunOpening';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { Icon } from '@iconify/vue';
import StatusDot from '~/components/workspace/common/StatusDot.vue';
import TeamAggregateStatusDot from '~/components/workspace/history/TeamAggregateStatusDot.vue';
import { agentRunBackgroundTasks, teamDefinitionGroupBackgroundTasks, teamDefinitionGroupStatus, teamRunBackgroundTasks, teamRunStatus } from '~/components/workspace/history/workspaceHistoryTeamBranchStatus';
import { useHeldRunStates } from '~/composables/useHeldRunStates';
import WorkspaceTeamExecutionTree from '~/components/workspace/history/WorkspaceTeamExecutionTree.vue';
import WorkspaceAgentOrgHistoryCollection from '~/components/workspace/history/WorkspaceAgentOrgHistoryCollection.vue';
import AgentRunTaskRows from '~/components/workspace/history/AgentRunTaskRows.vue';
import { useAgentRunCollaborationStore } from '~/stores/agentRunCollaborationStore';
import type {
  ProjectSectionScope,
  WorkspaceHistoryAvatarBindings,
  WorkspaceHistorySectionActions,
  WorkspaceHistorySectionState,
} from '~/components/workspace/history/workspaceHistorySectionContracts';
import {
  buildWorkspaceTeamDefinitionDisplayGroups,
  type WorkspaceHistoryTeamDefinitionDisplayGroup,
} from '~/components/workspace/history/workspaceHistoryTeamDefinitionGroups';
import {
  formatRunLabel,
  formatTeamRunLabel,
} from '~/components/workspace/history/workspaceHistoryRunLabels';
import type {
  RunHistoryTeamExecutionRow,
  TeamRunHistoryDefinitionGroup,
  TeamTreeNode,
  WorkspaceHistoryWorkspaceNode,
} from '~/stores/runHistoryTypes';
import {
  agentGroupArchiveKey,
  canArchiveAgentGroup,
  teamGroupArchiveKey,
} from '~/composables/useWorkspaceHistoryGroupArchive';
import DefinitionAvatar from '~/components/common/DefinitionAvatar.vue';
import { useApplicationRunOwner } from '~/composables/applications/useApplicationRunOwner';
import { useDefinitionAvatarStore } from '~/stores/definitionAvatarStore';
import { useLocalization } from '~/composables/useLocalization';

const { anyOf, handAt } = useWaitingMarks();

const definitionAvatars = useDefinitionAvatarStore();

const props = defineProps<{
  /** The section's node: its agent groups and Org groups; its `stableKey` keys the groups' expansion. */
  node: WorkspaceHistoryWorkspaceNode;
  teams: TeamTreeNode[];
  teamHistoryGroups: TeamRunHistoryDefinitionGroup[];
  state: WorkspaceHistorySectionState;
  avatars: WorkspaceHistoryAvatarBindings;
  actions: WorkspaceHistorySectionActions;
  /** Projects mode: the node is a Project; "+" starts under it. Delegated rows show as in Workspaces. */
  projectScope?: ProjectSectionScope | null;
}>();
const { t } = useLocalization();
const collaboration = useAgentRunCollaborationStore();
const { applicationOwnerOfRun, applicationOwnerOfFolder } = useApplicationRunOwner();
const folderOwner = computed(() => applicationOwnerOfFolder(props.node.workspaceRootPath));
// The listed Team runs' own statuses are their roots' (SR-086 G-A4): held while they are listed.
useHeldRunStates(() => props.teams.map((team) => ({ kind: 'agent_team' as const, runId: team.teamRunId })));
/** The run row shows the run's own agent again (not a task child under it). */
const selectAgentRun = (run: Parameters<typeof props.actions.onOpenAgentRun>[0]) => props.actions.onOpenAgentRun(run);
const workspacePresentationId = computed(() => props.node.stableKey);
/** "+" on an agent group: another run of that agent, in the folder (Workspaces) or under the Project (Projects). */
const createAgentRun = (agentDefinitionId: string) => props.projectScope
  ? props.actions.onCreateProjectRun?.(props.projectScope.projectId, { kind: 'agent', definitionId: agentDefinitionId })
  : props.actions.onCreateRun(props.node.workspaceRootPath, agentDefinitionId);
const isGroupArchiving = (groupKey: string): boolean => props.state.isGroupArchiving?.(groupKey) ?? false;
const teamArrowLabel = (team: TeamTreeNode) => t(props.state.isTeamExpanded(team.teamRunId)
  ? 'workspace.history.hierarchy.collapse' : 'workspace.history.hierarchy.expand', { name: formatTeamRunLabel(team) });

const groupedTeamDefinitions = computed<WorkspaceHistoryTeamDefinitionDisplayGroup[]>(() =>
  buildWorkspaceTeamDefinitionDisplayGroups(
    props.teamHistoryGroups,
    props.teams,
  ),
);

const relativeTimeTick = ref(0);
let relativeTimeTimer: ReturnType<typeof setInterval> | null = null;
const formatRelativeTime = (isoTime: string): string => {
  void relativeTimeTick.value;
  return props.state.formatRelativeTime(isoTime);
};
onMounted(() => {
  relativeTimeTimer = setInterval(() => { relativeTimeTick.value += 1; }, 60_000);
});
onBeforeUnmount(() => {
  if (relativeTimeTimer !== null) clearInterval(relativeTimeTimer);
});

const isTeamDisplayRowExpanded = (
  team: TeamTreeNode,
  rowKey: string,
): boolean => props.state.isTeamMemberExpanded(
  workspacePresentationId.value,
  team.teamRunId,
  rowKey,
);

const toggleTeamDisplayRow = (
  team: TeamTreeNode,
  row: RunHistoryTeamExecutionRow,
): void => props.state.toggleTeamMember(
  workspacePresentationId.value,
  team.teamRunId,
  row.rowKey,
);

const selectTeamDisplayRow = (
  team: TeamTreeNode,
  row: RunHistoryTeamExecutionRow,
): Promise<void> | void => {
  // A row opens the agent the server named for it (SR-083): a delegated Team its coordinator, as in every view (FU-031).
  const focus = teamRowFocusOf(team.teamRunId, row);
  if (focus) return props.actions.onSelectTeamMember(focus, props.node.workspaceId);
};
</script>
