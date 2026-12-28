import type { RunStatusRunRef } from '@autobyteus/collaboration-stream-contracts';
import { computed, watch } from 'vue';
import { useHeldRunStates } from '~/composables/useHeldRunStates';
import { useActiveContextStore } from '~/stores/activeContextStore';
import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore';
import { useRunStatusStore } from '~/stores/runStatusStore';
import { useTokenUsageMeterStore } from '~/stores/tokenUsageMeterStore';
import type { TokenUsageRunSummary, TokenUsageTps } from '~/types/tokenUsageMeter';
import type { ActiveAgentWorkspaceTarget } from '~/types/workspace/activeAgentWorkspaceTarget';
import { memberDisplayName } from '~/utils/collaboration/memberDisplayName';

export interface TokenUsageMemberRow {
  agentRunId: string;
  memberAddress: string;
  displayName: string;
  isFocused: boolean;
  summary: TokenUsageRunSummary | null;
}
type MemberIdentity = Omit<TokenUsageMemberRow, 'summary'>;

/** The run whose view is open. Its `RUN_USAGE_CHANGED` tells of a call anywhere under it. */
const viewRunOf = (target: ActiveAgentWorkspaceTarget): RunStatusRunRef => {
  switch (target.kind) {
    case 'standalone_agent': return { kind: 'agent', runId: target.context.state.runId };
    case 'standalone_team_member': return { kind: 'agent_team', runId: target.team.rootRunId };
    case 'agent_run_task_agent':
    case 'agent_run_task_team_member': return { kind: 'agent', runId: target.viewRun.runId };
    default: return { kind: 'agent_org', runId: target.root.orgRunId };
  }
};

/**
 * Which usage the Token tab shows for the open view, and when it is read again (autobyteus-687): one of a Team's or an Org's
 * own agents with all of them and their total; a run, or a run delegated in another one, by itself.
 */
export function useTokenUsageWorkspaceScope() {
  const active = useActiveContextStore();
  const orgContexts = useAgentOrgContextsStore();
  const runStatus = useRunStatusStore();
  const meter = useTokenUsageMeterStore();

  const target = computed(() => active.activeWorkspaceTarget);
  const agentRunId = computed(() => target.value?.context.state.runId ?? null);
  const viewRun = computed(() => (target.value ? viewRunOf(target.value) : null));

  /** The members the view shows. One who left has no row; the total still has its usage. */
  const members = computed<MemberIdentity[]>(() => {
    const run = viewRun.value;
    const shown = target.value;
    const agents = run?.kind === 'agent_org' ? orgContexts.contextFor(run.runId)?.listAgentContextEntries() ?? []
      : shown?.kind === 'standalone_team_member' ? shown.team.listMembers().map((member) => ({ ...member, memberAddress: member.address })) : [];
    return agents.map((agent) => ({
      agentRunId: agent.agentRunId,
      memberAddress: agent.memberAddress,
      displayName: agent.context.config.agentDefinitionName || memberDisplayName(agent.memberAddress),
      isFocused: agent.agentRunId === agentRunId.value,
    }));
  });
  /** `null` for a run, and for a run delegated in a Team or an Org: it is not one of its members. */
  const groupKind = computed<'team' | 'org' | null>(() => (!members.value.some((member) => member.isFocused) ? null
    : viewRun.value?.kind === 'agent_org' ? 'org' : 'team'));
  /** What is read: one answer has the total and the agents of the same moment. */
  const usageRef = computed<RunStatusRunRef | null>(() => (groupKind.value ? viewRun.value
    : agentRunId.value ? { kind: 'agent', runId: agentRunId.value } : null));

  useHeldRunStates(() => (viewRun.value ? [viewRun.value] : []));
  // Read when the view opens, after every call under it, and when its stream replaced the view after a reconnect.
  watch(() => [
    usageRef.value?.kind, usageRef.value?.runId,
    viewRun.value ? runStatus.usageRevisionOf(viewRun.value) : 0,
    agentRunId.value ? meter.viewRevisionOf(agentRunId.value) : 0,
  ].join(':'), () => { if (usageRef.value) void meter.read(usageRef.value); }, { immediate: true });

  const usageOf = (id: string): TokenUsageRunSummary | null => (usageRef.value ? meter.agentUsageOf(usageRef.value, id) : null);
  return {
    // The newest speed is of the shown agent, whatever the figures include.
    tps: computed<TokenUsageTps | null>(() => meter.getRunTps(agentRunId.value)),
    groupKind,
    summary: computed(() => (agentRunId.value ? usageOf(agentRunId.value) : null)),
    /** Why there are no figures yet, for the agent, the members and the total alike. */
    pending: computed(() => (usageRef.value ? meter.pendingStateOf(usageRef.value) : null)),
    /** Nothing is open: an agent is missing, or a member of the open Team or Org. */
    missing: computed(() => (target.value ? null : active.isGroupRunOpen ? 'member' as const : 'agent' as const)),
    memberRows: computed<TokenUsageMemberRow[]>(() => (groupKind.value
      ? members.value.map((member) => ({ ...member, summary: usageOf(member.agentRunId) })) : [])),
    total: computed(() => (groupKind.value && usageRef.value ? meter.totalOf(usageRef.value) : null)),
  };
}
