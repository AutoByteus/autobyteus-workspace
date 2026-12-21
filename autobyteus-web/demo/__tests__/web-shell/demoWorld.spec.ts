// The demo's sample world (autobyteus-279, REQ-004): its content is consistent the way a node's records are, and every
// run answers the reads the phone makes when it opens one.
import { describe, expect, it } from 'vitest';
import { demoGraphqlHandlers } from '../../graphql';
import { DEMO_WORKSPACE_ID } from '../../graphql/definitions';
import { conversationOf } from '../../world/conversations';
import { createDemoWorld, DEMO_WORKSPACE_NAME, type DemoRun } from '../../world/DemoWorld';
import { folderFile, isFolderPath } from '../../world/folder';

const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
const agents = world.allRuns().flatMap((run) => run.agents);

describe('the demo world', () => {
  it('opens each delegated run with its work packet as a "New task" notice, never a message of the person\'s (autobyteus-677)', () => {
    const delegated = world.allRuns().filter((run) => run.delegator && !run.startedInDemo);
    expect(delegated.length).toBeGreaterThan(0);
    for (const run of delegated) {
      const [first] = conversationOf(world, run.coordinator);
      expect(first, run.key).toMatchObject({ kind: 'system_task_notification', senderId: 'system.task_delegation' });
      expect(first!.content, run.key).toContain(`sender run id "${run.delegator!.agentRunId}"`);
      expect(first!.content, run.key).toContain(run.summary);
    }
  });

  // A view's Activity is folded from its history frames' tool calls (autobyteus-688 C-1).
  it('gives every sample agent Activity, a stopped run\'s too (REQ-004)', () => {
    const without = agents.filter((agent) => !agent.run.startedInDemo
      && !conversationOf(world, agent).some((entry) => entry.kind === 'tool_call')).map((agent) => agent.key);
    expect(without).toEqual([]);
  });

  it('names only files and folders the demo folder has', () => {
    const named = agents.flatMap((agent) => conversationOf(world, agent)
      .filter((entry) => entry.kind === 'tool_call' && typeof entry.toolArgs?.path === 'string')
      .map((entry) => String(entry.toolArgs!.path)));
    const missing = [...new Set(named)].filter((path) => path !== DEMO_WORKSPACE_NAME && !folderFile(path) && !isFolderPath(path));
    expect(missing).toEqual([]);
  });

  it('answers what the phone reads when it opens each run', async () => {
    const answers: Array<Promise<unknown> | unknown> = [];
    const kindOf = (run: DemoRun) => (run.kind === 'agent' ? 'agent' : run.kind === 'team' ? 'agent_team' : 'agent_org');
    for (const run of world.allRuns()) {
      answers.push(demoGraphqlHandlers.GetRunTree({ kind: kindOf(run), runId: run.runId }, world));
      if (run.kind === 'agent') {
        answers.push(demoGraphqlHandlers.GetAgentRunResumeConfig({ runId: run.runId }, world));
        answers.push(demoGraphqlHandlers.AgentRunModelOptions({ agentRunId: run.runId }, world));
        answers.push(demoGraphqlHandlers.GetAgentRunCollaboration({ runId: run.runId }, world));
      } else if (run.kind === 'team') {
        answers.push(demoGraphqlHandlers.GetTeamRunResumeConfig({ teamRunId: run.runId }, world));
        answers.push(demoGraphqlHandlers.TeamRunModelOptions({ teamRunId: run.runId }, world));
      } else {
        answers.push(demoGraphqlHandlers.GetAgentOrgRunInspection({ orgRunId: run.runId }, world));
        answers.push(demoGraphqlHandlers.AgentOrgRunModelOptions({ orgRunId: run.runId, teamWorkspacePatches: [] }, world));
      }
    }
    answers.push(demoGraphqlHandlers.GetFolderChildren({ workspaceId: DEMO_WORKSPACE_ID, folderPath: '' }, world));
    await expect(Promise.all(answers)).resolves.toHaveLength(answers.length);
  });

  // autobyteus-83: the failed-turn card reads when a usage limit resets from the node's runtimes reading.
  it('reads the runtimes with every model able to run, and in the failed-turn scenario the failed model blocked until its reset', async () => {
    const blockedOf = (report: { agentRuntimes: Array<{ runtime: string; models?: Array<{ id: string; blocked?: unknown }> }> }) =>
      report.agentRuntimes.flatMap((entry) => (entry.models ?? []).filter((model) => model.blocked).map((model) => [entry.runtime, model.id, model.blocked]));
    const plain = (await demoGraphqlHandlers.AvailableAgentRuntimes({}, world)).availableAgentRuntimes;
    expect(plain.agentRuntimes.map((entry: { runtime: string }) => entry.runtime)).toEqual(['autobyteus', 'codex_app_server', 'claude_agent_sdk']);
    expect(blockedOf(plain)).toEqual([]);
    const failing = createDemoWorld(new Date('2026-11-19T12:00:00Z'), { failedTurns: true });
    const report = (await demoGraphqlHandlers.AvailableAgentRuntimes({}, failing)).availableAgentRuntimes;
    expect(blockedOf(report)).toEqual([['codex_app_server', 'demo/sample-codex-model', { until: '2026-11-19T15:00:00.000Z', by: 'Usage limit' }]]);
  });

  // autobyteus-771: the picker's preselection (the demo node has no Model Router: the history pick, ready at once).
  it('proposes a model of another runtime that can run now for a failed turn, never the failed model or one a usage limit holds', async () => {
    const failing = createDemoWorld(new Date('2026-11-19T12:00:00Z'), { failedTurns: true });
    const answer = (await demoGraphqlHandlers.SwitchProposal(
      { root: { kind: 'agent', runId: 'any' }, agentRunId: 'any', turnId: 'any' }, failing)).switchProposal;
    expect(answer).toMatchObject({ status: 'READY', proposedBy: 'agent_history', reason: null, routerFailure: null,
      proposal: { runtimeKind: 'autobyteus', llmModelIdentifier: 'demo/sample-model', llmConfig: {} } });
  });

  it('keeps a stopped run\'s Settings in memory, and refuses a live run\'s as the node does', async () => {
    const stopped = world.allRuns().find((run) => run.key === 'codex-1')!;
    const live = world.showcaseRun;
    const save = (run: DemoRun) => demoGraphqlHandlers.UpdateStoppedAgentRunSelection({
      input: { agentRunId: run.runId, runtimeKind: 'autobyteus', llmModelIdentifier: 'demo/sample-reasoning-model', llmConfig: null },
    }, world);
    expect((await save(live)).updateStoppedAgentRunSelection.outcome).toBe('RUN_ACTIVE');
    expect((await save(stopped)).updateStoppedAgentRunSelection.outcome).toBe('UPDATED');
    expect(stopped.coordinator.launch.llmModelIdentifier).toBe('demo/sample-reasoning-model');
    expect((await save(stopped)).updateStoppedAgentRunSelection.outcome).toBe('UNCHANGED');
  });
});

it('keeps a live demo Team idle when all its members stop and saves only the stopped member', async () => {
  const local = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
  const team = local.allRuns().find(run => run.kind === 'team' && local.statusOf(run) === 'running')!;
  const teamRunId = team.runId;
  const writer = team.agents.find(agent => agent.status === 'running')!;
  const address = '/' + writer.memberName;
  const save = async (scopeAddress: string) => (await demoGraphqlHandlers.UpdateTeamRunSelections({ input: { teamRunId,
    selectionPatches: [{ scopeKind: scopeAddress === '/' ? 'CONFIGURED_TEAM' : 'CONFIGURED_AGENT', scopeAddress,
      runtimeKind: 'autobyteus', llmModelIdentifier: 'demo/sample-reasoning-model', llmConfig: null }],
  } }, local)).updateTeamRunSelections;
  expect((await save(address)).outcome).toBe('RUN_ACTIVE');
  for (const agent of team.agents) {
    await demoGraphqlHandlers.StopTeamRunMember({ teamRunId, memberRunId: agent.agentRunId }, local);
  }
  expect(local.statusOf(team)).toBe('idle');
  expect((await save('/')).outcome).toBe('RUN_ACTIVE');
  expect((await save(address)).success).toBe(true);
  expect(writer.launch.llmModelIdentifier).toBe('demo/sample-reasoning-model');
  local.runtime.terminate(team);
  expect(local.statusOf(team)).toBe('offline');
});
