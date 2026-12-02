<template>
  <main data-test="sibling-sidebar-probe" class="min-h-screen bg-slate-100 p-4 text-slate-900">
    <h1 class="mb-4 text-xl font-semibold">Task Agent sibling history sidebar probe</h1>
    <div class="flex h-[48rem] bg-white">
      <aside data-test="sidebar" class="shrink-0 border-r p-2" :style="{ width: narrow ? '260px' : '360px' }">
        <WorkspaceHistoryWorkspaceSection v-if="workspaceNode" :workspace-node="workspaceNode"
          :workspace-teams="historyTeams" :workspace-team-history-groups="[]"
          :state="sectionState" :actions="actions" :avatars="avatars" />
      </aside>
      <section class="min-w-0 flex-1"><TeamWorkspaceView /></section>
    </div>
  </main>
</template>
<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue';
import WorkspaceHistoryWorkspaceSection from '~/components/workspace/history/WorkspaceHistoryWorkspaceSection.vue';
import TeamWorkspaceView from '~/components/workspace/team/TeamWorkspaceView.vue';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { useWorkspaceStore } from '~/stores/workspace';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { useWorkspaceHistorySelectionActions } from '~/composables/useWorkspaceHistorySelectionActions';
import { useWorkspaceHistoryTreeState } from '~/composables/useWorkspaceHistoryTreeState';
import { AgentStatus } from '~/types/agent/AgentStatus';
import type { TeamMemberTreeRow } from '~/stores/runHistoryTypes';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';
import { useRunTreeStore } from '~/stores/runTreeStore';
import type { RunTreeRowDto } from '@autobyteus/collaboration-stream-contracts';
import { shownTeamMemberOf } from '~/services/teamExecution/teamMemberStreams';

definePageMeta({ layout: false });
const ROOT = 'sibling-root';
const WORKER = 'sibling-worker';
const REVIEWER = 'sibling-reviewer';
const TASK_A = 'sibling-task-a';
const TASK_B = 'sibling-task-b';
const TEAM = 'sibling-task-team';
const MEMBER = 'sibling-task-team-member';
const NESTED = 'sibling-nested-task';
const mode = useRoute().query.mode;
const retained = mode === 'retained';
const empty = mode === 'empty';
const narrow = ref(false);
const noop = () => {};
const context = buildTestTeamContext({
  teamRunId: ROOT, teamDefinitionId: 'sibling-definition', teamDefinitionName: 'Sibling Team',
  coordinatorAddress: '/Reviewer', focusedAgentRunId: REVIEWER, workspaceRootPath: '/sibling-fixture',
  isActive: !retained,
  rootChildren: [testAgentNode('/Worker', { agentRunId: WORKER, currentStatus: AgentStatus.Idle }),
    testAgentNode('/Reviewer', { agentRunId: REVIEWER, currentStatus: AgentStatus.Idle })],
});
// The runs the Team's members delegated are its tree's rows (autobyteus-461 SR-084): two task Agents of the reviewer,
// and a catalog Research Team copy whose member delegated a task Agent in turn (Teams are flat).
const own = (agentRunId: string, address: string): RunTreeRowDto => ({ key: `team_member:${ROOT}:${agentRunId}`, parentKey: `team:${ROOT}`,
  depth: 1, kind: 'team_member', name: address.slice(1).toLowerCase(), address, openTarget: { runKind: 'agent_team', runId: ROOT, agentRunId }, statusIds: [agentRunId] });
const delegatedAgent = (agentRunId: string, parentKey: string, depth: number, address: string): RunTreeRowDto => ({ key: `agent:${agentRunId}`, parentKey,
  depth, kind: 'agent', name: address.split('/').at(-1)!.toLowerCase(), address, openTarget: { runKind: 'agent', runId: agentRunId, agentRunId }, statusIds: [agentRunId] });
const reviewerKey = `team_member:${ROOT}:${REVIEWER}`;
useRunTreeStore().streamSnapshot({ kind: 'agent_team', runId: ROOT }, [
  { key: `team:${ROOT}`, parentKey: null, depth: 0, kind: 'team', name: 'sibling team', address: null,
    openTarget: { runKind: 'agent_team', runId: ROOT, agentRunId: REVIEWER }, statusIds: [ROOT] },
  own(WORKER, '/Worker'), own(REVIEWER, '/Reviewer'),
  ...(empty ? [] : [
    delegatedAgent(TASK_A, reviewerKey, 2, '/Worker'), delegatedAgent(TASK_B, reviewerKey, 2, '/Worker'),
    { key: `team:${TEAM}`, parentKey: reviewerKey, depth: 2, kind: 'team', name: 'research', address: '/Research',
      openTarget: { runKind: 'agent_team', runId: TEAM, agentRunId: MEMBER }, statusIds: [TEAM] } as RunTreeRowDto,
    { key: `team_member:${TEAM}:${MEMBER}`, parentKey: `team:${TEAM}`, depth: 3, kind: 'team_member', name: 'analyst', address: '/Research/Analyst',
      openTarget: { runKind: 'agent_team', runId: TEAM, agentRunId: MEMBER }, statusIds: [MEMBER] } as RunTreeRowDto,
    delegatedAgent(NESTED, `team_member:${TEAM}:${MEMBER}`, 4, '/Research/Analyst'),
  ]),
]);
const teamStore = useAgentTeamContextsStore();
const selectionStore = useAgentSelectionStore();
const runHistoryStore = useRunHistoryStore();
const workspaceStore = useWorkspaceStore();
workspaceStore.workspaces['test-workspace'] = { workspaceId: 'test-workspace', name: 'Sibling Workspace',
  absolutePath: '/sibling-fixture', workspaceRootPath: '/sibling-fixture', workspaceConfig: {}, kind: 'filesystem' };
workspaceStore.workspacesFetched = true;
teamStore.addTeamContext(context);
selectionStore.setRunSelection(ROOT, 'team');
runHistoryStore.refreshRunNavigationTopology('sibling-fixture-seed');
const tree = useWorkspaceHistoryTreeState({ runHistoryStore, selectionStore });
const historyTeams = computed(() => runHistoryStore.getTeamNodes('/sibling-fixture'));
const workspaceNode = computed(() => runHistoryStore.getTreeNodes().find(row => row.workspaceRootPath === '/sibling-fixture'));
const sectionState = {
  ...tree, toggleWorkspace: (node: { stableKey: string }) => tree.toggleWorkspace(node.stableKey), selectedRunId: null, isTeamRunSelected: (id: string) => selectionStore.selectedRunId === id,
  isRunTerminating: () => false, isTeamTerminating: () => false, isRunDeleting: () => false,
  isTeamDeleting: () => false, isRunArchiving: () => false, isTeamArchiving: () => false,
  isWorkspaceHistoryLoading: () => false,
  workspaceHistoryError: () => null, formatRelativeTime: () => 'now',
};
const actions = {
  onCreateRun: noop, onTerminateRun: noop, onArchiveRun: noop, onDeleteRun: noop,
  onTerminateTeam: noop, onArchiveTeam: noop, onDeleteTeam: noop,
  ...useWorkspaceHistorySelectionActions({ runHistoryStore, selectionStore,
    setTeamExpanded: tree.setTeamExpanded, toggleTeam: tree.toggleTeam,
    expandTeamMemberAncestors: tree.expandTeamMemberAncestors,
    emitRunSelected: noop, presentTeamStreamRecoveryFeedback: noop }),
};
const avatars = {
  showAgentAvatar: () => false, onAgentAvatarError: noop, getAgentInitials: () => 'A',
  showTeamAvatar: () => false, getTeamAvatarUrl: () => '', getOrgAvatarUrl: () => '', showOrgAvatar: () => false,
  onOrgAvatarError: noop, onTeamAvatarError: noop, showTeamMemberAvatar: () => false,
  getTeamMemberAvatarUrl: () => '', onTeamMemberAvatarError: noop,
  getTeamMemberDisplayName: (member: TeamMemberTreeRow) => member.displayName,
  getTeamMemberInitials: (member: TeamMemberTreeRow) => member.displayName[0].toUpperCase(),
};

const probe = {
  narrow: () => { narrow.value = true; },
  revealNested: () => tree.expandTeamMemberAncestors(workspaceNode.value!.stableKey, ROOT, NESTED),
  state: () => ({
    mode: retained ? 'retained' : empty ? 'empty' : 'live',
    focus: context.view.getFocusedAgentRunId(),
    // A delegated row is shown in its delegator's view, opened as its own run (autobyteus-461 SR-084, rule 2).
    delegated: teamStore.delegatedRows[ROOT]?.target?.agentRunId ?? null,
    rows: historyTeams.value[0]?.executionRows.map(row => ({ key: row.rowKey, depth: row.depth,
      children: row.hasChildren, agent: row.agentRunId })),
    ancestors: runHistoryStore.getTeamMemberNavigationAncestorRowKeys(ROOT, NESTED),
    taskAncestors: runHistoryStore.getTeamMemberNavigationAncestorRowKeys(ROOT, TASK_A),
    attempts: Object.fromEntries([TASK_A, TASK_B, WORKER, NESTED].map(id => [id, runHistoryStore.getTeamMemberInspectionAttempt(ROOT, id)])),
    // The member the Team's view shows from its own stream (autobyteus-688 C-6).
    shown: shownTeamMemberOf(ROOT),
  }),
};
onMounted(() => { (window as any).__siblingSidebarProbe = probe; });
onBeforeUnmount(() => { delete (window as any).__siblingSidebarProbe; });
</script>
