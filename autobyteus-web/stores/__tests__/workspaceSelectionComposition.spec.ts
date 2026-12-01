import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, shallowReactive } from 'vue';
import { createRouter, createMemoryHistory, RouterView } from 'vue-router';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import AppLeftPanel from '~/components/AppLeftPanel.vue';
import { useWorkspaceHistorySelectionActions } from '~/composables/useWorkspaceHistorySelectionActions';
import { useWorkspaceHistorySubjectActions } from '~/composables/useWorkspaceHistorySubjectActions';
import { useWorkspaceRouteSelection } from '~/composables/workspace/useWorkspaceRouteSelection';
import { useAgentSelectionStore } from '~/stores/agentSelectionStore';
import { useAgentOrgContextsStore } from '~/stores/agentOrgContextsStore';
import { useAgentTeamContextsStore } from '~/stores/agentTeamContextsStore';
import { useAgentTeamRunStore } from '~/stores/agentTeamRunStore';
import { useRunHistoryStore } from '~/stores/runHistoryStore';
import { stageAgentOrgExecutionContext } from '~/services/agentOrgExecution/agentOrgContextHydration';
import { parseAgentOrgHistoryItems } from '~/stores/runHistoryStoreSupport';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';
import { ControlledOrgApollo, rootView, historyData, inspectionData, OrgTestSocket } from '~/test-support/agentOrgApolloFixture';

let apollo: ControlledOrgApollo;
// A shown agent's own stream (autobyteus-688 C-6) is not this spec's subject: the call is recorded.
const memberStreams = vi.hoisted(() => ({ show: vi.fn(), release: vi.fn() }))
vi.mock('~/services/agentStreaming/memberAgentStreams', () => ({ showMemberStream: memberStreams.show, releaseMemberStream: memberStreams.release, shownMemberOf: () => null }))
vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => apollo.client }));
vi.mock('~/stores/windowNodeContextStore', () => ({ useWindowNodeContextStore: () => ({ waitForBoundBackendReady: async () => false, getBoundEndpoints: () => ({ teamWs: 'ws://controlled.invalid', orgWs: 'ws://controlled.invalid/org' }) }) }));
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ getActiveRemoteAccessCredential: () => null }));
vi.mock('~/utils/remoteAccess/websocketAuth', () => ({ buildAuthenticatedWebSocketUrl: (url: string) => url }));
let wrapper: VueWrapper | undefined;
beforeEach(() => { setActivePinia(createPinia()); apollo = new ControlledOrgApollo(); OrgTestSocket.instances = []; vi.stubGlobal('WebSocket', OrgTestSocket); });
afterEach(() => { wrapper?.unmount(); wrapper = undefined; useAgentOrgContextsStore().releaseContext('org-run'); apollo.client.stop(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const member = (id: string) => ({ teamRunId: 'prior-team', agentRunId: id, memberAddress: `/${id}` });
const setup = async () => {
  const history = useRunHistoryStore();
  vi.spyOn(history, 'resolveWorkspaceMetadataByRootPath').mockResolvedValue(null);
  vi.spyOn(history, 'ensureWorkspaceByRootPath').mockResolvedValue(null);
  vi.spyOn(useAgentTeamRunStore(), 'isTeamStreamReopenRequired').mockReturnValue(false);
  const teams = useAgentTeamContextsStore();
  teams.addTeamContext(buildTestTeamContext({ teamRunId: 'prior-team', coordinatorAddress: '/lead', focusedAgentRunId: 'lead',
    rootChildren: ['lead', 'worker', 'third'].map(id => testAgentNode(`/${id}`, { agentRunId: id })) }));
  const team = teams.getTeamContextById('prior-team')!;
  const candidate = await stageAgentOrgExecutionContext({ source: 'inspection', orgRunId: 'org-run', view: rootView(false) });
  const orgs = useAgentOrgContextsStore(); orgs.contexts['org-run'] = shallowReactive(candidate);
  orgs.select('org-run', '/team/worker');
  await flushPromises();
  const context = orgs.contextFor('org-run')!;
  const orgAgent = context.selectedTarget()!.context!;
  orgAgent.requirement = 'unsent Org draft';
  history.agentOrgHistory = parseAgentOrgHistoryItems(historyData(false).listCollaborationRootHistory);
  useAgentSelectionStore().selectRun('prior-team', 'team');
  let actions!: ReturnType<typeof useWorkspaceHistorySelectionActions>;
  let execute!: ReturnType<typeof useWorkspaceHistorySubjectActions>['execute'];
  const History = defineComponent({ emits: ['run-selected'], setup(_, { emit }) {
    actions = useWorkspaceHistorySelectionActions({ runHistoryStore: history, selectionStore: useAgentSelectionStore(),
      setTeamExpanded: vi.fn(), toggleTeam: vi.fn(), presentTeamStreamRecoveryFeedback: vi.fn(),
      emitRunSelected: payload => emit('run-selected', payload) });
    execute = useWorkspaceHistorySubjectActions().execute;
    return () => h('div', ['worker', 'third'].map(id => h('button', { 'data-test': id, onClick: () => actions.onSelectTeamMember(member(id)) }, id)));
  } });
  const Workspace = defineComponent({ setup() { useWorkspaceRouteSelection(); return () => h('main'); } });
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/workspace', component: Workspace }, { path: '/agents', component: { template: '<div />' } },
  ] });
  await router.push({ path: '/workspace', query: { rootSubjectKind: 'agent_org', orgRunId: 'org-run', memberAddress: '/team/worker', mode: 'history' } });
  wrapper = mount(defineComponent({ setup: () => () => h('div', [h(AppLeftPanel), h(RouterView)]) }), {
    global: { plugins: [router], stubs: { RunSectionPanel: History, Icon: true } },
  });
  await flushPromises();
  return { history, team, context, orgs, orgAgent, router, actions, execute, selection: useAgentSelectionStore() };
};

/**
 * Selections through the real stores, panel and router. A member is shown from its own stream (autobyteus-688 C-6): no
 * member read sits between a choice and its commit, so the newest choice is the one shown, and nothing older strips it.
 */
describe('explicit selection through actual history/Pinia/hydration/focus/AppLeftPanel/router', () => {
  it('a Team member choice commits at once; a newer Org choice then wins and keeps the Org draft', async () => {
    const s = await setup();
    await wrapper!.get('[data-test="worker"]').trigger('click'); await flushPromises();
    expect(s.selection.selectedRunId).toBe('prior-team'); expect(s.team.view.getFocusedAgentRunId()).toBe('worker');
    await s.execute({ rootSubjectKind: 'agent_org', rootRunId: 'org-run', action: 'select', memberAddress: '/team/worker' });
    await flushPromises();
    expect(s.router.currentRoute.value.query.orgRunId).toBe('org-run');
    expect(s.selection.selectedRunId).toBeNull();
    expect(s.context.selectedAddress).toBe('/team/worker');
    expect(s.orgAgent.requirement).toBe('unsent Org draft');
    expect(s.history.error).toBeNull();
    expect(s.history.getTeamMemberInspectionAttempt('prior-team', 'worker')).toBeNull();
    expect(apollo.pending('GetTeamMemberRunProjection')).toHaveLength(0);
    // A legitimate return through the same real child event and shell.
    await s.actions.onSelectTeamMember(member('third')); await flushPromises();
    expect(s.selection.selectedRunId).toBe('prior-team'); expect(s.team.view.getFocusedAgentRunId()).toBe('third');
    expect(s.router.currentRoute.value.query).toEqual({});
    expect(s.orgAgent.requirement).toBe('unsent Org draft');
  });
  it('the newest same-root member link is the one shown', async () => {
    const s = await setup();
    const link = (id: string) => ({ path: '/workspace', query: { workspaceExecutionKind: 'team', workspaceExecutionRunId: 'prior-team', workspaceExecutionAgentRunId: id } });
    await s.router.push(link('worker')); await flushPromises();
    expect(s.team.view.getFocusedAgentRunId()).toBe('worker');
    await s.router.push(link('third')); await flushPromises();
    expect(s.team.view.getFocusedAgentRunId()).toBe('third'); expect(s.router.currentRoute.value.query).toEqual({});
  });
  it('route leave and Back/Forward keep working', async () => {
    const s = await setup();
    await wrapper!.get('[data-test="worker"]').trigger('click'); await flushPromises();
    await s.router.push('/agents'); await flushPromises();
    expect(s.router.currentRoute.value.path).toBe('/agents');
    // The choice committed at once and cleared the Org's route (no member read held it).
    s.router.back(); await flushPromises();
    expect(s.router.currentRoute.value.path).toBe('/workspace'); expect(s.team.view.getFocusedAgentRunId()).toBe('worker');
    s.router.forward(); await flushPromises(); expect(s.router.currentRoute.value.path).toBe('/agents');
  });
  it('a newer Team selection wins over a cold Org selection whose view is still read', async () => {
    const s = await setup(); s.orgs.releaseContext('org-run');
    const old = s.execute({ rootSubjectKind: 'agent_org', rootRunId: 'org-run', action: 'select', memberAddress: '/director' });
    await vi.waitFor(() => expect(apollo.pending('GetAgentOrgRunInspection')).toHaveLength(1));
    await s.actions.onSelectTeamMember(member('worker'));
    apollo.pending('GetAgentOrgRunInspection')[0].respond(inspectionData(false));
    await old; await flushPromises();
    expect(s.selection.selectedRunId).toBe('prior-team'); expect(s.router.currentRoute.value.query).toEqual({});
    expect(apollo.pending('GetAgentOrgMemberRunProjection')).toHaveLength(0);
  });
  it('a Team member inspection commits at once, with no member read and no attempt left', async () => {
    const s = await setup();
    expect(await s.history.inspectTeamMember('prior-team', 'worker')).toMatchObject({ disposition: 'committed' });
    expect(s.team.view.getFocusedAgentRunId()).toBe('worker');
    expect(s.history.getTeamMemberInspectionAttempt('prior-team', 'worker')).toBeNull();
    expect(apollo.pending('GetTeamMemberRunProjection')).toHaveLength(0);
  });
  it('publication-only snapshot/status/input preserves Org route, prior Team focus, explicit intent and draft', async () => {
    const s = await setup();
    await s.execute({ rootSubjectKind: 'agent_org', rootRunId: 'org-run', action: 'select', memberAddress: '/team/worker' });
    const intent = s.selection.selectionIntent;
    const route = s.router.currentRoute.value.fullPath;
    const events: unknown[] = [];
    s.selection.$onAction(({ name }) => events.push(name));
    s.context.requireReopen('transport reconnect');
    const reconnect = s.orgs.openForInspection('org-run');
    await vi.waitFor(() => expect(apollo.pending('GetAgentOrgRunInspection')).toHaveLength(1));
    apollo.pending('GetAgentOrgRunInspection')[0].respond(inspectionData(true));
    await reconnect;
    // The latest stream: the stopped Org's earlier open view had its own (autobyteus-461 SR-045), retired by this reopen.
    const socket = OrgTestSocket.instances.at(-1)!;
    const view = rootView(true);
    socket.emit({ type: 'CONNECTED', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', session_id: 'publication' } });
    socket.emit({ type: 'ROOT_EXECUTION_VIEW_SNAPSHOT', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-run', root_org: view } });
    await vi.waitFor(() => expect(s.orgs.contextFor('org-run')?.phase).toBe('live'));
    let sequence = view.base_change_sequence;
    const emit = (message: unknown) => socket.emit({ type: 'ROOT_EXECUTION_EVENT', payload: {
      root_subject_kind: 'agent_org', root_run_id: 'org-run', change_sequence: ++sequence,
      event: { kind: 'agent_presentation', member_address: '/team/worker', agent_run_id: 'agent-team-worker-configured', message },
    } });
    emit({ type: 'AGENT_STATUS', payload: { status: 'running', trigger: null, tool_name: null, error_message: null, error_details: null, background_tasks_running: 0, recoverableBlock: null } });
    emit({ type: 'MEMBER_INPUT_MESSAGE', payload: { message_id: 'published-input', dedupe_key: 'published-input', content: 'published task input',
      input_origin: 'user_message', received_at: '2026-09-13T00:00:00.000Z', context_file_paths: [], sender_agent_run_id: null, parent_communication_message_id: null } });
    await vi.waitFor(() => expect(s.orgs.contextFor('org-run')!.getAgentContext('agent-team-worker-configured')!.state.currentStatus).toBe('running'));
    expect(s.router.currentRoute.value.fullPath).toBe(route);
    expect(s.selection.selectionIntent).toBe(intent); expect(events).not.toContain('beginSelectionIntent');
    expect(s.orgs.contextFor('org-run')!.selectedAddress).toBe('/team/worker');
    expect(s.orgs.contextFor('org-run')!.selectedTarget()!.context).toBe(s.orgAgent);
    expect(s.orgAgent.requirement).toBe('unsent Org draft');
    expect(s.team.view.getFocusedAgentRunId()).toBe('lead');
    expect(s.history.selectedTeamRunId).toBeNull();
  });

});
