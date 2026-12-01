import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { RuntimeKind } from '../../autobyteus-server-ts/src/runtime-management/runtime-kind-enum';
import { AgentRunEventType, type AgentRunEvent } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-event';
import { ExternalRuntimeMemoryWriter } from '../../autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer';
import { RuntimeMemoryEventAccumulator } from '../../autobyteus-server-ts/src/agent-memory/services/runtime-memory-event-accumulator';
import { RuntimeSwitchRecorder } from '../../autobyteus-server-ts/src/agent-memory/services/runtime-switch-recorder';
import { LocalMemoryRunViewProjectionProvider } from '../../autobyteus-server-ts/src/run-history/projection/providers/local-memory-run-view-projection-provider';
import { AgentStreamSequence, readStoredTurnIds } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-stream-sequence';
import { getAgentRunEventMessageMapper, isClientRunEvent } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-run-event-message-mapper';
import { activeRunSnapshot, agentStreamSnapshotMessage, storedRunSnapshot } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-stream-snapshot';
import { TeamAgentEventAdapter } from '../../autobyteus-server-ts/src/agent-team-execution/services/team-agent-event-adapter';
import { projectTeamAgentEventMessage } from '../../autobyteus-server-ts/src/services/agent-streaming/team-agent-event-websocket-projector';
import { CollaborationAgentPresentationEventAdapter } from '../../autobyteus-server-ts/src/agent-collaboration/execution/events/collaboration-agent-presentation-event-adapter';
import { buildTeamMemberInputEventPayload } from '../../autobyteus-server-ts/src/agent-team-execution/services/team-member-input-event-builder';
import { createCollaborationMemberExecutionIdentity } from '../../autobyteus-server-ts/src/agent-collaboration/execution/domain/root-execution-identity';
import type { AgentRunMetadata } from '../../autobyteus-server-ts/src/run-history/store/agent-run-metadata-types';
import type { RunProjection } from '../../autobyteus-server-ts/src/run-history/projection/run-projection-types';
import { parseTeamStreamServerMessage } from '@autobyteus/team-stream-contracts';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { dispatchAgentStreamMessage } from '~/services/agentStreaming/agentStreamMessageProjector';
import { applyAgentStreamSnapshot } from '~/services/agentStreaming/agentStreamSnapshotApplication';
import { parseAgentStreamMessage } from '~/services/agentStreaming/protocol/agentStreamEnvelope';
import { toAgentPresentationProjectionMessage, toAgentProjectionMessage } from '~/services/agentStreaming/teamStreamDtoAdapters';
import { MemberLoader } from '~/services/runHydration/memberLoader';
import { buildRecentEventMonitorPresentation } from '~/services/eventMonitor/recentEventMonitorWindow';
import { buildEventMonitorActiveTraceBrowsePresentation } from '~/services/eventMonitor/eventMonitorActiveTraceBrowsePresentation';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import type { ServerMessage } from '~/services/agentStreaming/protocol';
import type { Conversation } from '~/types/conversation';
import type { AIResponseSegment } from '~/types/segments';
import type { CompactionActivity } from '~/types/activity/RunActivity';
import type { HistoryStep, SyntheticHistory } from './syntheticRunHistory';

/**
 * autobyteus-688 A-1: the ways a conversation is opened, each driven through its production path over one synthetic
 * history. The node side is real (recorder, memory files, stored window, stream sequence, snapshot, Team and Org
 * presentation adapters); the view side is real (stream handlers, snapshot application, member loader, feed builder).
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
    case 'media': return ['media', null, segment.urls.join(','), null, turn];
    default: return null;
  }
};

/** The rows of the conversation feed (`AgentConversationFeed`: the conversation and the run's compaction rows). */
export const feedRows = (conversation: Conversation, compactions: readonly CompactionActivity[]): Row[] => {
  const rows: Row[] = [];
  for (const item of buildRecentEventMonitorPresentation(conversation, compactions)) {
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

/** A row without its turn (the earlier pages' rows carry a turn group, not the turn). */
export const withoutTurn = (rows: readonly Row[]): Row[] => rows.map(([kind, sender, text, tool]) => [kind, sender, text, tool, null]);

const RUNTIME_KIND = RuntimeKind.CLAUDE_AGENT_SDK;

/** One node: the run's memory folder and the node's readers of it. */
export class SyntheticNode {
  readonly memoryDir: string;
  private writer!: ExternalRuntimeMemoryWriter;
  private accumulator!: RuntimeMemoryEventAccumulator;
  private readonly switches = new RuntimeSwitchRecorder();

  private constructor(private readonly root: string, readonly runId: string) {
    this.memoryDir = path.join(root, runId);
  }

  static async create(runId: string): Promise<SyntheticNode> {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'conversation-order-'));
    const node = new SyntheticNode(root, runId);
    await fs.mkdir(node.memoryDir, { recursive: true });
    node.activate();
    return node;
  }

  /** The run's resources at an activation (start or runtime switch): the recorder reads the file's tool lifecycle. */
  private activate(): void {
    this.writer = new ExternalRuntimeMemoryWriter({ memoryDir: this.memoryDir });
    this.accumulator = new RuntimeMemoryEventAccumulator({ runId: this.runId, writer: this.writer,
      toolTraceLifecycleGroups: this.writer.readToolTraceLifecycleGroups() });
  }

  /** Records one step as the node does: the memory recorder sees every event before any stream (it subscribes first). */
  record(step: HistoryStep): void {
    if (step.kind === 'event') { this.accumulator.recordRunEvent(step.event); return; }
    if (step.kind === 'input') {
      this.accumulator.recordForwardedUserMessage({ runId: this.runId, runtimeKind: RUNTIME_KIND, config: {} as never,
        platformAgentRunId: null, message: step.message, result: { accepted: true, turnId: step.turnId } as never,
        acceptedAt: new Date(step.at) });
      return;
    }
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

  /** The stored window, as the node serves it to the agent stream and the member projection queries. */
  readStored = async (): Promise<RunProjection> => new LocalMemoryRunViewProjectionProvider('/unused').buildProjection({ source: this.source() });

  /** Every earlier page of the active trace, oldest first. */
  async earlierPages() {
    const provider = new LocalMemoryRunViewProjectionProvider('/unused');
    const pages = [];
    let beforeCursor: string | null = null;
    for (let i = 0; i < 100; i += 1) {
      const page = await provider.buildActiveTracePage({ source: this.source(), subjectFingerprint: 'conversation-order', beforeCursor });
      pages.unshift(page);
      if (!page.hasEarlier || !page.beforeCursor) break;
      beforeCursor = page.beforeCursor;
    }
    return pages;
  }

  storedTurnIds(): ReadonlySet<string> { return readStoredTurnIds(this.memoryDir); }

  async dispose(): Promise<void> { await fs.rm(this.root, { recursive: true, force: true }); }
}

/** Sets the node's clock: every stamp the node writes (trace `ts`, `occurredAt`) is the step's time. */
export type SetClock = (at: number) => void;

const wire = <T>(message: { toJSON?: () => unknown } | unknown): T => JSON.parse(JSON.stringify(message)) as T;

const newContext = (runId: string): AgentContext => new AgentContext({
  agentDefinitionId: 'agent-def', agentDefinitionName: 'Writer', llmModelIdentifier: 'm', runtimeKind: 'claude_agent_sdk',
  workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, isLocked: false, llmConfig: null,
}, new AgentRunState(runId, { id: runId, messages: [], createdAt: '', updatedAt: '' }));

export type View = Readonly<{ rows: Row[]; context: AgentContext; storedAtOpen?: RunProjection }>;

const viewOf = (runId: string, context: AgentContext): View => ({ context,
  rows: feedRows(context.state.conversation, useAgentActivityStore().getCompactionActivities(runId)) });

/**
 * E1 and E3, a page on the run's own stream (`/ws/agent`): it connects at step `openAt` (a snapshot: the stored part, the
 * unconfirmed turns' frames, the base), then follows the numbered frames. A runtime switch is a new activation, a new
 * sequence; the page reconnects to it (a new snapshot) as `AgentStreamingService` does.
 */
export const followAgentStream = async (history: SyntheticHistory, openAt: number, setClock: SetClock): Promise<View> => {
  const node = await SyntheticNode.create(history.runId);
  try {
    const context = newContext(history.runId);
    const mapper = getAgentRunEventMessageMapper();
    const dispatch = (message: ServerMessage) => dispatchAgentStreamMessage(message, { kind: 'standalone', context, runId: history.runId });
    let inputState: Record<string, unknown> | null = null;
    let sequence: AgentStreamSequence | null = null;
    let unsubscribe: (() => void) | null = null;
    const activate = () => {
      sequence?.dispose();
      sequence = new AgentStreamSequence(history.runId, { storedTurnIds: () => node.storedTurnIds(),
        whenPersisted: async () => undefined, map: (event) => mapper.map(event) });
      sequence.recordPredating();
    };
    const connect = async () => {
      unsubscribe?.();
      await new Promise((resolve) => setTimeout(resolve, 0)); // the turn confirmations (whenPersisted) settle
      const current = sequence!;
      const base = current.base();
      const snapshot = await activeRunSnapshot(current, base, node.readStored, () => inputState as never);
      const message = parseAgentStreamMessage(JSON.stringify(agentStreamSnapshotMessage(snapshot)));
      if (message.type !== 'AGENT_STREAM_SNAPSHOT') throw new Error('expected a snapshot');
      applyAgentStreamSnapshot(history.runId, context, message.payload, dispatch);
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
    if (openAt >= history.steps.length) await connect();
    await new Promise((resolve) => setTimeout(resolve, 0));
    unsubscribe?.();
    return viewOf(history.runId, context);
  } finally {
    await node.dispose();
  }
};

/** E2: the stopped run opened or reloaded: the whole stored part, no frames (`storedRunSnapshot`). */
export const openStoppedRun = async (history: SyntheticHistory, setClock: SetClock) => {
  const node = await SyntheticNode.create(history.runId);
  try {
    for (const step of history.steps) { setClock(step.at); node.record(step); }
    const context = newContext(history.runId);
    const message = parseAgentStreamMessage(JSON.stringify(agentStreamSnapshotMessage(await storedRunSnapshot(history.runId, node.readStored))));
    if (message.type !== 'AGENT_STREAM_SNAPSHOT') throw new Error('expected a snapshot');
    applyAgentStreamSnapshot(history.runId, context, message.payload,
      (frame) => dispatchAgentStreamMessage(frame, { kind: 'standalone', context, runId: history.runId }));
    const stored = await node.readStored();
    // E6: the earlier pages, each shown by the browse presentation, oldest first.
    const pages = await node.earlierPages();
    const earlierRows = pages.flatMap((page) => browseRows(asGraphqlPageEvents(page.events)));
    return { view: viewOf(history.runId, context), stored, earlierRows, pageCount: pages.length };
  } finally {
    await node.dispose();
  }
};

/**
 * The page's events as the GraphQL query returns them: each visual named by the union's type (the server's
 * `EventMonitorActiveTracePageVisualUnion.resolveType`, restated here because the harness has no GraphQL layer).
 */
const VISUAL_TYPENAMES: Record<string, string> = {
  user: 'EventMonitorUserVisual', inter_agent: 'EventMonitorInterAgentVisual', assistant_text: 'EventMonitorAssistantTextVisual',
  thinking: 'EventMonitorThinkingVisual', tool_card: 'EventMonitorToolCardVisual', media: 'EventMonitorMediaVisual',
  compaction: 'EventMonitorCompactionVisual',
};
const asGraphqlPageEvents = (events: readonly unknown[]): Parameters<typeof buildEventMonitorActiveTraceBrowsePresentation>[0] =>
  wire<Array<{ visuals: Array<{ kind: string }> }>>(events).map((event) => ({ ...event,
    visuals: event.visuals.map((visual) => ({ ...visual, __typename: VISUAL_TYPENAMES[visual.kind] })) })) as never;

/** The rows the earlier-pages browse presentation shows for one page. */
export const browseRows = (events: Parameters<typeof buildEventMonitorActiveTraceBrowsePresentation>[0]): Row[] =>
  buildEventMonitorActiveTraceBrowsePresentation(events).flatMap((item): Row[] => {
    if (item.kind === 'user') return [['user', item.message.peerOwnerNode ?? null, item.message.text.trim(), null, null]];
    if (item.kind === 'compaction') return [['compaction', null, item.activity.phase, null, null]];
    return item.visuals.flatMap((visual): Row[] => {
      if (visual.kind === 'text') return visual.content.trim() ? [['text', null, visual.content.trim(), null, null]] : [];
      if (visual.kind === 'thinking') return [['think', null, visual.content.trim(), null, null]];
      if (visual.kind === 'tool') return [['tool', null, visual.presentation.toolName,
        `${visual.presentation.invocationId}:${toolStatus(visual.presentation.statusKey)}`, null]];
      if (visual.kind === 'inter_agent') return [['inter_agent', visual.segment.senderAgentRunId ?? null, visual.segment.content.trim(), null, null]];
      return [['media', null, visual.segment.urls.join(','), null, null]];
    });
  });

/**
 * E4 (Team) and E5 (Org): a member opened while its root runs. The root's stream has carried the member's frames into its
 * context since the page opened (step 0, through the node's presentation adapter and the web's root dispatch); at step
 * `openAt` the member is opened: `memberLoader.ensure` with the root's target (the stored window read then, live tool
 * authority on); then the frames go on.
 */
export const openRootMember = async (history: SyntheticHistory, rootKind: 'agent_team' | 'agent_org', openAt: number,
  setClock: SetClock): Promise<View> => {
  const node = await SyntheticNode.create(history.runId);
  try {
    const context = newContext(history.runId);
    const root = { rootSubjectKind: rootKind, rootRunId: `${rootKind}-root` } as const;
    const identity = createCollaborationMemberExecutionIdentity({ root, memberAddress: '/writer', agentRunId: history.runId });
    const resolve = (agentRunId: string) => agentRunId === history.runId ? identity : null;
    const teamAdapter = new TeamAgentEventAdapter(resolve);
    const orgAdapter = new CollaborationAgentPresentationEventAdapter(resolve);
    let changeSequence = 0;
    const deliver = (step: HistoryStep) => {
      const target = rootKind === 'agent_team'
        ? { kind: 'team_member', context, teamRunId: root.rootRunId, agentRunId: history.runId, memberAddress: '/writer' } as const
        : { kind: 'agent_org_member', context, orgRunId: root.rootRunId, agentRunId: history.runId, memberAddress: '/writer' } as const;
      if (step.kind === 'switch') return;
      if (rootKind === 'agent_org') {
        const raw = step.kind === 'input'
          ? { kind: 'member_input', message: step.message, receivedAt: new Date(step.at).toISOString() } as const
          : { kind: 'agent_run', event: step.event } as const;
        const result = orgAdapter.adapt(identity, raw as never);
        if (result.kind !== 'publish') return;
        dispatchAgentStreamMessage(toAgentPresentationProjectionMessage(wire(result.message), history.runId), target as never);
        return;
      }
      if (step.kind === 'input') {
        // The Team posts the member's input and presents it as its MEMBER_INPUT_MESSAGE (team-execution-view-projector.ts).
        const input = buildTeamMemberInputEventPayload({ rootTeamRunId: root.rootRunId, recipientAgentRunId: history.runId,
          message: step.message, receivedAt: new Date(step.at).toISOString() });
        const message = parseTeamStreamServerMessage(wire({ type: 'MEMBER_INPUT_MESSAGE', payload: {
          change_sequence: ++changeSequence, recipient_agent_run_id: input.recipientAgentRunId, message_id: input.messageId,
          dedupe_key: input.dedupeKey, content: input.content, input_origin: input.inputOrigin, received_at: input.receivedAt,
          context_file_paths: input.contextFilePaths.map((file) => ({ path: file.path, type: file.type })),
          sender_agent_run_id: input.senderAgentRunId, parent_communication_message_id: input.parentCommunicationMessageId,
          sender_peer_node: input.senderPeerNode,
        } }));
        dispatchAgentStreamMessage(toAgentProjectionMessage(message as never, history.runId), target);
        return;
      }
      const result = teamAdapter.adapt(step.event as AgentRunEvent);
      if (result.kind !== 'publish') return;
      const message = parseTeamStreamServerMessage(wire(projectTeamAgentEventMessage(identity, result.event, ++changeSequence)));
      if (!('agent_run_id' in message.payload)) return;
      dispatchAgentStreamMessage(toAgentProjectionMessage(message as never, history.runId), target);
    };
    const loader = new MemberLoader();
    let storedAtOpen: RunProjection | undefined;
    const open = async () => {
      storedAtOpen = await node.readStored();
      loader.beginRoot('root');
      const outcome = await loader.ensure('root', history.runId, () => ({
        agent: context,
        conversationDefaults: { agentDefinitionId: 'agent-def', agentName: 'Writer', llmModelIdentifier: 'm' } as never,
        fetchProjection: async () => wire(await node.readStored()),
        fetchFileChanges: async () => [],
        liveToolAuthority: () => true,
      }));
      if (outcome !== 'hydrated') throw new Error(`member load: ${outcome}`);
    };
    for (let i = 0; i < history.steps.length; i += 1) {
      if (i === openAt) await open();
      const step = history.steps[i]!;
      setClock(step.at);
      node.record(step);
      deliver(step);
    }
    if (openAt >= history.steps.length) await open();
    return { ...viewOf(history.runId, context), storedAtOpen };
  } finally {
    await node.dispose();
  }
};
