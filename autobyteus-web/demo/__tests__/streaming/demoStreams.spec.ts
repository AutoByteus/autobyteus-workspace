// Every message of every demo stream passes the client's own parser (autobyteus-279, design spec Verification Plan):
// each run's view is opened, a message is sent to its agents and the scripted turns play to the end. The streams build
// their messages with the contract schemas already; this checks them again from the client's side, and that the demo
// logs no error (it is loud about anything it cannot answer).
import {
  CollaborationStreamServerMessageSchema,
  runStatusServerMessageSchema,
} from '@autobyteus/collaboration-stream-contracts';
import { teamStreamServerMessageSchema } from '@autobyteus/team-stream-contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseAgentStreamMessage } from '~/services/agentStreaming/protocol/agentStreamEnvelope';
import { DEMO_ORIGIN } from '../../demoIdentity';
import { openDemoStream } from '../../streams';
import { createDemoWorld, type DemoAgent, type DemoRun, type DemoWorld } from '../../world/DemoWorld';
import { DEMO_HANDOVER_PREFACE } from '../../world/content/runs';
import { addressOf } from '../../world/projections';

type Opened = { sent: string[]; send: (message: unknown) => void };

const open = (world: DemoWorld, path: string): Opened => {
  const sent: string[] = [];
  const session = openDemoStream(new URL(path, DEMO_ORIGIN.replace(/^http/, 'ws')), world, (data) => sent.push(String(data)), () => undefined);
  if (!session) throw new Error(`no stream for ${path}`);
  session.opened?.();
  return { sent, send: (message) => session.received(JSON.stringify(message)) };
};

let ids = 0;
const message = (content = 'How is it going?') => ({ content, message_id: `test-message-${(ids += 1)}`, dedupe_key: `test-dedupe-${ids}` });

describe('the demo streams', () => {
  let errors: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.useFakeTimers();
    errors = vi.spyOn(console, 'error');
  });
  afterEach(() => {
    vi.useRealTimers();
    errors.mockRestore();
  });

  const playOut = () => vi.advanceTimersByTime(60_000);

  it('/ws/agent: every agent run, opened, sent to and played out, parses as the client parses it', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const runs = world.allRuns().filter((run) => run.kind === 'agent');
    const streams = runs.map((run) => open(world, `/ws/agent/${run.runId}`));
    streams.forEach((stream) => stream.send({ type: 'SEND_MESSAGE', payload: message() }));
    playOut();
    const all = streams.flatMap((stream) => stream.sent);
    expect(all.length).toBeGreaterThan(runs.length * 10);
    for (const raw of all) expect(() => parseAgentStreamMessage(raw)).not.toThrow();
    expect(errors).not.toHaveBeenCalled();
  });

  // autobyteus-83: a stopped run whose latest turn failed reads Error beside `offline`, replays its failure, and its Continue works.
  it('/ws/agent: a failed, stopped run replays its failure; its Continue takes it once and plays a turn without a message of the person\'s', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'), { failedTurns: true });
    const run = world.allRuns().find((item) => item.key === 'codex-1')!;
    const stream = open(world, `/ws/agent/${run.runId}`);
    const parsed = () => stream.sent.map((raw) => parseAgentStreamMessage(raw) as { type: string; payload: Record<string, unknown> });
    expect(parsed().find((frame) => frame.type === 'AGENT_STATUS')!.payload).toMatchObject({ status: 'offline', last_turn_failed: true });
    const snapshot = parsed().find((frame) => frame.type === 'AGENT_STREAM_SNAPSHOT')!.payload as { frames: Array<{ type: string }> };
    expect(snapshot.frames.map((frame) => frame.type).filter((type) => type === 'TURN_FAILED' || type === 'ERROR')).toEqual(['TURN_FAILED', 'ERROR']);

    const before = stream.sent.length;
    stream.send({ type: 'CONTINUE_TURN', payload: { turn_id: 'turn-1', switch_to: null } });
    playOut();
    const after = stream.sent.slice(before).map((raw) => parseAgentStreamMessage(raw) as { type: string; payload: Record<string, unknown> });
    expect(after.find((frame) => frame.type === 'CONTINUE_TURN_RESULT')!.payload).toEqual({ agent_run_id: run.runId, turn_id: 'turn-1', outcome: 'accepted', reason: null });
    const plainNotice = after.find((frame) => frame.type === 'SYSTEM_TASK_NOTIFICATION' && frame.payload.sender_id === 'system.failed_turn_continue');
    expect(plainNotice).toBeDefined();
    // A plain Continue (no switch) carries no hand-over: no preface (REQ-011).
    expect(plainNotice!.payload).not.toHaveProperty('preface');
    expect(after.some((frame) => frame.type === 'USER_MESSAGE')).toBe(false);
    expect(after.filter((frame) => frame.type === 'AGENT_STATUS').every((frame) => frame.payload.last_turn_failed === false)).toBe(true);
    expect(after.some((frame) => frame.type === 'TURN_COMPLETED')).toBe(true);

    // One continue per failure: a second click finds nothing to continue.
    const beforeSecond = stream.sent.length;
    stream.send({ type: 'CONTINUE_TURN', payload: { turn_id: 'turn-1', switch_to: null } });
    expect(parsed().slice(-(stream.sent.length - beforeSecond))[0]!.payload).toMatchObject({ outcome: 'not_continuable' });
    expect(errors).not.toHaveBeenCalled();
  });

  // autobyteus-83: Switch and continue: the agent's launch changes, the marker row comes before the continue notice.
  it('/ws/agent: a Continue with switch_to changes the launch, writes the switch marker before the continue notice, and takes the failure once', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'), { failedTurns: true });
    const run = world.allRuns().find((item) => item.key === 'codex-1')!;
    const stream = open(world, `/ws/agent/${run.runId}`);
    const before = stream.sent.length;
    stream.send({ type: 'CONTINUE_TURN', payload: { turn_id: 'turn-1', switch_to: { runtime_kind: 'claude_agent_sdk', llm_model_identifier: 'demo/sample-claude-model' } } });
    playOut();
    const after = stream.sent.slice(before).map((raw) => parseAgentStreamMessage(raw) as { type: string; payload: Record<string, unknown> });
    expect(after.find((frame) => frame.type === 'CONTINUE_TURN_RESULT')!.payload).toMatchObject({ outcome: 'accepted' });
    const notices = after.filter((frame) => frame.type === 'SYSTEM_TASK_NOTIFICATION').map((frame) => [frame.payload.sender_id, frame.payload.content]);
    expect(notices).toEqual([
      ['system.runtime_handover', 'Agent runtime changed from Codex App Server (demo/sample-codex-model) to Claude Agent SDK (demo/sample-claude-model).'],
      ['system.failed_turn_continue', 'Continue the task where it was left off.'],
    ]);
    expect(run.coordinator.launch).toMatchObject({ runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'demo/sample-claude-model' });
    // After a switch the continue row carries the hand-over the agent read in front of it, live and in the stored history (REQ-011).
    const continued = after.find((frame) => frame.type === 'SYSTEM_TASK_NOTIFICATION' && frame.payload.sender_id === 'system.failed_turn_continue')!;
    expect(continued.payload.preface).toBe(DEMO_HANDOVER_PREFACE);
    const reopened = open(world, `/ws/agent/${run.runId}`);
    const snapshot = reopened.sent.map((raw) => parseAgentStreamMessage(raw) as { type: string; payload: Record<string, unknown> })
      .find((frame) => frame.type === 'AGENT_STREAM_SNAPSHOT')!.payload as { frames: Array<{ type: string; payload: Record<string, unknown> }> };
    expect(snapshot.frames.find((frame) => frame.type === 'SYSTEM_TASK_NOTIFICATION' && frame.payload.sender_id === 'system.failed_turn_continue')!.payload.preface)
      .toBe(DEMO_HANDOVER_PREFACE);
    expect(after.some((frame) => frame.type === 'USER_MESSAGE')).toBe(false);
  });

  it('/ws/agent: a switch within one runtime says the model changed', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'), { failedTurns: true });
    const run = world.allRuns().find((item) => item.key === 'codex-1')!;
    const stream = open(world, `/ws/agent/${run.runId}`);
    const before = stream.sent.length;
    stream.send({ type: 'CONTINUE_TURN', payload: { turn_id: 'turn-1', switch_to: { runtime_kind: 'codex_app_server', llm_model_identifier: 'demo/sample-codex-mini' } } });
    playOut();
    const marker = stream.sent.slice(before).map((raw) => parseAgentStreamMessage(raw) as { type: string; payload: Record<string, unknown> })
      .find((frame) => frame.type === 'SYSTEM_TASK_NOTIFICATION' && frame.payload.sender_id === 'system.runtime_handover');
    expect(marker!.payload.content).toBe('Model changed from demo/sample-codex-model to demo/sample-codex-mini.');
  });

  it('/ws/agent: a switch to the model the node does not offer is refused in its words, and nothing changes (TR-008)', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'), { failedTurns: true });
    const run = world.allRuns().find((item) => item.key === 'codex-1')!;
    const stream = open(world, `/ws/agent/${run.runId}`);
    const before = stream.sent.length;
    stream.send({ type: 'CONTINUE_TURN', payload: { turn_id: 'turn-1', switch_to: { runtime_kind: 'codex_app_server', llm_model_identifier: 'demo/sample-codex-fast' } } });
    playOut();
    const frames = stream.sent.slice(before).map((raw) => parseAgentStreamMessage(raw) as { type: string; payload: Record<string, unknown> });
    expect(frames.find((frame) => frame.type === 'CONTINUE_TURN_RESULT')!.payload).toMatchObject({ outcome: 'switch_refused', reason: 'Sample Codex fast is not available on this node right now.' });
    expect(frames.some((frame) => frame.type === 'SYSTEM_TASK_NOTIFICATION')).toBe(false);
    // the failure stays open: a second pick continues
    stream.send({ type: 'CONTINUE_TURN', payload: { turn_id: 'turn-1', switch_to: { runtime_kind: 'codex_app_server', llm_model_identifier: 'demo/sample-codex-mini' } } });
    playOut();
    expect(stream.sent.slice(before).map((raw) => parseAgentStreamMessage(raw) as { type: string; payload: Record<string, unknown> })
      .filter((frame) => frame.type === 'CONTINUE_TURN_RESULT').map((frame) => frame.payload.outcome)).toEqual(['switch_refused', 'accepted']);
  });

  it('the default demo has no failed turn: no run reads Error and no history holds a failure', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const stream = open(world, `/ws/agent/${world.allRuns().find((item) => item.key === 'codex-1')!.runId}`);
    expect(stream.sent.join('')).not.toContain('last_turn_failed":true');
    expect(stream.sent.join('')).not.toContain('TURN_FAILED');
  });

  it('/ws/run-status: a Team whose member failed and stopped carries the flag on the member and on the run, status still offline', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'), { failedTurns: true });
    const team = world.allRuns().find((item) => item.key === 'support-team-1')!;
    const status = open(world, '/ws/run-status');
    status.send({ type: 'SUBSCRIBE', payload: { runs: [{ kind: 'agent_team', runId: team.runId }] } });
    const snapshot = status.sent.map((raw) => JSON.parse(raw)).find((frame) => frame.type === 'RUN_STATUS_SNAPSHOT');
    const run = snapshot.payload.runs[0];
    expect(run).toMatchObject({ status: 'offline', lastTurnFailed: true });
    expect(run.agents.map((agent: { agentRunId: string; status: string; lastTurnFailed: boolean }) => [agent.status, agent.lastTurnFailed])).toEqual([['offline', true], ['offline', false]]);
  });

  // autobyteus-738 D-4: a Team's or Org's member on its own stream, named with its root (688 C-6), as the node serves it.
  describe('/ws/agent: a member named with its root', () => {
    type Session = { sent: Array<{ type: string; payload: Record<string, unknown> }>; closed: number[]; send: (message: unknown) => void };
    const openMember = (world: DemoWorld, path: string): Session => {
      const sent: string[] = [];
      const closed: number[] = [];
      const session = openDemoStream(new URL(path, DEMO_ORIGIN.replace(/^http/, 'ws')), world, (data) => sent.push(String(data)), (code) => closed.push(code));
      if (!session) throw new Error(`no stream for ${path}`);
      session.opened?.();
      return {
        get sent() { return sent.map((raw) => parseAgentStreamMessage(raw) as unknown as { type: string; payload: Record<string, unknown> }); },
        closed,
        send: (message) => session.received(JSON.stringify(message)),
      };
    };
    const memberPath = (agent: DemoAgent, rootKind: string, rootRunId: string) =>
      `/ws/agent/${agent.agentRunId}?root_kind=${rootKind}&root_run_id=${encodeURIComponent(rootRunId)}`;
    const rootKindOf = (run: DemoRun) => (run.kind === 'team' ? 'agent_team' : 'agent_org');

    it.each(['team', 'org'] as const)('every member of every %s opens: CONNECTED, its status, its snapshot with its history', (kind) => {
      const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
      const roots = world.allRuns().filter((run) => run.kind === kind);
      expect(roots.length).toBeGreaterThan(0);
      for (const root of roots) {
        for (const agent of root.agents) {
          const stream = openMember(world, memberPath(agent, rootKindOf(root), root.runId));
          vi.advanceTimersByTime(0);
          const [connected, status, snapshot] = stream.sent;
          expect(connected).toMatchObject({ type: 'CONNECTED', payload: { agent_id: agent.agentRunId } });
          expect(status).toMatchObject({ type: 'AGENT_STATUS', payload: { status: agent.status } });
          expect(snapshot!.type).toBe('AGENT_STREAM_SNAPSHOT');
          expect((snapshot!.payload.frames as unknown[]).length).toBeGreaterThan(0);
          expect(stream.closed).toEqual([]);
        }
      }
      expect(errors).not.toHaveBeenCalled();
    });

    it('a message sent to a Team member on the Team stream comes back as its frames on its own stream (AC-004)', () => {
      const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
      const team = world.allRuns().find((run) => run.kind === 'team' && run.agents.length > 1)!;
      const member = team.agents[1]!;
      const own = openMember(world, memberPath(member, 'agent_team', team.runId));
      const before = own.sent.length;
      open(world, `/ws/agent-team/${team.runId}`).send({ type: 'SEND_MESSAGE',
        payload: { ...message(), context_file_paths: [], image_urls: [], agent_run_id: member.agentRunId } });
      playOut();
      const after = own.sent.slice(before);
      expect(after.some((item) => item.type === 'SEGMENT_CONTENT' || item.type === 'SEGMENT_START')).toBe(true);
      expect(errors).not.toHaveBeenCalled();
    });

    it('an Org member streams its frames too', () => {
      const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
      const org = world.allRuns().find((run) => run.kind === 'org')!;
      const member = org.agents[0]!;
      const own = openMember(world, memberPath(member, 'agent_org', org.runId));
      const before = own.sent.length;
      open(world, `/ws/agent-org/${org.runId}`).send({ type: 'SEND_MESSAGE', payload: { root_subject_kind: 'agent_org', root_run_id: org.runId,
        ...message(), target_agent_run_id: member.agentRunId, command_id: 'c-member', context_file_paths: [], image_urls: [] } });
      playOut();
      expect(own.sent.slice(before).some((item) => item.type === 'SEGMENT_CONTENT' || item.type === 'SEGMENT_START')).toBe(true);
      expect(errors).not.toHaveBeenCalled();
    });

    it('a command on a member stream is refused with COMMAND_NOT_ON_MEMBER_STREAM and nothing is sent', () => {
      const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
      const team = world.allRuns().find((run) => run.kind === 'team' && run.agents.every((agent) => agent.status === 'offline'))!;
      const member = team.agents[0]!;
      const stream = openMember(world, memberPath(member, 'agent_team', team.runId));
      const before = stream.sent.length;
      stream.send({ type: 'SEND_MESSAGE', payload: message() });
      stream.send({ type: 'INTERRUPT_GENERATION', payload: { command_id: 'c-stop' } });
      playOut();
      const after = stream.sent.slice(before);
      expect(after.map((item) => [item.type, item.payload.code])).toEqual([
        ['ERROR', 'COMMAND_NOT_ON_MEMBER_STREAM'], ['ERROR', 'COMMAND_NOT_ON_MEMBER_STREAM'],
      ]);
      expect(after[0]!.payload).toMatchObject({ error_scope: null, error_effect: null, turn_id: null });
      expect(world.statusOf(team)).toBe('offline');
    });

    it('a root of the wrong kind, another root, one of the two parameters, or an unknown member: not found (4004)', () => {
      const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
      const team = world.allRuns().find((run) => run.kind === 'team')!;
      const otherTeam = world.allRuns().find((run) => run.kind === 'team' && run !== team)!;
      const member = team.agents[0]!;
      const refused = (path: string) => {
        const stream = openMember(world, path);
        vi.advanceTimersByTime(0);
        return { closed: stream.closed, types: stream.sent.map((item) => [item.type, item.payload.code]) };
      };
      // Partly or wrongly named root: the node's route answers AGENT_NOT_FOUND, then closes.
      for (const path of [
        `/ws/agent/${member.agentRunId}?root_kind=agent_team`,
        `/ws/agent/${member.agentRunId}?root_run_id=${team.runId}`,
        `/ws/agent/${member.agentRunId}?root_kind=agent&root_run_id=${team.runId}`,
      ]) expect(refused(path)).toEqual({ closed: [4004], types: [['ERROR', 'AGENT_NOT_FOUND']] });
      // A root that does not hold the agent, or an unknown member: not found.
      for (const path of [
        memberPath(member, 'agent_org', team.runId),
        memberPath(member, 'agent_team', otherTeam.runId),
        memberPath({ ...member, agentRunId: 'no-such-member' }, 'agent_team', team.runId),
      ]) expect(refused(path)).toEqual({ closed: [4004], types: [] });
      // A member without its root is not a standalone run.
      expect(refused(`/ws/agent/${member.agentRunId}`)).toEqual({ closed: [4004], types: [] });
    });
  });

  it('/ws/agent-team: every Team, a message to each member, parses with the Team stream contract', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const teams = world.allRuns().filter((run) => run.kind === 'team');
    const streams = teams.map((run) => ({ run, stream: open(world, `/ws/agent-team/${run.runId}`) }));
    for (const { run, stream } of streams) {
      for (const agent of run.agents) stream.send({ type: 'SEND_MESSAGE', payload: { ...message(), context_file_paths: [], image_urls: [], agent_run_id: agent.agentRunId } });
    }
    playOut();
    for (const { stream } of streams) for (const raw of stream.sent) expect(() => teamStreamServerMessageSchema.parse(JSON.parse(raw))).not.toThrow();
    // A stopped Team started on the first message: its view switched to live in band.
    const stopped = streams.find(({ run }) => run.key === 'billing-team-1')!;
    expect(stopped.stream.sent.filter((raw) => JSON.parse(raw).type === 'TEAM_RUN_LIFECYCLE').map((raw) => JSON.parse(raw).payload.is_active)).toEqual([false, true]);
    expect(errors).not.toHaveBeenCalled();
  });

  it('/ws/agent-org and /ws/agent-collaboration parse with the collaboration contract, and commands are acknowledged', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const org = world.allRuns().find((run) => run.kind === 'org')!;
    const stream = open(world, `/ws/agent-org/${org.runId}`);
    const root = { root_subject_kind: 'agent_org', root_run_id: org.runId };
    for (const agent of org.agents) {
      stream.send({ type: 'SEND_MESSAGE', payload: { ...root, ...message(), target_agent_run_id: agent.agentRunId, command_id: `c-${agent.agentRunId}`, context_file_paths: [], image_urls: [] } });
    }
    stream.send({ type: 'INTERRUPT_GENERATION', payload: { ...root, target_agent_run_id: org.coordinator.agentRunId, command_id: 'c-stop' } });
    const hubs = world.allRuns().filter((run: DemoRun) => run.kind === 'agent' && run.coordinator.delegated.length > 0);
    const collaboration = hubs.map((run) => open(world, `/ws/agent-collaboration/${run.runId}`));
    playOut();
    const parsed = stream.sent.map((raw) => CollaborationStreamServerMessageSchema.parse(JSON.parse(raw)));
    expect(parsed.filter((item) => item.type === 'AGENT_COMMAND_ACK')).toHaveLength(org.agents.length + 1);
    expect(parsed.some((item) => item.type === 'ROOT_EXECUTION_EVENT')).toBe(true);
    for (const raw of collaboration.flatMap((item) => item.sent)) expect(() => CollaborationStreamServerMessageSchema.parse(JSON.parse(raw))).not.toThrow();
    expect(hubs.length).toBeGreaterThan(0);
    expect(errors).not.toHaveBeenCalled();
  });

  it('/ws/run-status: a snapshot of every run, then each change, parses with the run-status contract', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const stream = open(world, '/ws/run-status');
    const refOf = (run: DemoRun) => ({ kind: run.kind === 'agent' ? 'agent' : run.kind === 'team' ? 'agent_team' : 'agent_org', runId: run.runId });
    stream.send({ type: 'SUBSCRIBE', payload: { runs: world.allRuns().map(refOf) } });
    const agent = world.allRuns().find((run) => run.kind === 'agent')!.coordinator as DemoAgent;
    open(world, `/ws/agent/${agent.agentRunId}`).send({ type: 'SEND_MESSAGE', payload: message() });
    playOut();
    const parsed = stream.sent.map((raw) => runStatusServerMessageSchema.parse(JSON.parse(raw)));
    expect(parsed[0]!.type).toBe('RUN_STATUS_SNAPSHOT');
    expect(parsed.some((item) => item.type === 'RUN_STATUS_CHANGED')).toBe(true);
    expect(errors).not.toHaveBeenCalled();
  });

  it('terminate stops a run and its delegated runs, and a later message starts it again', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const hub = world.allRuns().find((run) => run.kind === 'agent' && run.coordinator.delegated.length > 0)!;
    world.runtime.terminate(hub);
    const tree = (run: DemoRun): DemoRun[] => [run, ...run.agents.flatMap((agent) => agent.delegated.flatMap(tree))];
    expect(tree(hub).every((run) => world.statusOf(run) === 'offline')).toBe(true);
    expect(hub.terminatedAt).not.toBeNull();
    const stream = open(world, `/ws/agent/${hub.runId}`);
    stream.send({ type: 'SEND_MESSAGE', payload: message() });
    playOut();
    const types = stream.sent.map((raw) => parseAgentStreamMessage(raw).type);
    // The stopped run's snapshot, then (on the message) a live snapshot before any numbered frame.
    expect(types.filter((type) => type === 'AGENT_STREAM_SNAPSHOT')).toHaveLength(2);
    expect(world.statusOf(hub)).toBe('idle');
    expect(addressOf(hub.coordinator)).toBe('/');
  });
});
