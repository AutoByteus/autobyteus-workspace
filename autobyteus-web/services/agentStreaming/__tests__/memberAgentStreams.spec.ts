import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { FakeSocketClient } from './fakeSocketClient';
import {
  MemberOpenFailedError,
  MemberOpenSupersededError,
  releaseAllMemberStreams,
  releaseMemberStream,
  resumeMemberStreams,
  showMemberStream,
  shownMemberOf,
  type MemberReadSubject,
} from '../memberAgentStreams';

const io = vi.hoisted(() => ({ sockets: [] as unknown[], fileChangeReads: [] as unknown[] }));
// Each member stream gets a socket double; the rest of the stream (its service, its reconnection) is real.
vi.mock('../agentRunStreamReconnection', async (original) => {
  const actual = await original<typeof import('../agentRunStreamReconnection')>();
  const { FakeSocketClient: Socket } = await import('./fakeSocketClient');
  return { ...actual, createAgentRunStream: (runId: string, endpoint: string, options: object, contextOf?: () => AgentContext | null) => {
    const ws = new Socket();
    io.sockets.push(ws);
    return actual.createAgentRunStream(runId, endpoint, { ...options, wsClient: ws }, contextOf);
  } };
});
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ agentWs: 'ws://node.test/ws/agent' }), bindingRevision: 1 }),
}));
vi.mock('~/services/runHydration/runFileChangeHydrationService', () => ({
  fetchRunFileChanges: vi.fn(async (subject: unknown) => { io.fileChangeReads.push(subject); return []; }),
  hydrateRunFileChanges: vi.fn(),
}));
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ getActiveRemoteAccessCredential: () => null }));

/**
 * autobyteus-688 DEC-016 (F-API-6): a member's open succeeds at its own stream's first applied snapshot; a failure
 * before it fails the open and keeps the shown member. F-API-7: the snapshot reads the member's file changes by its kind.
 */
const ROOT_RUN = 'team-1';
const member = (agentRunId: string): MemberReadSubject =>
  ({ kind: 'teamMember', teamRunId: ROOT_RUN, memberAddress: `/${agentRunId}`, agentRunId });
const contextOf = (agentRunId: string) => new AgentContext({} as never,
  new AgentRunState(agentRunId, { id: agentRunId, messages: [], createdAt: '', updatedAt: '' }));
const socket = (index: number) => io.sockets[index] as FakeSocketClient;
const snapshot = (ws: FakeSocketClient) => {
  ws.open();
  ws.message('CONNECTED', { agent_id: 'x', session_id: 's' });
  ws.message('AGENT_STREAM_SNAPSHOT', { frames: [], earlier: null, input_state: null, base_sequence: 0, live_sequence_id: null });
};
const flush = async () => { for (let i = 0; i < 4; i += 1) await Promise.resolve(); };

beforeEach(() => {
  setActivePinia(createPinia());
  resumeMemberStreams();
  releaseMemberStream({ kind: 'agent_team', runId: ROOT_RUN });
  io.sockets.length = 0;
  io.fileChangeReads.length = 0;
});

describe('a member\'s open (DEC-016)', () => {
  it('succeeds at its first applied snapshot: the caller commits there, and it replaces the shown member', async () => {
    const first = showMemberStream(member('lead'), contextOf('lead'));
    snapshot(socket(0));
    await first;
    expect(shownMemberOf({ kind: 'agent_team', runId: ROOT_RUN })).toBe('lead');

    const commit = vi.fn();
    const second = showMemberStream(member('worker'), contextOf('worker'), { commit });
    await flush();
    // Until its first snapshot, the shown member and its stream stay.
    expect(commit).not.toHaveBeenCalled();
    expect(shownMemberOf({ kind: 'agent_team', runId: ROOT_RUN })).toBe('lead');
    expect(socket(0).state).not.toBe('disconnected');
    snapshot(socket(1));
    await second;
    expect(commit).toHaveBeenCalledTimes(1);
    expect(shownMemberOf({ kind: 'agent_team', runId: ROOT_RUN })).toBe('worker');
    expect(socket(0).state).toBe('disconnected');
  });

  it('a refusal (AGENT_NOT_FOUND, close 4004) fails the open and keeps the shown member', async () => {
    const first = showMemberStream(member('lead'), contextOf('lead'));
    snapshot(socket(0));
    await first;
    const commit = vi.fn();
    const refused = showMemberStream(member('worker'), contextOf('worker'), { commit });
    socket(1).open();
    socket(1).message('ERROR', { code: 'AGENT_NOT_FOUND', message: "Agent run 'worker' not found", error_scope: null, error_effect: null, turn_id: null,
      occurred_at: '2026-12-02T05:00:00.000Z' });
    socket(1).lose(false);
    await expect(refused).rejects.toBeInstanceOf(MemberOpenFailedError);
    expect(commit).not.toHaveBeenCalled();
    expect(shownMemberOf({ kind: 'agent_team', runId: ROOT_RUN })).toBe('lead');
    expect(socket(0).state).not.toBe('disconnected');
  });

  it('a stream lost before its first snapshot fails the open; a snapshot that cannot be applied fails it too', async () => {
    const lost = showMemberStream(member('worker'), contextOf('worker'));
    socket(0).open();
    socket(0).lose(true);
    await expect(lost).rejects.toBeInstanceOf(MemberOpenFailedError);

    const broken = showMemberStream(member('worker'), contextOf('worker'));
    socket(1).open();
    // A frame the stream's parser refuses: the snapshot is not applied.
    socket(1).message('AGENT_STREAM_SNAPSHOT', { frames: [{ type: 'SEGMENT_START', payload: {} }], earlier: null, input_state: null,
      base_sequence: 0, live_sequence_id: null });
    await expect(broken).rejects.toBeInstanceOf(MemberOpenFailedError);
    expect(shownMemberOf({ kind: 'agent_team', runId: ROOT_RUN })).toBeNull();
  });

  it('another member\'s open supersedes one still waiting; the same member\'s open joins it', async () => {
    const commitA = vi.fn(), commitB = vi.fn();
    const first = showMemberStream(member('worker'), contextOf('worker'), { commit: commitA });
    const superseding = showMemberStream(member('reviewer'), contextOf('reviewer'), { commit: commitB });
    await expect(first).rejects.toBeInstanceOf(MemberOpenSupersededError);
    expect(socket(0).state).toBe('disconnected');
    const context = contextOf('tester');
    const joined = [showMemberStream(member('tester'), context), showMemberStream(member('tester'), context)];
    await expect(superseding).rejects.toBeInstanceOf(MemberOpenSupersededError);
    expect(io.sockets).toHaveLength(3);
    snapshot(socket(2));
    await expect(Promise.all(joined)).resolves.toEqual([undefined, undefined]);
    expect(commitA).not.toHaveBeenCalled();
    expect(commitB).not.toHaveBeenCalled();
  });

  it('after its first snapshot a lost connection is the stream\'s own reconnection: the member stays shown', async () => {
    const open = showMemberStream(member('lead'), contextOf('lead'));
    snapshot(socket(0));
    await open;
    socket(0).lose(true);
    await flush();
    expect(shownMemberOf({ kind: 'agent_team', runId: ROOT_RUN })).toBe('lead');
  });
});

describe('a member\'s file changes (F-API-7)', () => {
  it('each applied snapshot reads them by the member\'s kind, never as a run', async () => {
    const lead = member('lead');
    const open = showMemberStream(lead, contextOf('lead'));
    snapshot(socket(0));
    await open;
    const org: MemberReadSubject = { kind: 'agentOrgMember', orgRunId: 'org-1', memberAddress: '/director', agentRunId: 'director' };
    const orgOpen = showMemberStream(org, contextOf('director'));
    snapshot(socket(1));
    await orgOpen;
    expect(io.fileChangeReads).toEqual([lead, org]);
    expect(io.fileChangeReads.some((subject) => (subject as { kind: string }).kind === 'run')).toBe(false);
  });
});

/**
 * autobyteus-688 F-API-9 (autobyteus-435 REQ-010): a revoked page sends nothing more. A member stream the node closed for
 * its credential (4401) stays closed, whoever shows the member again; the session's end closes every member stream, and
 * none opens until the page pairs again.
 */
describe('a member stream after its credential is refused (F-API-9)', () => {
  const opens = () => io.sockets.reduce<number>((sum, ws) => sum + (ws as FakeSocketClient).connects, 0);

  it('a 4401 close stays closed: neither its scheduler nor a same-member show opens it again', async () => {
    vi.useFakeTimers();
    try {
      const subject = member('lead');
      const context = contextOf('lead');
      const open = showMemberStream(subject, context);
      snapshot(socket(0));
      await open;
      expect(opens()).toBe(1);
      socket(0).refuseCredential();
      await vi.advanceTimersByTimeAsync(60_000);
      // Every re-show path (a rebuilt view's focus, a delegated row, a recovery) ends in a same-member show.
      for (let i = 0; i < 5; i += 1) await showMemberStream(subject, context);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(opens()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('the session\'s end closes every member stream; none opens again until the page pairs again', async () => {
    vi.useFakeTimers();
    try {
      const team = showMemberStream(member('lead'), contextOf('lead'));
      snapshot(socket(0));
      await team;
      const org = showMemberStream({ kind: 'agentOrgMember', orgRunId: 'org-1', memberAddress: '/director', agentRunId: 'director' },
        contextOf('director'));
      snapshot(socket(1));
      await org;
      const waiting = showMemberStream(member('worker'), contextOf('worker'));
      releaseAllMemberStreams();
      await expect(waiting).rejects.toBeInstanceOf(MemberOpenSupersededError);
      expect(io.sockets.every((ws) => (ws as FakeSocketClient).state === 'disconnected')).toBe(true);
      const before = opens();
      // A handshake the node refuses reaches the page as a retryable loss: a released stream's scheduler does nothing.
      await vi.advanceTimersByTimeAsync(120_000);
      await expect(showMemberStream(member('lead'), contextOf('lead'))).rejects.toBeInstanceOf(MemberOpenFailedError);
      expect(opens()).toBe(before);
      resumeMemberStreams();
      const again = showMemberStream(member('lead'), contextOf('lead'));
      expect(opens()).toBe(before + 1);
      snapshot(io.sockets.at(-1) as FakeSocketClient);
      await again;
    } finally {
      vi.useRealTimers();
    }
  });
});
