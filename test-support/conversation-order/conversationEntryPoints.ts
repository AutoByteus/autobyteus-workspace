import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { RuntimeKind } from '../../autobyteus-server-ts/src/runtime-management/runtime-kind-enum';
import { AgentRunEventType, type AgentRunEvent } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-event';
import { ExternalRuntimeMemoryWriter } from '../../autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer';
import { RuntimeMemoryEventAccumulator } from '../../autobyteus-server-ts/src/agent-memory/services/runtime-memory-event-accumulator';
import { RuntimeSwitchRecorder } from '../../autobyteus-server-ts/src/agent-memory/services/runtime-switch-recorder';
import { TurnFailureRecorder } from '../../autobyteus-server-ts/src/agent-execution/turn-failures/turn-failure-recorder';
import { TurnFailureStore } from '../../autobyteus-server-ts/src/agent-execution/turn-failures/turn-failure-store';
import { LocalMemoryRunViewProjectionProvider } from '../../autobyteus-server-ts/src/run-history/projection/providers/local-memory-run-view-projection-provider';
import { AgentStreamSequence, readStoredTurnIds } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-stream-sequence';
import { getAgentRunEventMessageMapper, isClientRunEvent } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-run-event-message-mapper';
import { activeRunSnapshot, agentStreamSnapshotMessage, storedRunSnapshot } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-stream-snapshot';
import type { AgentRunMetadata } from '../../autobyteus-server-ts/src/run-history/store/agent-run-metadata-types';
import type { HistoryPageAt, HistoryRead } from '../../autobyteus-server-ts/src/run-history/projection/history-window';
import { historyFrames } from '../../autobyteus-server-ts/src/services/agent-streaming/history-frames';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { applyLiveAgentFrame } from '~/services/agentStreaming/agentStreamMessageProjector';
import { applyAgentStreamSnapshot } from '~/services/agentStreaming/agentStreamSnapshotApplication';
import { parseAgentStreamMessage } from '~/services/agentStreaming/protocol/agentStreamEnvelope';
import { buildRecentEventMonitorPresentation } from '~/services/eventMonitor/recentEventMonitorWindow';
import { applyEarlierHistoryPage } from '~/services/agentStreaming/earlierHistory';
import { firstShownTurnId } from '~/services/agentStreaming/historyWindow';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import type { ServerMessage } from '~/services/agentStreaming/protocol';
import type { Conversation, UserMessage } from '~/types/conversation';
import type { AIResponseSegment } from '~/types/segments';
import type { CompactionActivity } from '~/types/activity/RunActivity';
import type { HistoryStep, SyntheticHistory } from './syntheticRunHistory';

/**
 * autobyteus-688 A-1: the ways a conversation is opened, each driven through its production path over one synthetic
 * history. The node side is real (recorder, memory files, stored window, stream sequence, snapshot, Team and Org
 * presentation adapters); the view side is real (stream handlers, snapshot application, earlier pages, feed builder).
 * Between them, only the wire: frames go as JSON and are parsed by the web's own parsers. No HTTP, no socket.
 */

/** One row the view shows, normalized: kind, who, text, tool call and its status, and (where the view knows it) the turn. */
export type Row = readonly [kind: string, sender: string | null, text: string, tool: string | null, turn: string | null];

const toolStatus = (status: string | undefined | null): string => {
  switch (status) {
    case 'success': return 'success';
    case 'error': return 'error';
    case 'interrupted': return 'interrupted';
    case 'denied': return 'denied';
    case 'awaiting-approval': case 'awaiting_approval': return 'awaiting-approval';
    case 'executing': case 'running': case 'parsed': case 'parsing': return 'running';
    default: return status ?? 'none';
  }
};

const segmentRow = (segment: AIResponseSegment, turn: string | null): Row | null => {
  switch (segment.type) {
    case 'text': return segment.content.trim() ? ['text', null, segment.content.trim(), null, turn] : null;
    case 'think': return ['think', null, segment.content.trim(), null, turn];
    case 'tool_call': case 'terminal_command': case 'edit_file': case 'write_file': {
      const tool = segment as AIResponseSegment & { invocationId: string; toolName?: string; status?: string };
      return ['tool', null, tool.toolName ?? segment.type, `${tool.invocationId}:${toolStatus(tool.status)}`, turn];
    }
    case 'system_task_notification': return ['notice', segment.senderId ?? null, segment.content.trim(), null, turn];
    case 'inter_agent_message': return ['inter_agent', segment.senderAgentRunId ?? null, segment.content.trim(), null, turn];
    case 'error': return ['error', null, segment.message, null, turn];
    case 'turn_failure': return ['failure', null, `${segment.code}: ${segment.message}`, null, segment.turnId];
    case 'media': return ['media', null, segment.urls.join(','), null, turn];
    default: return null;
  }
};

/**
 * The rows of the conversation feed (`AgentConversationFeed`: the conversation and the run's compaction rows, then its
 * pending tray, autobyteus-688 C-3).
 */
export const feedRows = (conversation: Conversation, compactions: readonly CompactionActivity[],
  pending: readonly UserMessage[] = []): Row[] => {
  const rows: Row[] = [];
  for (const item of buildRecentEventMonitorPresentation(conversation, compactions, pending)) {
    if (item.kind === 'compaction') { rows.push(['compaction', null, item.activity.phase, null, item.activity.turnId ?? null]); continue; }
    if (item.kind === 'notice') { const row = segmentRow(item.segment, null); if (row) rows.push(row); continue; }
    const message = item.message;
    if (message.type === 'user') { rows.push(['user', message.peerOwnerNode ?? null, message.text.trim(), null, null]); continue; }
    for (const segment of message.segments) {
      const row = segmentRow(segment, message.turnId ?? null);
      if (row) rows.push(row);
    }
  }
  return rows;
};

const RUNTIME_KIND = RuntimeKind.CLAUDE_AGENT_SDK;

/** One node: the run's memory folder and the node's readers of it. */
export class SyntheticNode {
  readonly memoryDir: string;
  private writer!: ExternalRuntimeMemoryWriter;
  private accumulator!: RuntimeMemoryEventAccumulator;
  private readonly switches = new RuntimeSwitchRecorder();
  /** The run's failure resource (autobyteus-83): the real recorder and store, fed the run's events as its run publishes them. */
  private readonly failures = new TurnFailureRecorder(new TurnFailureStore());
  private readonly failureListeners = new Set<(event: AgentRunEvent) => void>();

  private constructor(private readonly root: string, readonly runId: string) {
    this.memoryDir = path.join(root, runId);
  }

  static async create(runId: string): Promise<SyntheticNode> {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'conversation-order-'));
    const node = new SyntheticNode(root, runId);
    await fs.mkdir(node.memoryDir, { recursive: true });
    node.activate();
    node.failures.attachToRun({ runId, config: { memoryDir: node.memoryDir },
      subscribeToEvents: (listener: (event: AgentRunEvent) => void) => { node.failureListeners.add(listener); return () => node.failureListeners.delete(listener); },
    } as never);
    return node;
  }

  /** Resolves once every failure line asked so far is written: what the stream sequence waits for at a turn's end. */
  whenPersisted = (): Promise<void> => this.failures.whenPersisted(this.runId);

  /** The run's resources at an activation (start or runtime switch): the recorder reads the file's tool lifecycle. */
  private activate(): void {
    this.writer = new ExternalRuntimeMemoryWriter({ memoryDir: this.memoryDir });
    this.accumulator = new RuntimeMemoryEventAccumulator({ runId: this.runId, writer: this.writer,
      toolTraceLifecycleGroups: this.writer.readToolTraceLifecycleGroups() });
  }

  /** Records one step as the node does: the memory recorder sees every event before any stream (it subscribes first). */
  record(step: HistoryStep): void {
    if (step.kind === 'event') {
      this.accumulator.recordRunEvent(step.event);
      this.failureListeners.forEach((listener) => listener(step.event));
      return;
    }
    // The input's forwarded fact: its user trace comes from its row event, which follows its turn's start (C-3).
    if (step.kind === 'input') return;
    const side = (llmModelIdentifier: string, runtimeKind: RuntimeKind) => ({ runtimeKind, llmModelIdentifier }) as never;
    const runtimeSwitch = { key: step.key, markerTraceId: step.markerTraceId, runId: this.runId, markerText: step.markerText,
      from: side('claude-opus', RuntimeKind.CLAUDE_AGENT_SDK), to: side('gpt-5.5', RuntimeKind.CODEX_APP_SERVER) };
    this.switches.record(this.memoryDir, this.switches.begin(this.memoryDir, runtimeSwitch as never));
    this.activate();
  }

  private source() {
    const metadata: AgentRunMetadata = { runId: this.runId, agentDefinitionId: 'agent-def', workspaceRootPath: '/tmp/workspace',
      memoryDir: this.memoryDir, llmModelIdentifier: 'm', llmConfig: null, autoExecuteTools: true, runtimeKind: RUNTIME_KIND,
      platformAgentRunId: null };
    return { runId: this.runId, runtimeKind: RUNTIME_KIND, workspaceRootPath: '/tmp/workspace', memoryDir: this.memoryDir,
      platformRunId: null, metadata };
  }

  /** The stored read: the failure lines are written first, as the node confirms a turn only after they are (`whenPersisted`). */
  private read = async (page: HistoryPageAt | null): Promise<HistoryRead> => {
    await this.whenPersisted();
    return new LocalMemoryRunViewProjectionProvider('/unused')
      .readHistory({ source: this.source(), subject: { agentRunId: this.runId, root: null }, page });
  };

  /** The stored window as replay events, as the node serves it to the agent stream snapshot (autobyteus-688 C-1, C-5). */
  readWindow = async (): Promise<HistoryRead> => this.read(null);

  /** An earlier page, as `agentRunHistoryPage` answers it (C-4, DEC-015): its history frames on the wire, and its cursor. */
  readPage = async (before: string, beforeTurnId: string) => {
    const page = await this.read({ before, beforeTurnId });
    return { frames: wire<unknown[]>(historyFrames(this.runId, page.replay)), earlier: page.earlier };
  };

  storedTurnIds(): ReadonlySet<string> { return readStoredTurnIds(this.memoryDir); }

  /** The run's own writes are done before its folder goes (the failure lines queue behind the events). */
  async dispose(): Promise<void> {
    await this.whenPersisted();
    await fs.rm(this.root, { recursive: true, force: true });
  }
}

/** Sets the node's clock: every stamp the node writes (trace `ts`, `occurredAt`) is the step's time. */
export type SetClock = (at: number) => void;

const wire = <T>(message: { toJSON?: () => unknown } | unknown): T => JSON.parse(JSON.stringify(message)) as T;

const newContext = (runId: string): AgentContext => new AgentContext({
  agentDefinitionId: 'agent-def', agentDefinitionName: 'Writer', llmModelIdentifier: 'm', runtimeKind: 'claude_agent_sdk',
  workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, isLocked: false, llmConfig: null,
}, new AgentRunState(runId, { id: runId, messages: [], createdAt: '', updatedAt: '' }));

export type View = Readonly<{ rows: Row[]; context: AgentContext; windowAtOpen?: HistoryRead }>;

const viewOf = (runId: string, context: AgentContext): View => ({ context,
  rows: feedRows(context.state.conversation, useAgentActivityStore().getCompactionActivities(runId), context.state.pendingMessages) });

/**
 * E1 and E3, a page on the run's own stream (`/ws/agent`): it connects at step `openAt` (a snapshot: the stored part, the
 * unconfirmed turns' frames, the base), then follows the numbered frames. A runtime switch is a new activation, a new
 * sequence; the page reconnects to it (a new snapshot) as `AgentStreamingService` does.
 */
export const followAgentStream = async (history: SyntheticHistory, openAt: number, setClock: SetClock,
  /** The page loses its connection before step `dropAt` and connects again before step `reconnectAt` (a new snapshot). */
  lost?: Readonly<{ dropAt: number; reconnectAt: number }>): Promise<View> => {
  const node = await SyntheticNode.create(history.runId);
  try {
    const context = newContext(history.runId);
    const mapper = getAgentRunEventMessageMapper();
    const dispatch = (message: ServerMessage) => applyLiveAgentFrame(message, { kind: 'standalone', context, runId: history.runId });
    let inputState: Record<string, unknown> | null = null;
    let sequence: AgentStreamSequence | null = null;
    let unsubscribe: (() => void) | null = null;
    const activate = () => {
      sequence?.dispose();
      sequence = new AgentStreamSequence(history.runId, { storedTurnIds: () => node.storedTurnIds(),
        whenPersisted: node.whenPersisted, map: (event) => mapper.map(event) });
      sequence.recordPredating();
    };
    let windowAtOpen: HistoryRead | undefined;
    const connect = async () => {
      unsubscribe?.();
      windowAtOpen ??= await node.readWindow();
      await new Promise((resolve) => setTimeout(resolve, 0)); // the turn confirmations (whenPersisted) settle
      const current = sequence!;
      const base = current.base();
      const snapshot = await activeRunSnapshot(current, base, node.readWindow, () => inputState as never);
      const message = parseAgentStreamMessage(JSON.stringify(agentStreamSnapshotMessage(snapshot)));
      if (message.type !== 'AGENT_STREAM_SNAPSHOT') throw new Error('expected a snapshot');
      applyAgentStreamSnapshot(history.runId, context, message.payload);
      unsubscribe = current.subscribe((frame) => {
        if (frame.sequence <= base.baseSequence) return;
        const parsed = parseAgentStreamMessage(JSON.stringify(frame.message));
        if (parsed.type === 'AGENT_STREAM_SNAPSHOT' || parsed.type === 'SEGMENT_CONTENT_BATCH') throw new Error('unexpected wire message');
        dispatch(parsed as ServerMessage);
      });
    };
    activate();
    for (let i = 0; i < history.steps.length; i += 1) {
      if (i === openAt) await connect();
      if (lost && i === lost.dropAt) { (unsubscribe as (() => void) | null)?.(); unsubscribe = null; }
      if (lost && i === lost.reconnectAt) await connect();
      const step = history.steps[i]!;
      setClock(step.at);
      node.record(step);
      if (step.kind === 'switch') {
        activate();
        if (i >= openAt) await connect();
        continue;
      }
      if (step.kind !== 'event') continue;
      if (step.event.eventType === AgentRunEventType.AGENT_INPUT_STATE) inputState = step.event.payload;
      if (isClientRunEvent(step.event)) sequence!.accept(step.event);
    }
    if (openAt >= history.steps.length || (lost && lost.reconnectAt >= history.steps.length)) await connect();
    await new Promise((resolve) => setTimeout(resolve, 0));
    unsubscribe?.();
    return { ...viewOf(history.runId, context), windowAtOpen };
  } finally {
    await node.dispose();
  }
};

/**
 * E2: the stopped run opened or reloaded: its stored window's history frames (`storedRunSnapshot`, C-1). E6: then
 * scrolled up to its beginning: each earlier page read before the view's first shown turn (C-4, DEC-015) and put into the
 * one conversation (DEC-006), as the view's scroll does.
 */
export const openStoppedRun = async (history: SyntheticHistory, setClock: SetClock) => {
  const node = await SyntheticNode.create(history.runId);
  try {
    for (const step of history.steps) { setClock(step.at); node.record(step); }
    const context = newContext(history.runId);
    const message = parseAgentStreamMessage(JSON.stringify(agentStreamSnapshotMessage(await storedRunSnapshot(history.runId, node.readWindow))));
    if (message.type !== 'AGENT_STREAM_SNAPSHOT') throw new Error('expected a snapshot');
    applyAgentStreamSnapshot(history.runId, context, message.payload);
    const view = viewOf(history.runId, context);
    let pageCount = 0;
    while (context.state.historyCursor && !context.state.historyBeginningShown && pageCount < 100) {
      const beforeTurnId = firstShownTurnId(context.state.conversation);
      if (!beforeTurnId) throw new Error('a view with a cursor shows a turn');
      applyEarlierHistoryPage(context, await node.readPage(context.state.historyCursor, beforeTurnId));
      pageCount += 1;
    }
    return { view, scrolled: viewOf(history.runId, context), pageCount, hadEarlier: message.payload.earlier !== null };
  } finally {
    await node.dispose();
  }
};

/**
 * E4 (Team) and E5 (Org): a member opened while its root runs. Its view is its own stream, named with its root
 * (autobyteus-688 C-6): the node finds it through the root and serves its snapshot and its own numbered frames, the same
 * as a run's own stream (E1, E3). The root's stream carries none of its conversation.
 */
export const openRootMember = (history: SyntheticHistory, _rootKind: 'agent_team' | 'agent_org', openAt: number,
  setClock: SetClock): Promise<View> => followAgentStream(history, openAt, setClock);
