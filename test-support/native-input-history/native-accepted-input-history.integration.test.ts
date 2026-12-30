import 'reflect-metadata';
import { describe, it, expect, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { AgentInputUserMessage } from '../../autobyteus-ts/dist/agent/message/agent-input-user-message.js';
import { ContextFile } from '../../autobyteus-ts/dist/agent/message/context-file.js';
import { ContextFileType } from '../../autobyteus-ts/dist/agent/message/context-file-type.js';
import { SenderType } from '../../autobyteus-ts/dist/agent/sender-type.js';
import { createRecoveryFixture, eventually, ORIGINAL_A, summary } from '../../autobyteus-server-ts/tests/unit/agent-execution/recovery-native-fixture';
import { NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN } from '../../autobyteus-server-ts/tests/helpers/run-routing-fakes';
import { AgentSessionManager } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-session-manager';
import { AgentStreamHandler } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-stream-handler';
import { memberRootOf, type AgentStreamMemberRoot } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-stream-members';
import { AgentStreamSequences } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-stream-sequence';
import { LocalMemoryRunViewProjectionProvider } from '../../autobyteus-server-ts/src/run-history/projection/providers/local-memory-run-view-projection-provider';
import { AgentStreamingService } from '~/services/agentStreaming/AgentStreamingService';
import { ConnectionState, type IWebSocketClient, type WebSocketClientEvents } from '~/services/agentStreaming/transport';
import { buildRecentEventMonitorPresentation } from '~/services/eventMonitor/recentEventMonitorWindow';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import type { UserMessage } from '~/types/conversation';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: async () => ({ data: { getRunFileChanges: [] } }) }) }));

type Fixture = Awaited<ReturnType<typeof createRecoveryFixture>>;
const TEAM: AgentStreamMemberRoot = { kind: 'agent_team', runId: 'team-run' };

/** The node's side of one native run: its stream sequence, its stored read and its stream handler. */
const nodeStream = (f: Fixture, memoryDir: string) => {
  const { runId } = f.run;
  const sequences = new AgentStreamSequences();
  const detach = sequences.attachToRun({ runId, config: { memoryDir },
    subscribeToEvents: (listener: (event: unknown) => void) => f.run.subscribeToEvents(listener) } as never,
  { whenPersisted: async () => undefined });
  const metadata = { runId, agentDefinitionId: 'test', workspaceRootPath: '/tmp/workspace', memoryDir,
    llmModelIdentifier: 'parent', llmConfig: null, autoExecuteTools: false, runtimeKind: 'autobyteus', platformAgentRunId: null };
  const readWindow = () => new LocalMemoryRunViewProjectionProvider('/unused').readHistory({
    source: { runId, runtimeKind: 'autobyteus', workspaceRootPath: '/tmp/workspace', memoryDir, platformRunId: null, metadata } as never,
    subject: { agentRunId: runId, root: null }, page: null });
  const handler = new AgentStreamHandler(new AgentSessionManager(),
    { getAgentRun: (id: string) => (id === runId ? f.run : null), recordRunActivity: async () => {} } as never,
    undefined, f.coordinator,
    { getRunStatusProjection: async () => ({ statusPayload: f.run.getStatusSnapshot() }) } as never,
    null, sequences, readWindow,
    { locate: async () => ({ readWindow, offlineStatus: {}, host: { kind: 'team' as const, teamRunId: TEAM.runId } }) },
    NO_APPLICATION_RUN_VISIBILITY, NO_CONTINUE_TURN);
  return { handler, detach };
};

/** Between the web's stream client and the node's handler, only the wire: what the app's socket and its route do. */
const wire = (handler: AgentStreamHandler, runId: string): IWebSocketClient => {
  const listeners: Partial<WebSocketClientEvents> = {};
  let state = ConnectionState.DISCONNECTED;
  let session: string | null = null;
  return {
    get state() { return state; },
    connect: (url) => {
      state = ConnectionState.CONNECTED;
      listeners.onConnect?.();
      const root = memberRootOf(Object.fromEntries(new URL(url).searchParams)) as AgentStreamMemberRoot | null;
      void handler.connect({ send: (data: string) => listeners.onMessage?.(data), close: () => {} }, runId, root)
        .then((id) => { session = id; });
    },
    disconnect: () => { state = ConnectionState.DISCONNECTED; if (session) void handler.disconnect(session); },
    send: (data) => { void handler.handleMessage(session!, data); },
    on: (event, listener) => { listeners[event] = listener; },
    off: (event) => { delete listeners[event]; },
  };
};

/** One page opened on the run: a fresh view, filled by the web's own stream service from the node's snapshot and frames. */
const openPage = async (handler: AgentStreamHandler, runId: string, memberRoot: AgentStreamMemberRoot | null) => {
  const context = new AgentContext({ agentDefinitionId: 'test', agentDefinitionName: 'Recovery', llmModelIdentifier: 'parent',
    runtimeKind: 'autobyteus', workspaceId: null, workspaceMetadata: null, autoExecuteTools: false, isLocked: false, llmConfig: null },
  new AgentRunState(runId, { id: runId, messages: [], createdAt: '', updatedAt: '' }));
  const service = new AgentStreamingService('ws://node.invalid/ws/agent', { wsClient: wire(handler, runId), memberRoot });
  let loaded = false;
  service.onConnectionChange((event) => { if (event.kind === 'snapshot') loaded = true; });
  service.connect(runId, context);
  await eventually(() => loaded);
  /** The user rows the page shows for A, B and C, in the order shown (conversation and pending tray). */
  const inputs = () => buildRecentEventMonitorPresentation(context.state.conversation,
    useAgentActivityStore().getCompactionActivities(runId), context.state.pendingMessages)
    .flatMap((item) => (item.kind === 'message' && item.message.type === 'user' ? [item.message as UserMessage] : []))
    .filter((message) => ['A', 'B', 'C'].includes(message.messageId ?? ''));
  return { service, inputs, marks: () => inputs().map((message) => [message.messageId, message.pendingInput?.state ?? null]),
    /** Whether the page knows the run waits for the user (a held turn has no mark on its row, autobyteus-688 C-3). */
    blocked: () => context.state.recoverableBlock?.state ?? null };
};

// Real native core, input FIFO, memory, stream sequence, snapshot and stream handler; real web stream service, snapshot
// application and feed. Model, provisioning and Team member lookup are controlled. No HTTP, socket or packaged reload.
describe('native accepted input, held and queued, on a page of its run', () => {
  it.each([['a run’s own page', null], ['a Team member’s page', TEAM]] as const)(
    '%s: held A and queued B show once each however often it is opened, and a new C consumes A, B and C once',
    async (_name, memberRoot) => {
      setActivePinia(createPinia());
      const f = await createRecoveryFixture();
      const memoryDir = f.native.context.config.memoryDir!;
      const node = nodeStream(f, memoryDir);
      const pages: AgentStreamingService[] = [];
      let release: ((value: string) => void) | undefined;
      try {
        const open = async () => { const page = await openPage(node.handler, f.run.runId, memberRoot); pages.push(page.service); return page; };
        const live = await open();
        // A Team member's stream takes no commands: they reach the run through its root (the coordinator here).
        const send = async (text: string) => {
          if (memberRoot) await f.submit(text);
          else await live.service.sendMessage(text, [], [], { messageId: text, dedupeKey: `input:${text}` });
        };
        const files = [
          // The stored record keeps an image's address, not its name, so the page names it from the address.
          new ContextFile('https://node.invalid/files/preview-image.svg', ContextFileType.IMAGE, 'preview-image.svg'),
          new ContextFile('/evidence/report.txt', ContextFileType.TEXT, 'Original acceptance report.txt'),
        ];
        f.compress.mockRejectedValueOnce(new Error('controlled compaction failure'));
        expect((await f.coordinator.postUserMessage({ runId: f.run.runId, messageId: 'A', dedupeKey: 'input:A',
          message: new AgentInputUserMessage(ORIGINAL_A, SenderType.USER, files, { message_id: 'A', dedupe_key: 'input:A' }) })).ack.accepted).toBe(true);
        await eventually(() => f.native.getCompactionRecovery()?.state === 'awaiting_user');
        const held = f.run.getInputStateSnapshot();
        expect(held.entries.map((entry) => [entry.message_id, entry.state])).toEqual([['A', 'held']]);

        const rawPath = path.join(memoryDir, 'raw_traces_active.jsonl');
        const serialized = readFileSync(rawPath, 'utf8');
        const saved = serialized.trim().split('\n').map((row) => JSON.parse(row))
          .filter((row) => row.trace_type === 'user' && row.message_id === 'A');
        expect(saved).toHaveLength(1);
        expect(saved[0]).toMatchObject({ message_id: 'A', dedupe_key: 'input:A',
          file_attachments: [{ uri: files[1]!.uri, file_type: 'text', file_name: files[1]!.fileName }], media: { images: [files[0]!.uri] } });

        // Opened twice from nothing: A's turn has started, so its stored row and its held input state are one row, with
        // its files and its time, and the page knows the run waits.
        const shownAt: number[] = [];
        for (let i = 0; i < 2; i += 1) {
          const page = await open();
          expect(page.marks()).toEqual([['A', null]]);
          expect(page.blocked()).toBe('awaiting_user');
          expect(page.inputs()[0]).toMatchObject({ text: ORIGINAL_A, dedupeKey: 'input:A' });
          shownAt.push(page.inputs()[0]!.timestamp!.getTime());
          expect(page.inputs()[0]!.contextFilePaths).toEqual(expect.arrayContaining([
            expect.objectContaining({ locator: files[0]!.uri, type: 'Image', displayName: 'preview-image.svg' }),
            expect.objectContaining({ locator: files[1]!.uri, displayName: files[1]!.fileName }),
          ]));
        }
        // One time on every page: the unfinished turn's row carries the node's publication time, just after it saved it.
        expect(shownAt[1]).toBe(shownAt[0]);
        expect(Math.abs(shownAt[0]! - saved[0].ts * 1000)).toBeLessThan(1000);
        // Opening sends nothing: nothing was retried, stored or changed.
        expect(readFileSync(rawPath, 'utf8')).toBe(serialized);
        expect(f.run.getInputStateSnapshot()).toEqual(held);
        expect(f.parent.requests).toHaveLength(3);
        expect(f.compress).toHaveBeenCalledOnce();

        f.compress.mockRejectedValueOnce(new Error('second controlled compaction failure'));
        await send('B');
        await eventually(() => f.compress.mock.calls.length === 2 && f.native.getCompactionRecovery()?.state === 'awaiting_user');
        expect(f.run.getInputStateSnapshot().entries.map((entry) => [entry.message_id, entry.state])).toEqual([['A', 'held'], ['B', 'queued']]);
        // B is not yet in a turn: it waits after the rows, marked as queued.
        const waiting = [['A', null], ['B', 'queued']];
        await eventually(() => JSON.stringify(live.marks()) === JSON.stringify(waiting) && live.blocked() === 'awaiting_user');
        const reopened = await open();
        expect(reopened.marks()).toEqual(waiting);
        expect(reopened.blocked()).toBe('awaiting_user');
        expect(f.parent.requests).toHaveLength(3);

        // A new C is what authorizes the next retry.
        f.compress.mockImplementationOnce(() => new Promise<string>((resolve) => { release = resolve; }));
        await send('C');
        await eventually(() => !!release);
        release!(summary);
        await eventually(() => f.parent.requests.length === 6 && f.run.getInputStateSnapshot().entries.length === 0);
        const consumed = [['A', null], ['B', null], ['C', null]];
        await eventually(() => JSON.stringify(live.marks()) === JSON.stringify(consumed));
        expect(live.blocked()).toBeNull();
        const after = await open();
        expect(after.marks()).toEqual(consumed);
        expect(after.blocked()).toBeNull();
        expect(f.parent.requests.slice(3).map((messages) => messages.at(-1)?.content)).toEqual([saved[0].content, 'B', 'C']);
        expect(f.rows.filter((content) => content === ORIGINAL_A || content === 'B')).toHaveLength(2);
        expect(f.compress).toHaveBeenCalledTimes(3);
      } finally {
        release?.(summary);
        for (const page of pages) page.disconnect();
        node.detach();
        await f.close();
      }
    }, 40_000);
});
