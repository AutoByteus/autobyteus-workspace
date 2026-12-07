// autobyteus-751 reproduction (Solution Designer, 2026-12-07). Clicks the arrow of each top-level row kind in the
// desktop Runs view ("Your runs") with the real row and the real disclosure owner, and checks that the arrow folds
// or unfolds the row's work and opens nothing. On base 127bc64358 the Agent case passes and the Team and Org cases fail.
// Run: cp this file to autobyteus-web/components/runList/__tests__/ and
//   pnpm -C autobyteus-web exec cross-env NUXT_TEST=true vitest run components/runList/__tests__/RunListRow.arrow-751.repro.spec.ts --maxWorkers=1
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, reactive } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import RunListRow from '../RunListRow.vue';
import { useRunListDisclosure } from '~/composables/useRunListDisclosure';
import { useRunTreeStore } from '~/stores/runTreeStore';
import type { RunListEntry } from '~/utils/runListProjection';
import type { RunListSectionState } from '~/components/runList/runListSectionContracts';

vi.mock('@iconify/vue', () => ({ Icon: { props: ['icon'], template: '<span :data-icon="icon" />' } }));
vi.mock('~/stores/definitionAvatarStore', () => ({ useDefinitionAvatarStore: () => ({ avatarOf: () => null }) }));

const stubs = {
  WorkspaceTeamExecutionTree: { template: '<div data-test="team-members" />' },
  AgentOrgRunMemberTree: { template: '<div data-test="org-members" />' },
  AgentRunTaskRows: { template: '<div data-test="agent-delegated" />' },
};
const at = '2026-12-07T00:00:00.000Z';
const entries: Record<string, RunListEntry> = {
  agent: { kind: 'agent', key: 'agent:a-1', runId: 'a-1', name: 'Project Task Manager', lastActivityAt: at, isActive: true, folderRootPath: null,
    agentDefinitionId: 'ptm', avatarUrl: null, run: { runId: 'a-1', summary: 'work', currentStatus: 'IDLE', source: 'history', isActive: true } } as unknown as RunListEntry,
  team: { kind: 'team', key: 'team:t-1', runId: 't-1', name: 'Marketing Team', lastActivityAt: at, isActive: true, folderRootPath: null,
    team: { teamRunId: 't-1', teamDefinitionId: 'mkt', summary: 'work', isActive: true, executionRows: [], focusedAgentRunId: null, deleteLifecycle: 'READY' } } as unknown as RunListEntry,
  org: { kind: 'org', key: 'org:o-1', runId: 'o-1', name: 'Delivery Org', lastActivityAt: at, isActive: true, folderRootPath: null,
    definitionId: 'org-def', orgRun: { rootRunId: 'o-1', summary: 'work', isActive: true, createdAt: at, lastActivityAt: at, executionTree: { rootOrg: { members: [] } } } } as unknown as RunListEntry,
};

const harness = (kind: 'agent' | 'team' | 'org', selected: boolean) => {
  const entry = entries[kind]!;
  // The agent run has delegated work, so its row shows an arrow.
  if (kind === 'agent') useRunTreeStore().streamSnapshot({ kind: 'agent', runId: 'a-1' }, [
    { key: 'agent:a-1', parentKey: null, statusIds: ['a-1'] }, { key: 'agent:a-1/c', parentKey: 'agent:a-1', statusIds: ['c'] },
  ] as never);
  const selection = reactive({ selectedType: selected ? (kind === 'org' ? null : kind) : null, selectedRunId: selected ? entry.runId : null });
  const history = reactive({ selectedRunId: null, selectedTeamRunId: null, navigationTopologyRevision: 0, getTeamMemberNavigationAncestorRowKeys: () => [] });
  const runList = reactive({ entries: [entry], showRun: vi.fn() });
  const selectedAgentOrg = selected && kind === 'org' ? { rootRunId: 'o-1', focusAddress: null } : null;
  const actions = new Proxy({} as Record<string, ReturnType<typeof vi.fn>>, { get: (target, name: string) => (target[name] ??= vi.fn()) });
  let disclosure!: ReturnType<typeof useRunListDisclosure>;
  const wrapper = mount(defineComponent({ setup() {
    disclosure = useRunListDisclosure({ runHistoryStore: history, runListStore: runList, selectionStore: selection, selectedAgentOrg });
    const state = { ...disclosure, isTeamRunSelected: () => selected && kind === 'team', isRunTerminating: () => false, isTeamTerminating: () => false,
      isRunDeleting: () => false, isTeamDeleting: () => false, isRunArchiving: () => false, isTeamArchiving: () => false,
      isAgentOrgTerminating: () => false, isAgentOrgDeleting: () => false, isAgentOrgArchiving: () => false,
      agentOrgTerminationError: () => null, agentOrgContextFor: () => null, formatRelativeTime: () => '1d',
      get selectedRunId() { return selected && kind === 'agent' ? 'a-1' : null } } as unknown as RunListSectionState;
    return () => h(RunListRow, { entry, state, actions: actions as never, avatars: { getAgentInitials: () => 'A' } as never, folderLabel: null, relative: () => '1d' });
  } }), { global: { stubs } });
  const expanded = () => kind === 'agent' ? disclosure.isRunExpanded('a-1') : kind === 'team' ? disclosure.isTeamExpanded('t-1') : disclosure.isAgentOrgRunExpanded('o-1');
  return { wrapper, actions, expanded };
};

describe('autobyteus-751: the arrow of every top-level row in "Your runs" folds and unfolds it', () => {
  it.each([
    ['agent', true], ['agent', false], ['team', true], ['team', false], ['org', true], ['org', false],
  ] as const)('%s run, selected=%s: a click on the arrow flips its delegated work and opens nothing', async (kind, selected) => {
    const { wrapper, actions, expanded } = harness(kind, selected);
    await nextTick();
    const arrow = wrapper.find('[data-test="run-list-disclosure"]').exists()
      ? wrapper.get('[data-test="run-list-disclosure"]')
      : wrapper.get('[data-test="run-list-row-chevron"]');
    const before = expanded();
    await arrow.trigger('click');
    await nextTick();
    expect(expanded(), `the ${kind} arrow changed nothing (expanded stayed ${before})`).toBe(!before);
    await arrow.trigger('click');
    await nextTick();
    expect(expanded()).toBe(before);
    for (const name of ['onOpenAgentRun', 'onSelectTeam', 'onOpenTeamRun', 'onOpenAgentOrgRun', 'onSelectRun']) expect(actions[name]).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
