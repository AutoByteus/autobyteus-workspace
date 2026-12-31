import { nextTick, reactive } from 'vue';
import { useUserActionFormStore } from '../../userActionFormStore';
import { useUserActionAnswersStore } from '../../userActionAnswersStore';
import { useUserActionRequestsStore } from '../../userActionRequestsStore';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import type { AgentRunConfig } from '~/types/agent/AgentRunConfig';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { useActiveContextStore } from '../../activeContextStore';
import { useAgentContextsStore } from '../../agentContextsStore';
import { useAgentSelectionStore } from '../../agentSelectionStore';
import { useAgentTeamContextsStore } from '../../agentTeamContextsStore';
import { useWorkspaceStore } from '../../workspace';
import { useWindowNodeContextStore } from '../../windowNodeContextStore';
import { useAgentRunStore } from '../../agentRunStore';
import { useAgentTeamRunStore } from '../../agentTeamRunStore';
import { useAgentRunCollaborationStore } from '../../agentRunCollaborationStore';
import { buildTestTeamContext, testAgentNode } from '~/test-support/currentTeamTestFixtures';

vi.mock('~/stores/workspaceCenterViewStore', () => ({
  useWorkspaceCenterViewStore: () => ({ showChat: vi.fn() }),
}));

const createAgentContext = (runId: string): AgentContext => {
  const config: AgentRunConfig = {
    agentDefinitionId: `def-${runId}`,
    agentDefinitionName: `Agent ${runId}`,
    llmModelIdentifier: 'model-x',
    runtimeKind: 'codex_app_server',
    workspaceId: null,
    autoExecuteTools: false,
    llmConfig: null,
    isLocked: false,
  } as AgentRunConfig;
  const conversation = {
    id: runId,
    messages: [],
    createdAt: '2026-05-16T00:00:00.000Z',
    updatedAt: '2026-05-16T00:00:00.000Z',
    agentDefinitionId: config.agentDefinitionId,
  } as any;
  const context = new AgentContext(config, new AgentRunState(runId, conversation));
  context.state.currentStatus = AgentStatus.Running;
  return context;
};

const buildTeamContext = (
  members: Array<[string, AgentContext]>,
  focusedAgentRunId: string,
  isActive = true,
) => buildTestTeamContext({
  teamRunId: 'team-1',
  teamDefinitionId: 'team-def-1',
  rootChildren: members.map(([memberAddress, context]) => testAgentNode(
    memberAddress.startsWith('/') ? memberAddress : `/${memberAddress}`,
    { agentRunId: context.state.runId, currentStatus: context.state.currentStatus },
  )),
  contexts: members.map(([, context]) => ({ agentRunId: context.state.runId, context })),
  focusedAgentRunId,
  isActive,
});

describe('activeContextStore interrupt routing', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('targets the focused team member route key at click time', async () => {
    const selectionStore = useAgentSelectionStore();
    const teamContextsStore = useAgentTeamContextsStore();
    const teamRunStore = useAgentTeamRunStore();
    const activeContextStore = useActiveContextStore();

    const solutionDesigner = createAgentContext('team-1::solution_designer');
    const codeReviewer = createAgentContext('team-1::code_reviewer');
    teamContextsStore.addTeamContext(buildTeamContext([
      ['solution_designer', solutionDesigner],
      ['code_reviewer', codeReviewer],
    ], solutionDesigner.state.runId));
    selectionStore.selectRun('team-1', 'team');

    expect(activeContextStore.activeAgentContext?.state.runId).toBe('team-1::solution_designer');
    teamContextsStore.focusMember('team-1', codeReviewer.state.runId);

    const interruptFocusedMember = vi
      .spyOn(teamRunStore, 'interruptFocusedMemberGeneration')
      .mockResolvedValue({ kind: 'accepted' });

    await activeContextStore.interruptGeneration();

    expect(interruptFocusedMember).toHaveBeenCalledWith({
      teamRunId: 'team-1',
      agentRunId: 'team-1::code_reviewer',
    });
  });

  it('preserves single-agent interrupt routing', async () => {
    const selectionStore = useAgentSelectionStore();
    const agentContextsStore = useAgentContextsStore();
    const agentRunStore = useAgentRunStore();
    const teamRunStore = useAgentTeamRunStore();
    const activeContextStore = useActiveContextStore();
    const agentContext = createAgentContext('agent-run-1');

    agentContextsStore.runs.set('agent-run-1', agentContext);
    selectionStore.selectRun('agent-run-1', 'agent');

    const interruptAgent = vi.spyOn(agentRunStore, 'interruptGeneration').mockResolvedValue({ kind: 'accepted' });
    const interruptTeam = vi.spyOn(teamRunStore, 'interruptFocusedMemberGeneration');

    await activeContextStore.interruptGeneration();

    expect(interruptAgent).toHaveBeenCalledWith('agent-run-1');
    expect(interruptTeam).not.toHaveBeenCalled();
  });

  // autobyteus-925: with a draft the composer's button is Send, but a Stop asked for is still a Stop.
  it.each([
    ['typed text', { requirement: 'not sent yet', requestedSkillNames: [] }],
    ['a skill tag only', { requirement: '', requestedSkillNames: ['writer'] }],
  ])('stops a working agent whose box holds %s', async (_case, draft) => {
    const agentContext = createAgentContext('agent-run-1');
    Object.assign(agentContext, draft);
    useAgentContextsStore().runs.set('agent-run-1', agentContext);
    useAgentSelectionStore().selectRun('agent-run-1', 'agent');
    const interruptAgent = vi.spyOn(useAgentRunStore(), 'interruptGeneration').mockResolvedValue({ kind: 'accepted' });

    await useActiveContextStore().interruptGeneration();

    expect(interruptAgent).toHaveBeenCalledWith('agent-run-1');
  });

  it('routes only the exact focused AgentRun through the team target', async () => {
    const selectionStore = useAgentSelectionStore();
    const teamContextsStore = useAgentTeamContextsStore();
    const teamRunStore = useAgentTeamRunStore();
    const activeContextStore = useActiveContextStore();
    const solutionDesigner = createAgentContext('team-1::solution_designer');

    teamContextsStore.addTeamContext(buildTeamContext([
      ['solution_designer', solutionDesigner],
    ], solutionDesigner.state.runId));
    selectionStore.selectRun('team-1', 'team');

    const activeTeam = teamContextsStore.activeTeamContext!;
    activeTeam.view.focusAgent(solutionDesigner.state.runId);
    const interruptFocusedMember = vi
      .spyOn(teamRunStore, 'interruptFocusedMemberGeneration')
      .mockResolvedValue({ kind: 'accepted' });

    expect(activeContextStore.activeAgentContext?.state.runId).toBe('team-1::solution_designer');
    await activeContextStore.interruptGeneration();
    expect(interruptFocusedMember).toHaveBeenCalledWith({
      teamRunId: 'team-1',
      agentRunId: 'team-1::solution_designer',
    });
  });

  it('keeps composer context on the visible focused member even when active-execution display falls back', () => {
    const selectionStore = useAgentSelectionStore();
    const teamContextsStore = useAgentTeamContextsStore();
    const activeContextStore = useActiveContextStore();

    const solutionDesigner = createAgentContext('team-1::solution_designer');
    const deliveryEngineer = createAgentContext('team-1::delivery_engineer');
    solutionDesigner.state.currentStatus = AgentStatus.Offline;
    deliveryEngineer.state.currentStatus = AgentStatus.Offline;
    teamContextsStore.addTeamContext({
      ...buildTeamContext([
        ['solution_designer', solutionDesigner],
        ['delivery_engineer', deliveryEngineer],
      ], deliveryEngineer.state.runId, false),
    });
    selectionStore.selectRun('team-1', 'team');

    expect(teamContextsStore.activeTeamContext?.view.getFocusedMemberAddress()).toBe('/delivery_engineer');
    expect(teamContextsStore.activeExecutionFocusedMemberAddress).toBe('/delivery_engineer');
    expect(activeContextStore.activeAgentContext?.state.runId).toBe('team-1::delivery_engineer');
  });

  it('observes exact-member Team composer mutations and keeps a captured voice target isolated across focus changes', () => {
    const selectionStore = useAgentSelectionStore();
    const teamContextsStore = useAgentTeamContextsStore();
    const activeContextStore = useActiveContextStore();
    const solutionRaw = createAgentContext('team-1::solution_designer');
    const implementationRaw = createAgentContext('team-1::implementation_engineer');
    const team = buildTeamContext([
      ['solution_designer', solutionRaw],
      ['implementation_engineer', implementationRaw],
    ], solutionRaw.state.runId);
    teamContextsStore.addTeamContext(team);
    selectionStore.selectRun('team-1', 'team');

    const solution = team.view.getAgentContext(solutionRaw.state.runId)!;
    const implementation = team.view.getAgentContext(implementationRaw.state.runId)!;
    const solutionFile = {
      kind: 'workspace_path', id: 'solution-file', locator: '/tmp/solution.txt',
      displayName: 'solution.txt', type: 'Text',
    } as const;
    const solutionImage = {
      kind: 'workspace_path', id: 'solution-image', locator: '/tmp/solution.png',
      displayName: 'solution.png', type: 'Image',
    } as const;
    const implementationFile = {
      kind: 'workspace_path', id: 'implementation-file', locator: '/tmp/implementation.txt',
      displayName: 'implementation.txt', type: 'Text',
    } as const;

    expect(activeContextStore.activeAgentContext).toBe(solution);
    expect(activeContextStore.currentRequirement).toBe('');
    expect(activeContextStore.currentContextPaths).toEqual([]);
    expect(activeContextStore.submissionPending).toBe(false);
    expect(activeContextStore.currentStatus).toBe(AgentStatus.Running);

    activeContextStore.updateRequirement('Solution draft');
    activeContextStore.addContextFilePath(solutionFile);
    activeContextStore.addContextFilePath(solutionImage);
    solution.submissionPending = true;
    expect(activeContextStore.currentRequirement).toBe('Solution draft');
    expect(activeContextStore.currentContextPaths.map((attachment) => attachment.id))
      .toEqual(['solution-file', 'solution-image']);
    expect(activeContextStore.submissionPending).toBe(true);

    const capturedVoiceTarget = activeContextStore.activeAgentContext;
    teamContextsStore.focusMember('team-1', implementation.state.runId);
    expect(activeContextStore.activeAgentContext).toBe(implementation);
    expect(activeContextStore.currentRequirement).toBe('');
    expect(activeContextStore.currentContextPaths).toEqual([]);
    expect(activeContextStore.submissionPending).toBe(false);

    activeContextStore.updateRequirement('Implementation draft');
    activeContextStore.addContextFilePath(implementationFile);
    implementation.submissionPending = true;
    activeContextStore.updateRequirementForContext(
      capturedVoiceTarget,
      'Solution draft Voice transcript',
    );
    activeContextStore.removeContextFilePathForContext(capturedVoiceTarget, 0);

    expect(activeContextStore.currentRequirement).toBe('Implementation draft');
    expect(activeContextStore.currentContextPaths.map((attachment) => attachment.id))
      .toEqual(['implementation-file']);
    expect(activeContextStore.submissionPending).toBe(true);
    expect(solution.requirement).toBe('Solution draft Voice transcript');
    expect(solution.contextFilePaths.map((attachment) => attachment.id)).toEqual(['solution-image']);

    activeContextStore.clearContextFilePathsForContext(capturedVoiceTarget);
    solution.submissionPending = false;
    teamContextsStore.focusMember('team-1', solution.state.runId);
    expect(activeContextStore.activeAgentContext).toBe(capturedVoiceTarget);
    expect(activeContextStore.currentRequirement).toBe('Solution draft Voice transcript');
    expect(activeContextStore.currentContextPaths).toEqual([]);
    expect(activeContextStore.submissionPending).toBe(false);
    expect(implementation.requirement).toBe('Implementation draft');
    expect(implementation.contextFilePaths.map((attachment) => attachment.id))
      .toEqual(['implementation-file']);
    expect(implementation.submissionPending).toBe(true);
  });

  it('CR-461-057: while a delegated run selected under an agent run opens, the view has no target, never the delegator\'s own; then the run\'s own', () => {
    const selectionStore = useAgentSelectionStore();
    const agentContextsStore = useAgentContextsStore();
    const collaboration = useAgentRunCollaborationStore();
    const activeContextStore = useActiveContextStore();
    const manager = createAgentContext('manager-run');
    agentContextsStore.runs.set('manager-run', manager);
    agentContextsStore.runs.set('other-run', createAgentContext('other-run'));
    const childTarget = vi.spyOn(collaboration, 'childTargetFor').mockReturnValue(null);
    const opening = vi.spyOn(collaboration, 'isSelectedChildOpening').mockReturnValue(false);
    /** Selects the Manager's run afresh, so the target is read again with the selection's current state. */
    const reselect = () => { selectionStore.selectRun('other-run', 'agent'); void activeContextStore.activeWorkspaceTarget; selectionStore.selectRun('manager-run', 'agent'); };
    reselect();
    expect(activeContextStore.activeWorkspaceTarget?.context.state.runId).toBe('manager-run');
    // The worker's row is selected; its own run is opening (after the delegator's Stop and the view's reconnect, C3-06).
    opening.mockReturnValue(true);
    reselect();
    expect(activeContextStore.activeWorkspaceTarget).toBeNull();
    // Text typed meanwhile cannot go to the delegator's draft (and so cannot be sent to it).
    activeContextStore.updateRequirement('Status of the notes?');
    expect(agentContextsStore.runs.get('manager-run')!.requirement).toBe('');
    // Once the worker's run is open, it is the target, with its own draft.
    const worker = createAgentContext('worker-run');
    opening.mockReturnValue(false);
    childTarget.mockReturnValue({ kind: 'agent_run_task_agent', viewRun: { runId: 'manager-run' }, address: '/worker', agentRunId: 'worker-run',
      access: 'live', context: worker, workspaceRootPath: null, browse: { kind: 'run', runId: 'worker-run' },
      interaction: { send: vi.fn(), interrupt: vi.fn(), decideTool: vi.fn() } } as never);
    reselect();
    expect(activeContextStore.activeWorkspaceTarget?.context.state.runId).toBe('worker-run');
    activeContextStore.updateRequirement('Status of the notes?');
    expect(worker.requirement).toBe('Status of the notes?');
    expect(agentContextsStore.runs.get('manager-run')!.requirement).toBe('');
  });

  it('preserves observable standalone Agent draft clearing and transcript insertion', () => {
    const selectionStore = useAgentSelectionStore();
    const agentContextsStore = useAgentContextsStore();
    const activeContextStore = useActiveContextStore();
    agentContextsStore.runs.set('agent-run-standalone', createAgentContext('agent-run-standalone'));
    selectionStore.selectRun('agent-run-standalone', 'agent');
    const standalone = agentContextsStore.runs.get('agent-run-standalone')!;

    expect(activeContextStore.activeAgentContext).toBe(standalone);
    expect(activeContextStore.currentRequirement).toBe('');
    activeContextStore.updateRequirement('Standalone draft');
    expect(activeContextStore.currentRequirement).toBe('Standalone draft');
    activeContextStore.updateRequirementForContext(standalone, 'Standalone draft Voice transcript');
    expect(activeContextStore.currentRequirement).toBe('Standalone draft Voice transcript');
    standalone.requirement = '';
    expect(activeContextStore.currentRequirement).toBe('');
  });

  it('retains isolated standalone Agent drafts across new and existing run selection', () => {
    const selectionStore = useAgentSelectionStore();
    const agentContextsStore = useAgentContextsStore();
    const activeContextStore = useActiveContextStore();
    const newRun = createAgentContext('temp-agent-new');
    const existingRun = createAgentContext('agent-existing');
    agentContextsStore.runs.set(newRun.state.runId, newRun);
    agentContextsStore.runs.set(existingRun.state.runId, existingRun);

    selectionStore.selectRun(newRun.state.runId, 'agent');
    activeContextStore.updateRequirement('New Agent draft');
    activeContextStore.addContextFilePath({
      kind: 'workspace_path', id: 'new-agent-file', locator: '/tmp/new-agent.txt',
      displayName: 'new-agent.txt', type: 'Text',
    });
    selectionStore.selectRun(existingRun.state.runId, 'agent');
    activeContextStore.updateRequirement('Existing Agent draft');
    activeContextStore.addContextFilePath({
      kind: 'workspace_path', id: 'existing-agent-file', locator: '/tmp/existing-agent.txt',
      displayName: 'existing-agent.txt', type: 'Text',
    });

    selectionStore.selectRun(newRun.state.runId, 'agent');
    expect(activeContextStore.activeAgentContext?.state.runId).toBe(newRun.state.runId);
    expect(activeContextStore.currentRequirement).toBe('New Agent draft');
    expect(activeContextStore.currentContextPaths.map((file) => file.id)).toEqual(['new-agent-file']);
    selectionStore.selectRun(existingRun.state.runId, 'agent');
    expect(activeContextStore.activeAgentContext?.state.runId).toBe(existingRun.state.runId);
    expect(activeContextStore.currentRequirement).toBe('Existing Agent draft');
    expect(activeContextStore.currentContextPaths.map((file) => file.id)).toEqual(['existing-agent-file']);
  });

  it('retains isolated Team member drafts across new and existing root selection', () => {
    const selectionStore = useAgentSelectionStore();
    const teamContextsStore = useAgentTeamContextsStore();
    const activeContextStore = useActiveContextStore();
    const newMember = createAgentContext('temp-team-new::coordinator');
    const existingMember = createAgentContext('team-existing::coordinator');
    const newTeam = buildTestTeamContext({
      teamRunId: 'temp-team-new', coordinatorAddress: '/coordinator',
      rootChildren: [testAgentNode('/coordinator', { agentRunId: newMember.state.runId })],
      contexts: [{ agentRunId: newMember.state.runId, context: newMember }],
    });
    const existingTeam = buildTestTeamContext({
      teamRunId: 'team-existing', coordinatorAddress: '/coordinator',
      rootChildren: [testAgentNode('/coordinator', { agentRunId: existingMember.state.runId })],
      contexts: [{ agentRunId: existingMember.state.runId, context: existingMember }],
    });
    teamContextsStore.addTeamContext(newTeam);
    teamContextsStore.addTeamContext(existingTeam);

    selectionStore.selectRun('temp-team-new', 'team');
    activeContextStore.updateRequirement('New Team draft');
    activeContextStore.addContextFilePath({
      kind: 'workspace_path', id: 'new-team-file', locator: '/tmp/new-team.txt',
      displayName: 'new-team.txt', type: 'Text',
    });
    selectionStore.selectRun('team-existing', 'team');
    activeContextStore.updateRequirement('Existing Team draft');
    activeContextStore.addContextFilePath({
      kind: 'workspace_path', id: 'existing-team-file', locator: '/tmp/existing-team.txt',
      displayName: 'existing-team.txt', type: 'Text',
    });

    selectionStore.selectRun('temp-team-new', 'team');
    expect(activeContextStore.activeAgentContext?.state.runId).toBe(newMember.state.runId);
    expect(activeContextStore.currentRequirement).toBe('New Team draft');
    expect(activeContextStore.currentContextPaths.map((file) => file.id)).toEqual(['new-team-file']);
    selectionStore.selectRun('team-existing', 'team');
    expect(activeContextStore.activeAgentContext?.state.runId).toBe(existingMember.state.runId);
    expect(activeContextStore.currentRequirement).toBe('Existing Team draft');
    expect(activeContextStore.currentContextPaths.map((file) => file.id)).toEqual(['existing-team-file']);
  });
});


describe('activeContextStore selected workspace recovery', () => {
  beforeEach(() => setActivePinia(createPinia()));
  const setup = () => {
    const team = buildTestTeamContext({ teamRunId: 'team-1', rootChildren: [
      testAgentNode('/B', { agentRunId: 'member-B', workspaceRootPath: '/owned/B' }),
      testAgentNode('/C', { agentRunId: 'member-C', workspaceRootPath: '/owned/C' }),
    ], focusedAgentRunId: 'member-B' });
    useAgentTeamContextsStore().addTeamContext(team);
    useAgentSelectionStore().selectRun('team-1', 'team');
    const active = useActiveContextStore();
    const target = active.activeWorkspaceTarget!;
    target.context.config.workspaceId = null;
    target.context.config.workspaceMetadata = null;
    return { active, target, team: useAgentTeamContextsStore().activeTeamContext! };
  };
  const metadata = { workspaceId: 'B', workspaceRootPath: '/owned/B', displayName: 'B', kind: 'filesystem' as const };

  it('publishes only exact selected source metadata into existing config fields', async () => {
    const { active, target } = setup();
    const workspace = useWorkspaceStore();
    const resolve = vi.spyOn(workspace, 'resolveWorkspaceMetadataByRootPath').mockResolvedValue(metadata);
    const register = vi.spyOn(workspace, 'ensureWorkspaceMetadata');
    expect(target.workspaceRootPath).toBe('/owned/B');
    expect(await active.resolveWorkspaceMetadataForTarget(target)).toEqual(metadata);
    expect(resolve).toHaveBeenCalledWith('/owned/B');
    expect(target.context.config).toMatchObject({ workspaceId: 'B', workspaceMetadata: metadata });
    expect(register).not.toHaveBeenCalled();
  });

  for (const change of ['selection', 'root', 'node', 'wrong-metadata', 'conflicting-id'] as const) {
    it(`does not fill a stale or mismatched projection: ${change}`, async () => {
      const { active, target, team } = setup();
      let complete!: (value: typeof metadata) => void;
      vi.spyOn(useWorkspaceStore(), 'resolveWorkspaceMetadataByRootPath').mockImplementation(() => new Promise(resolve => { complete = resolve }));
      const pending = active.resolveWorkspaceMetadataForTarget(target);
      if (change === 'selection') team.view.focusAgent('member-C');
      if (change === 'node') useWindowNodeContextStore().bindNodeContext('remote', 'http://127.0.0.1:9876');
      if (change === 'root') {
        const tree = JSON.parse(JSON.stringify(team.view.getExecutionTree()));
        tree.root_team.members[0].launch_configuration.workspace_root_path = '/owned/C';
        expect(team.view.applySnapshot({ type: 'TEAM_EXECUTION_VIEW_SNAPSHOT', payload: {
          root_team_run_id: 'team-1', base_change_sequence: 1, live_sequence_id: 'live-1', last_message_change_sequence: 0, execution_tree: tree,
          agent_input_states: [], agent_statuses: team.view.listAgentContextEntries().map(entry => ({
            agent_run_id: entry.agentRunId, member_address: entry.memberAddress,
            status: 'offline', background_tasks_running: 0, last_turn_failed: false, trigger: null, tool_name: null, error_message: null, error_details: null, recoverableBlock: null,
          })),
        } }).disposition).toBe('applied');
      }
      if (change === 'conflicting-id') target.context.config.workspaceId = 'C';
      complete(change === 'wrong-metadata' ? { ...metadata, workspaceRootPath: '/owned/C' } : metadata);
      expect(await pending).toBeNull();
      expect(target.context.config.workspaceMetadata).toBeNull();
      expect(team.view.getAgentContext('member-C')!.config.workspaceId).toBeNull();
    });
  }

  it('gets a standalone root only from its own known ID cache', () => {
    const context = createAgentContext('agent-B');
    context.config.workspaceId = 'B';
    useWorkspaceStore().cacheWorkspaceMetadata(metadata);
    useAgentContextsStore().runs.set('agent-B', context);
    useAgentSelectionStore().selectRun('agent-B', 'agent');
    expect(useActiveContextStore().activeWorkspaceTarget?.workspaceRootPath).toBe('/owned/B');
  });
});

describe('activeRunRoot follows the conversation binding, not the view that opened it (CR-001)', () => {
  beforeEach(() => { setActivePinia(createPinia()); });

  const agent = { kind: 'run', runId: 'worker' };
  const team = { kind: 'teamMember', teamRunId: 'task-team', agentRunId: 'worker', memberAddress: '/worker' };
  const org = { kind: 'agentOrgMember', orgRunId: 'org', agentRunId: 'worker', memberAddress: '/worker' };
  const peer = { kind: 'peerRun', nodeId: 'other', runId: 'remote', agentRunId: 'worker' };
  it.each([
    ['standalone_agent', agent, { kind: 'agent', runId: 'worker' }],
    ['standalone_team_member', team, { kind: 'agent_team', runId: 'task-team' }],
    ['standalone_team_member', agent, { kind: 'agent', runId: 'worker' }],
    ['agent_org_direct_agent', org, { kind: 'agent_org', runId: 'org' }],
    ['agent_org_team_member', org, { kind: 'agent_org', runId: 'org' }],
    ['agent_run_task_agent', agent, { kind: 'agent', runId: 'worker' }],
    ['agent_run_task_team_member', team, { kind: 'agent_team', runId: 'task-team' }],
    ['agent_org_task_agent', agent, { kind: 'agent', runId: 'worker' }],
    ['agent_org_task_team_member', team, { kind: 'agent_team', runId: 'task-team' }],
    ['agent_org_task_agent', peer, null],
  ] as const)('%s browsing %j', (kind, browse, expected) => {
    const active = useActiveContextStore();
    expect(active.activeRunRoot).toBeNull();
    // Supply the selected target at the workspace boundary, with distinct owner and view identities.
    useAgentContextsStore().runs.set('parent', createAgentContext('parent'));
    vi.spyOn(useAgentRunCollaborationStore(), 'childTargetFor').mockReturnValue({
      kind, browse, context: createAgentContext('worker'), access: 'live',
      viewRun: { runId: 'parent' }, root: { orgRunId: 'org' }, team: { rootKind: 'agent_team', rootRunId: 'parent-team' },
    } as never);
    useAgentSelectionStore().selectRun('parent', 'agent');
    expect(active.activeRunRoot).toEqual(expected);
    expect(active.canContinueFailedTurn('worker')).toBe(expected !== null);
  });
});

describe('sending an answer', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    const context = createAgentContext('agent');
    context.requirement = 'my own words';
    useAgentContextsStore().runs.set('agent', context);
    useAgentSelectionStore().selectRun('agent', 'agent');
    ask('a');
  });
  const ask = (requestId: string) => useUserActionRequestsStore().applyMessage({ type: 'USER_ACTION_REQUESTS',
    payload: { requests: [{ requestId, agentRunId: 'agent', runIds: ['agent'] }] } });

  it('appends own answers with their places to the composer and closes only the request it sent for', async () => {
    const draft = useUserActionAnswersStore().draftOf({ id: 'a', action: 'answer_questions', questions: [{ text: 'Where?' }, { text: 'Why?', recommended: 'Not mine' }] }, 'agent');
    draft.answers[0] = 'Here';
    const send = vi.spyOn(useAgentRunStore(), 'sendUserInputAndSubscribe').mockImplementation(async () => {
      expect(draft.sending).toBe('message');
      ask('b');
      return 'delivered';
    });
    const active = useActiveContextStore();
    await active.send();
    expect(send).toHaveBeenCalledWith({ text: 'my own words\n\n[Answers to your request_user_action]\n> Where?\nHere\n\n> Why?\n(no answer)',
      attachments: [], draft: { requirement: 'my own words', requestedMentions: [], requestedSkillNames: [] } });
    expect(active.openRequestId).toBe('b');
  });

  it('keeps the request and its answers open when a box message is not delivered', async () => {
    const entry = useUserActionAnswersStore().draftOf({ id: 'a', action: 'answer_questions', questions: [{ text: 'Where?' }] }, 'agent');
    entry.answers[0] = 'Here';
    const send = vi.spyOn(useAgentRunStore(), 'sendUserInputAndSubscribe').mockResolvedValue('not_delivered');
    const active = useActiveContextStore();
    await active.send();
    expect(send).toHaveBeenCalledOnce();
    expect(active.openRequestId).toBe('a');
    expect(useUserActionAnswersStore().entries.get('a')?.draft.answers[0]).toBe('Here');
  });

  it.each(['delivered', 'not_delivered'] as const)('keeps an Org draft through reconnects before and during Send (%s)', async outcome => {
    const id = 'ua_1234567890';
    ask(id);
    const context = createAgentContext('agent');
    context.requirement = '';
    context.state.conversation.messages.push({ type: 'ai', segments: [{
      type: 'tool_call', toolName: 'request_user_action', status: 'success', result: { request_id: id },
      arguments: { action: 'answer_questions', questions: [{ text: 'Which?', choices: ['A', 'B'] }, { text: 'Why?' }] },
    }] } as never);
    let resolve!: (outcome: string) => void;
    const target = reactive({
      kind: 'agent_org_direct_agent', browse: { kind: 'agentOrgMember', orgRunId: 'org', agentRunId: 'agent' },
      context, access: 'live', interaction: { send: () => new Promise<string>(r => { resolve = r; }) },
    });
    vi.spyOn(useAgentRunCollaborationStore(), 'childTargetFor').mockReturnValue(target as never);
    const active = useActiveContextStore();
    const form = useUserActionFormStore();
    const entries = useUserActionAnswersStore().entries;
    const draft = entries.get(id)!.draft;
    draft.answers = { 0: ['B'], 1: 'my words' };
    const reconnect = async () => {
      for (const access of ['read_only', 'live']) {
        target.access = access;
        await nextTick();
        expect(active.openRequestId).toBe(id);
        expect(form.formRequestId).toBe(id);
        expect(entries.get(id)?.draft.answers).toEqual({ 0: ['B'], 1: 'my words' });
        expect(active.currentRequirement).toBe('');
      }
    };
    await reconnect();
    const result = active.sendAnswer('agent', 'text');
    expect(draft.sending).toBe('answer');
    await reconnect();
    useUserActionRequestsStore().applyMessage({ type: 'USER_ACTION_REQUESTS', payload: { requests: [] } });
    await nextTick();
    expect(form.formRequestId).toBe(id);
    expect(entries.has(id)).toBe(true);
    resolve(outcome);
    await result;
    expect(draft.sending).toBeNull();
    expect(entries.has(id)).toBe(false);
    expect(form.formRequestId).toBeNull();
    expect(active.currentRequirement).toBe('');
    form.$dispose();
  });

  it('checks the shown agent and pending state, keeps the request on refusal and sends without the box', async () => {
    const send = vi.spyOn(useAgentRunStore(), 'sendUserInputAndSubscribe').mockResolvedValueOnce('not_delivered').mockResolvedValue('delivered');
    const active = useActiveContextStore();
    await active.sendAnswer('other', 'answer');
    active.activeAgentContext!.submissionPending = true;
    await active.sendAnswer('agent', 'answer');
    expect(send).not.toHaveBeenCalled();
    active.activeAgentContext!.submissionPending = false;
    await active.sendAnswer('agent', 'answer');
    expect(active.openRequestId).toBe('a');
    await active.sendAnswer('agent', 'answer');
    expect(send).toHaveBeenCalledWith({ text: 'answer', attachments: [], draft: null });
    expect(active.currentRequirement).toBe('my own words');
    expect(active.openRequestId).toBeNull();
  });
});
