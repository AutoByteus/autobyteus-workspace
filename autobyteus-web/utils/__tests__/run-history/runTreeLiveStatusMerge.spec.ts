import { describe, expect, it } from 'vitest';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { mergeRunTreeWithLiveContexts } from '~/utils/runTreeLiveStatusMerge';
import type { RunTreeWorkspaceNode } from '~/utils/runTreeProjection';

const baseTree = (): RunTreeWorkspaceNode[] => [
  {
    workspaceId: 'workspace-alpha',
    workspaceRootPath: '/ws/a',
    workspaceName: 'Alpha',
    workspaceKind: 'filesystem',
    agents: [
      {
        agentDefinitionId: 'agent-1',
        agentName: 'Agent One',
        runs: [
          {
            runId: 'run-history-a',
            summary: 'A',
            lastActivityAt: '2026-01-01T00:00:00.000Z',
            currentStatus: AgentStatus.Offline, lastTurnFailed: false,
            lastKnownStatus: 'IDLE',
            isActive: false,
            source: 'history',
            isDraft: false,
          },
          {
            runId: 'run-history-b',
            summary: 'B',
            lastActivityAt: '2026-01-01T00:00:00.000Z',
            currentStatus: AgentStatus.Offline, lastTurnFailed: false,
            lastKnownStatus: 'IDLE',
            isActive: false,
            source: 'history',
            isDraft: false,
          },
          {
            runId: 'temp-1',
            summary: 'draft',
            lastActivityAt: '2026-01-01T00:00:00.000Z',
            currentStatus: AgentStatus.Running, lastTurnFailed: false,
            lastKnownStatus: 'ACTIVE',
            isActive: true,
            source: 'draft',
            isDraft: true,
          },
        ],
      },
    ],
  },
];

describe('runTreeLiveStatusMerge', () => {
  it('overlays only matching persisted history run ids', () => {
    const contexts = new Map<string, any>([
      [
        'run-history-b',
        {
          state: {
            currentStatus: AgentStatus.Running,
            conversation: { updatedAt: '2026-01-05T00:00:00.000Z' },
          },
        },
      ],
    ]);

    const merged = mergeRunTreeWithLiveContexts(baseTree(), contexts as Map<string, any>);
    const runA = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-a');
    const runB = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-b');
    const draft = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'temp-1');

    expect(runA?.isActive).toBe(false);
    expect(runA?.currentStatus).toBe(AgentStatus.Offline);
    expect(runA?.lastKnownStatus).toBe('IDLE');
    expect(runB?.isActive).toBe(true);
    expect(runB?.currentStatus).toBe(AgentStatus.Running);
    expect(runB?.lastKnownStatus).toBe('ACTIVE');
    expect(runB?.lastActivityAt).toBe('2026-01-05T00:00:00.000Z');
    expect(draft?.isActive).toBe(true);
    expect(draft?.lastKnownStatus).toBe('ACTIVE');
  });

  it('keeps error live contexts termination-eligible while offline contexts are inactive', () => {
    const contexts = new Map<string, any>([
      [
        'run-history-a',
        {
          state: {
            currentStatus: AgentStatus.Error,
            conversation: { updatedAt: '2026-01-02T00:00:00.000Z' },
          },
        },
      ],
      [
        'run-history-b',
        {
          state: {
            currentStatus: AgentStatus.Offline,
            conversation: { updatedAt: '2026-01-03T00:00:00.000Z' },
          },
        },
      ],
    ]);

    const tree = baseTree();
    tree[0]!.agents[0]!.runs[0]!.isActive = true;

    const merged = mergeRunTreeWithLiveContexts(tree, contexts as Map<string, any>);
    const runA = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-a');
    const runB = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-b');

    expect(runA?.isActive).toBe(true);
    expect(runA?.currentStatus).toBe(AgentStatus.Error);
    expect(runA?.lastKnownStatus).toBe('ERROR');
    expect(runB?.isActive).toBe(false);
    expect(runB?.currentStatus).toBe(AgentStatus.Offline);
    expect(runB?.lastKnownStatus).toBe('IDLE');
  });

  it('does not reactivate inactive history from error evidence in a retained context', () => {
    const contexts = new Map<string, any>([
      [
        'run-history-a',
        {
          state: {
            currentStatus: AgentStatus.Error,
            conversation: { updatedAt: '2026-01-02T00:00:00.000Z' },
          },
        },
      ],
    ]);

    const merged = mergeRunTreeWithLiveContexts(baseTree(), contexts as Map<string, any>);
    const runA = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-a');

    expect(runA?.currentStatus).toBe(AgentStatus.Error);
    expect(runA?.lastKnownStatus).toBe('ERROR');
    expect(runA?.isActive).toBe(false);
  });

  it('maps active-runtime idle live contexts to active history rows', () => {
    const contexts = new Map<string, any>([
      [
        'run-history-b',
        {
          state: {
            currentStatus: AgentStatus.Idle,
            conversation: { updatedAt: '2026-01-03T00:00:00.000Z' },
          },
        },
      ],
    ]);

    const merged = mergeRunTreeWithLiveContexts(baseTree(), contexts as Map<string, any>);
    const runB = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-b');

    expect(runB?.isActive).toBe(true);
    expect(runB?.currentStatus).toBe(AgentStatus.Idle);
    expect(runB?.lastKnownStatus).toBe('ACTIVE');
  });

  const liveContext = (firstUserText: string) => ({
    state: {
      currentStatus: AgentStatus.Running,
      conversation: {
        updatedAt: '2026-01-05T00:00:00.000Z',
        messages: [
          { type: 'user', text: firstUserText, timestamp: new Date('2026-01-01T00:00:00.000Z') },
          { type: 'ai', text: 'ok', segments: [], isComplete: true, timestamp: new Date('2026-01-01T00:01:00.000Z') },
          { type: 'user', text: 'do it', timestamp: new Date('2026-01-01T00:02:00.000Z') },
        ],
      },
    },
  });

  it('keeps a non-empty stored title over the live first user message', () => {
    const packet = 'You have a new task from Planner on node alpha.\n\nTask: Write the report';
    const tree = baseTree();
    tree[0]!.agents[0]!.runs[1]!.summary = 'Write the report';

    const merged = mergeRunTreeWithLiveContexts(tree, new Map<string, any>([['run-history-b', liveContext(packet)]]));
    const runB = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-b');

    expect(runB?.summary).toBe('Write the report');
    expect(runB?.lastActivityAt).toBe('2026-01-05T00:00:00.000Z');
    expect(runB?.isActive).toBe(true);
    expect(runB?.currentStatus).toBe(AgentStatus.Running);
  });

  it('fills an empty stored title with the live first user message', () => {
    const tree = baseTree();
    tree[0]!.agents[0]!.runs[1]!.summary = '  ';

    const merged = mergeRunTreeWithLiveContexts(
      tree,
      new Map<string, any>([['run-history-b', liveContext('Use the writer skill for this request.\n\n  First task  ')]]),
    );
    const runB = merged[0]?.agents[0]?.runs.find((run) => run.runId === 'run-history-b');

    expect(runB?.summary).toBe('First task');
    expect(runB?.isActive).toBe(true);
  });
});
