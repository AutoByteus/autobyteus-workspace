<template>
  <section class="rounded-md">
    <div
      class="group/workspace-row flex items-center rounded-md text-sm text-gray-700 transition-colors hover:bg-gray-50 focus-within:bg-gray-50"
      data-test="workspace-row"
      :data-workspace-id="workspaceNode.workspaceId"
      :data-workspace-root="workspaceNode.workspaceRootPath"
      :aria-expanded="state.isWorkspaceExpanded(workspacePresentationId)"
    >
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center px-2 py-1.5 text-left"
        :aria-expanded="state.isWorkspaceExpanded(workspacePresentationId)"
        @click="state.toggleWorkspace(workspaceNode)"
      >
        <Icon
          icon="heroicons:chevron-down-20-solid"
          class="mr-1.5 h-4 w-4 text-gray-400 transition-transform"
          :class="state.isWorkspaceExpanded(workspacePresentationId) ? 'rotate-0' : '-rotate-90'"
        />
        <!-- autobyteus-732 (H): an application's own folder (listed only with "Show application runs" on) carries the
             application's tile and name, not "workspace". -->
        <span
          v-if="folderOwner"
          data-test="workspace-row-application-tile"
          class="mr-1.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded bg-slate-200 text-[0.5rem] font-semibold leading-none text-slate-700"
          aria-hidden="true"
        >{{ folderOwnerInitials }}</span>
        <Icon v-else icon="heroicons:folder-20-solid" class="mr-1.5 h-4 w-4 text-gray-500" />
        <span class="truncate">{{ folderOwnerName ?? workspaceNode.workspaceName }}</span>
        <WaitingMark :waiting="!state.isWorkspaceExpanded(workspacePresentationId) && sectionWaits(workspaceNode, workspaceTeams)" />
      </button>
    </div>

    <div v-if="state.isWorkspaceExpanded(workspacePresentationId)" class="ml-2 mt-0.5 space-y-1">
      <div
        v-if="state.isWorkspaceHistoryLoading(workspaceNode.workspaceId)"
        class="px-3 py-1 text-xs text-gray-400"
      >{{$t('workspace.components.workspace.history.WorkspaceHistoryWorkspaceSection.loading_workspace_history')}}</div>
      <div
        v-if="state.workspaceHistoryError(workspaceNode.workspaceId)"
        class="px-3 py-1 text-xs text-red-500"
      >{{ state.workspaceHistoryError(workspaceNode.workspaceId) }}</div>

      <RunDefinitionGroups
        :node="workspaceNode"
        :teams="workspaceTeams"
        :team-history-groups="workspaceTeamHistoryGroups"
        :state="state"
        :avatars="avatars"
        :actions="actions"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import WaitingMark from '~/components/workspace/common/WaitingMark.vue';
import { useWaitingMarks } from '~/composables/userActionRequests/useWaitingMarks';
import { computed } from 'vue';
import { Icon } from '@iconify/vue';
import RunDefinitionGroups from '~/components/workspace/history/RunDefinitionGroups.vue';
import { useApplicationRunOwner } from '~/composables/applications/useApplicationRunOwner';
import { useApplicationStore } from '~/stores/applicationStore';
import type {
  WorkspaceHistoryAvatarBindings,
  WorkspaceHistorySectionActions,
  WorkspaceHistorySectionState,
} from '~/components/workspace/history/workspaceHistorySectionContracts';
import type {
  TeamRunHistoryDefinitionGroup,
  TeamTreeNode,
  WorkspaceHistoryWorkspaceNode,
} from '~/stores/runHistoryTypes';

const { sectionWaits } = useWaitingMarks();

const props = defineProps<{
  workspaceNode: WorkspaceHistoryWorkspaceNode;
  workspaceTeams: TeamTreeNode[];
  workspaceTeamHistoryGroups: TeamRunHistoryDefinitionGroup[];
  state: WorkspaceHistorySectionState;
  avatars: WorkspaceHistoryAvatarBindings;
  actions: WorkspaceHistorySectionActions;
}>();
const workspacePresentationId = computed(() => props.workspaceNode.stableKey);
const applicationStore = useApplicationStore();
const { applicationOwnerOfFolder } = useApplicationRunOwner();
const folderOwner = computed(() => applicationOwnerOfFolder(props.workspaceNode.workspaceRootPath));
const folderOwnerName = computed(() => folderOwner.value && applicationStore.nameOf(folderOwner.value.applicationId, folderOwner.value.name));
const folderOwnerInitials = computed(() => (folderOwnerName.value ?? '').split(/\s+/).filter(Boolean).slice(0, 2)
  .map((word) => word[0]?.toUpperCase()).join(''));
</script>
