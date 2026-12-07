<template>
  <!-- autobyteus-751 implementation self-check (temporary, not committed): the changed rows with real components. -->
  <main class="min-h-screen bg-slate-100 p-4 text-slate-900" data-preview="arrow-751">
    <p class="mb-3 text-sm" data-preview="counts">opened={{ opened.join(',') || '-' }} selected={{ selectedTeams.join(',') || '-' }}</p>
    <div class="flex flex-wrap items-start gap-4">
      <section class="w-[320px] rounded-lg bg-white p-2" data-preview="runs-view">
        <h2 class="mb-2 font-semibold">Runs view</h2>
        <ul class="space-y-0.5">
          <RunListRow v-for="entry in entries" :key="entry.key" :entry="entry" :state="runState" :actions="runActions" :avatars="avatars" folder-label="ws" :relative="() => '1d'" />
        </ul>
      </section>
      <section class="w-[320px] rounded-lg bg-white p-2" data-preview="workspaces-view">
        <h2 class="mb-2 font-semibold">Workspaces view</h2>
        <WorkspaceHistoryWorkspaceSection :workspace-node="node" :workspace-teams="[team]" :workspace-team-history-groups="[]" :state="treeSectionState" :avatars="avatars" :actions="treeActions" />
      </section>
    </div>
  </main>
</template>
<script setup lang="ts">
import { reactive, ref } from 'vue';
import RunListRow from '~/components/runList/RunListRow.vue';
import WorkspaceHistoryWorkspaceSection from '~/components/workspace/history/WorkspaceHistoryWorkspaceSection.vue';
import { useRunListDisclosure } from '~/composables/useRunListDisclosure';
import { useWorkspaceHistoryTreeState } from '~/composables/useWorkspaceHistoryTreeState';
import { useRunTreeStore } from '~/stores/runTreeStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { multiTeamTree, seedOrgRunTrees, type RecordedOrgTree } from '~/test-support/runTreeFixtures';
import { taskBearingRecordedTree, taskBearingView } from '~/services/agentOrgExecution/__tests__/taskBearingOrgFixture';
import type { RunListEntry } from '~/utils/runListProjection';
definePageMeta({ layout: false });

const at = '2026-12-07T00:00:00.000Z';
const trees = useRunTreeStore();
trees.streamSnapshot({ kind: 'agent', runId: 'a-1' }, multiTeamTree(2, 'a-1').rows);
const tree = taskBearingView().execution_tree;
const recorded: RecordedOrgTree = taskBearingRecordedTree();
seedOrgRunTrees(trees, [{ rootRunId: 'o-1', executionTree: recorded }]);
const orgRun = { stableKey: 'agent_org_run:o-1', rootSubjectKind: 'agent_org', rootRunId: 'o-1', createdAt: at, lastActivityAt: at,
  archivedAt: null, isActive: false, summary: 'Delivery Org run', executionTree: tree } as any;
const team = { teamRunId: 't-1', teamDefinitionId: 'mkt', teamDefinitionName: 'Marketing Team', workspaceRootPath: '/ws/a', summary: 'Launch campaign',
  lastActivityAt: at, isActive: true, deleteLifecycle: 'READY', focusedAgentRunId: null, members: [],
  executionRows: [{ kind: 'delegated_run', delegatedRunKind: 'task_agent', rowKey: 'm-1', teamRunId: 't-1', memberAddress: '/writer', agentRunId: 'w-1',
    teamRunIdForNode: null, memberKind: 'agent', displayName: 'Writer', currentStatus: 'idle', delegatedBy: 'lead', opensOnAppear: false, depth: 0, hasChildren: false }] } as any;
const entries: RunListEntry[] = [
  { kind: 'agent', key: 'agent:a-1', runId: 'a-1', name: 'Project Task Manager', lastActivityAt: at, isActive: false, folderRootPath: null,
    agentDefinitionId: 'ptm', avatarUrl: null, run: { runId: 'a-1', summary: 'Plan the release', currentStatus: 'offline', source: 'history', isActive: false, hasCollaboration: true } },
  { kind: 'team', key: 'team:t-1', runId: 't-1', name: 'Marketing Team', lastActivityAt: at, isActive: true, folderRootPath: null, team },
  { kind: 'org', key: 'org:o-1', runId: 'o-1', name: 'Delivery Org', lastActivityAt: at, isActive: false, folderRootPath: null, definitionId: 'org-def', orgRun },
] as any;

const opened = ref<string[]>([]);
const selectedTeams = ref<string[]>([]);
const record = (name: string) => () => { opened.value = [...opened.value, name]; };
const history = reactive({ selectedRunId: null, selectedTeamRunId: null, navigationTopologyRevision: 0, getTeamMemberNavigationAncestorRowKeys: () => [] });
const disclosure = useRunListDisclosure({ runHistoryStore: history, runListStore: reactive({ entries, showRun: () => {} }), selectionStore: { selectedType: null, selectedRunId: null } });
const pending = { isTeamRunSelected: () => false, isRunTerminating: () => false, isTeamTerminating: () => false, isRunDeleting: () => false,
  isTeamDeleting: () => false, isRunArchiving: () => false, isTeamArchiving: () => false, isAgentOrgTerminating: () => false,
  isAgentOrgDeleting: () => false, isAgentOrgArchiving: () => false, agentOrgTerminationError: () => null, agentOrgContextFor: () => null,
  formatRelativeTime: () => '1d' };
const runState = { ...disclosure, ...pending, isTeamMemberExpanded: disclosure.isRowExpanded, selectedRunId: null } as any;
const runActions = new Proxy({}, { get: (_t, name: string) => record(`runs:${name}`) }) as any;
const avatars = { getAgentInitials: () => 'PT', getTeamMemberDisplayName: (m: any) => m.displayName, getTeamMemberInitials: () => 'W' } as any;

const treeState = useWorkspaceHistoryTreeState({ runHistoryStore: useRunHistoryStore(), selectionStore: useAgentSelectionStore() });
treeState.toggleTeamDefinition('workspace:/ws/a', 'mkt');
const treeSectionState = { ...treeState, ...pending, isWorkspaceExpanded: () => true, isWorkspaceHistoryLoading: () => false, workspaceHistoryError: () => null,
  toggleWorkspace: () => {}, isAgentOrgDefinitionExpanded: () => true } as any;
const treeActions = new Proxy({}, { get: (_t, name: string) => name === 'onSelectTeam'
  ? (t: any) => { selectedTeams.value = [...selectedTeams.value, t.teamRunId]; treeState.toggleTeam(t.teamRunId); }
  : name === 'onSelectAgentOrgMember' ? (_r: any, address: string) => { selectedTeams.value = [...selectedTeams.value, address]; }
  : record(`tree:${name}`) }) as any;
const node = { workspaceId: 'workspace:/ws/a', workspaceRootPath: '/ws/a', workspaceName: 'Workspace A', workspaceKind: 'filesystem', agents: [],
  stableKey: 'workspace:/ws/a', agentOrgDefinitions: [{ stableKey: 'agent_org_definition:org-def', definitionId: 'org-def', name: 'Delivery Org', runs: [orgRun] }] } as any;
</script>
