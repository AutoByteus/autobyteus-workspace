import 'reflect-metadata';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentInputUserMessage } from '../../autobyteus-ts/dist/agent/message/agent-input-user-message.js';
import { SenderType } from '../../autobyteus-ts/dist/agent/sender-type.js';
import { AgentRunEventType, type AgentRunEvent } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-event';
import { AgentRunConfig } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-config';
import { AgentRunContext } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-context';
import { AgentRunEventPipeline } from '../../autobyteus-server-ts/src/agent-execution/events/agent-run-event-pipeline';
import { FileChangeEventProcessor } from '../../autobyteus-server-ts/src/agent-execution/events/processors/file-change/file-change-event-processor';
import { AgentRunInputRowEventTransformer } from '../../autobyteus-server-ts/src/agent-execution/events/processors/input-rows/agent-run-input-row-event-transformer';
import type { AgentRunInputRowSource } from '../../autobyteus-server-ts/src/agent-execution/input/agent-run-input-rows';
import { AgentSegmentLifecycleEventTransformer } from '../../autobyteus-server-ts/src/agent-execution/events/processors/segment-lifecycle/agent-segment-lifecycle-event-transformer';
import { AgentSegmentLifecycleState } from '../../autobyteus-server-ts/src/agent-execution/events/processors/segment-lifecycle/agent-segment-lifecycle-state';
import { LifecycleStatusEventTransformer } from '../../autobyteus-server-ts/src/agent-execution/events/processors/lifecycle-status/lifecycle-status-event-transformer';
import { AgentTurnLifecycleState } from '../../autobyteus-server-ts/src/agent-execution/events/processors/lifecycle-status/agent-turn-lifecycle-state';
import { ExternalRuntimeMemoryWriter } from '../../autobyteus-server-ts/src/agent-memory/store/external-runtime-memory-writer';
import { RuntimeMemoryEventAccumulator } from '../../autobyteus-server-ts/src/agent-memory/services/runtime-memory-event-accumulator';
import { AgentMemoryService } from '../../autobyteus-server-ts/src/agent-memory/services/agent-memory-service';
import { MemoryFileStore } from '../../autobyteus-server-ts/src/agent-memory/store/memory-file-store';
import { buildHistoricalReplayEvents } from '../../autobyteus-server-ts/src/run-history/projection/transformers/raw-trace-to-historical-replay-events';
import { getAgentRunEventMessageMapper, isClientRunEvent } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-run-event-message-mapper';
import { historyFrames } from '../../autobyteus-server-ts/src/services/agent-streaming/history-frames';
import { RuntimeKind } from '../../autobyteus-server-ts/src/runtime-management/runtime-kind-enum';
import { CodexThreadEventName } from '../../autobyteus-server-ts/src/agent-execution/backends/codex/events/codex-thread-event-name';
import { createCodexThreadEventHarness } from '../../autobyteus-server-ts/tests/fixtures/codex-thread-event-harness';
import { ClaudeSessionEventConverter } from '../../autobyteus-server-ts/src/agent-execution/backends/claude/events/claude-session-event-converter';
import { ClaudeSessionEventName } from '../../autobyteus-server-ts/src/agent-execution/backends/claude/events/claude-session-event-name';
import { createSessionHarness, fixturePath, waitFor } from '../../autobyteus-server-ts/tests/unit/agent-execution/backends/acp/acp-fake-agent-harness';
import { AgyStreamEventConverter } from '../../autobyteus-server-ts/src/agent-execution/backends/antigravity/stream/agy-stream-event-converter';
import { parseAgyStreamMessage } from '../../autobyteus-server-ts/src/agent-execution/backends/antigravity/stream/agy-stream-message';
import { AutoByteusStreamEventConverter } from '../../autobyteus-server-ts/src/agent-execution/backends/autobyteus/events/autobyteus-stream-event-converter';
import { StreamEventType } from '../../autobyteus-ts/dist/agent/streaming/events/stream-events.js';
import { MemoryManager } from '../../autobyteus-ts/dist/memory/memory-manager.js';
import { FileMemoryStore } from '../../autobyteus-ts/dist/memory/store/file-store.js';
import { ToolInvocation } from '../../autobyteus-ts/dist/agent/tool-invocation.js';
import { ToolResultEvent } from '../../autobyteus-ts/dist/agent/events/agent-events.js';
import { LLMUserMessage } from '../../autobyteus-ts/dist/llm/user-message.js';
import { CompleteResponse } from '../../autobyteus-ts/dist/llm/utils/response-types.js';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { applyLiveAgentFrame } from '~/services/agentStreaming/agentStreamMessageProjector';
import { parseAgentStreamMessage } from '~/services/agentStreaming/protocol/agentStreamEnvelope';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import type { ServerMessage } from '~/services/agentStreaming/protocol';
import { feedRows, type Row } from './conversationEntryPoints';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: async () => ({ data: { getRunFileChanges: [] } }) }) }));

/**
 * autobyteus-688 Part B, Step 1 writer gate (design-spec.md Step 1, SR-013): for each runtime, its real event converter's
 * output goes through the run's event pipeline into its memory writer, and the same events through the node's live
 * mapper. The run's stored history, as history frames (`historyFrames`), folded by the web's stream handlers, must give
 * the rows its live frames give. The pipeline is the default one's row-shaping parts (processors, segment lifecycle,
 * status); token usage is left out (it makes no row, and its persistence writes a database). Invented content only.
 */

const RUN = 'gate-run';
let clock = Date.UTC(2026, 11, 1, 9, 0, 0);
const tick = (ms = 40) => { clock += ms; vi.setSystemTime(clock); return clock; };
beforeEach(() => { setActivePinia(createPinia()); vi.useFakeTimers({ toFake: ['Date'] }); });
afterEach(() => vi.useRealTimers());

const mapper = getAgentRunEventMessageMapper();
const parsed = (message: unknown): ServerMessage => parseAgentStreamMessage(JSON.stringify(message)) as ServerMessage;

/** The one builder: the web's stream handlers fold frames into a fresh view. */
const fold = (frames: readonly ServerMessage[]): Row[] => {
  setActivePinia(createPinia());
  const context = new AgentContext({ agentDefinitionId: 'agent-def', agentDefinitionName: 'Writer', llmModelIdentifier: 'm',
    runtimeKind: 'codex_app_server', workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, isLocked: false, llmConfig: null,
  }, new AgentRunState(RUN, { id: RUN, messages: [], createdAt: '', updatedAt: '' }));
  for (const frame of frames) applyLiveAgentFrame(frame, { kind: 'standalone', context, runId: RUN });
  // Stricter than the invariant test's rows: each tool row also names its card kind and its arguments.
  const cards = new Map(context.state.conversation.messages.flatMap((message) => message.type === 'ai' ? message.segments : [])
    .flatMap((segment) => 'invocationId' in segment ? [[String(segment.invocationId),
      `${segment.type} ${JSON.stringify((segment as { arguments?: unknown }).arguments ?? null)}`] as const] : []));
  return feedRows(context.state.conversation, useAgentActivityStore().getCompactionActivities(RUN))
    .map((row): Row => row[0] === 'tool' ? [row[0], row[1], `${row[2]} [${cards.get(row[3]!.split(':')[0]!) ?? '?'}]`, row[3], row[4]] : row);
};
const show = (rows: readonly Row[]) => rows.map((row) => row.filter((part) => part !== null).join(' | '));

/** The run's event pipeline, its row-shaping parts (token usage left out: it makes no row and persists to a database). */
const rowShapingPipeline = () => new AgentRunEventPipeline([new FileChangeEventProcessor()],
  [new AgentSegmentLifecycleEventTransformer(), new AgentRunInputRowEventTransformer()], [new LifecycleStatusEventTransformer()]);

/**
 * The run's answer to "which input starts this turn" for one forwarded input: once, at an input's turn start, as the run's
 * ledger answers it (a turn the runtime started on its own starts no input, autobyteus-695).
 */
const inputStarting = (message: AgentInputUserMessage): AgentRunInputRowSource => {
  let taken = false;
  return { rowForTurnStart: (turnId, origin) => taken || origin !== 'input' ? null : (taken = true, { message, turnId, preface: null }) };
};

/** A turn of a runtime: the person's input and the runtime's converter output for it. */
type RuntimeTurn = Readonly<{ text: string; events: () => AgentRunEvent[] | Promise<AgentRunEvent[]> }>;

/**
 * Drives a runtime's turns through the pipeline into the external recorder and the live mapper; returns both folds.
 * The input's row is the run's `USER_MESSAGE` right after its turn's start (C-3), as the row step publishes it.
 */
const driveExternal = (runtimeKind: RuntimeKind, turns: readonly RuntimeTurn[]) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-gate-'));
  const memoryDir = path.join(root, RUN);
  fs.mkdirSync(memoryDir, { recursive: true });
  try {
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
    const recorder = new RuntimeMemoryEventAccumulator({ runId: RUN, writer, toolTraceLifecycleGroups: writer.readToolTraceLifecycleGroups() });
    const pipeline = rowShapingPipeline();
    const runContext = new AgentRunContext({ runId: RUN, config: new AgentRunConfig({ runtimeKind, agentDefinitionId: 'agent-def',
      llmModelIdentifier: 'm', autoExecuteTools: true, workspaceId: '/tmp/workspace', llmConfig: null, memberExecutionContext: null,
      memoryDir }), runtimeContext: null });
    const lifecycleState = new AgentTurnLifecycleState();
    const segmentLifecycleState = new AgentSegmentLifecycleState();
    const live: ServerMessage[] = [];
    const deliver = (event: AgentRunEvent) => {
      const stamped = { ...event, occurredAt: tick() };
      recorder.recordRunEvent(stamped);
      // A token usage event makes no row, and the mapper takes only a stored one (the run's pipeline adds that part).
      if (stamped.eventType === AgentRunEventType.TOKEN_USAGE_UPDATED) return;
      if (isClientRunEvent(stamped)) live.push(parsed(mapper.map(stamped)));
    };
    return (async () => {
      let n = 0;
      for (const turn of turns) {
        n += 1;
        tick(60_000);
        const message = new AgentInputUserMessage(turn.text, SenderType.USER, null, { message_id: `gate-message-${n}`, dedupe_key: `gate:${n}` });
        // The run's row step publishes the input's row right after its turn's start (C-3); the recorder keeps it.
        const processed = await pipeline.process({ runContext: runContext as never, events: await turn.events(), lifecycleState,
          segmentLifecycleState, inputRows: inputStarting(message) });
        for (const event of processed) deliver(event);
      }
      const service = new AgentMemoryService(new MemoryFileStore(root, { runRootSubdir: '' }));
      const replay = buildHistoricalReplayEvents(service.getChatRawTraceSnapshot(RUN).rawTraces);
      const history = historyFrames(RUN, replay).map(parsed);
      return { history: show(fold(history)), live: show(fold(live)) };
    })().finally(() => fs.rmSync(root, { recursive: true, force: true }));
  } catch (error) {
    fs.rmSync(root, { recursive: true, force: true });
    throw error;
  }
};

describe('Step 1 writer gate: each runtime\'s stored history folds to its live rows', () => {
  it('Codex (its thread-event converter through CodexThread): messages, reasoning, commands, a failed command', async () => {
    const harness = createCodexThreadEventHarness(RUN);
    type Emit = (method: string, params: Record<string, unknown>) => void;
    /** A Codex turn: its notifications through the real thread and converter, between its start and its completion. */
    const turn = (turnId: string, body: (emit: Emit) => void) => (): AgentRunEvent[] => {
      const events: AgentRunEvent[] = [];
      const emit: Emit = (method, params) => { events.push(...harness.emitThroughThread({ method, params: { threadId: 'thread-1', turnId, ...params } as never })); };
      emit(CodexThreadEventName.TURN_STARTED, { turn: { id: turnId, status: 'inProgress' } });
      body(emit);
      emit(CodexThreadEventName.TURN_COMPLETED, { turn: { id: turnId, status: 'completed', items: [], itemsView: 'notLoaded', error: null } });
      return events;
    };
    const agentMessage = (emit: Emit, id: string, text: string) => {
      emit(CodexThreadEventName.ITEM_STARTED, { item: { id, type: 'agentMessage', text: '' } });
      emit(CodexThreadEventName.ITEM_AGENT_MESSAGE_DELTA, { itemId: id, delta: text });
      emit(CodexThreadEventName.ITEM_COMPLETED, { item: { id, type: 'agentMessage', text } });
    };
    const command = (emit: Emit, id: string, cmd: string, output: string, exitCode = 0) => {
      emit(CodexThreadEventName.ITEM_STARTED, { item: { id, type: 'commandExecution', command: cmd, cwd: '/w', status: 'inProgress' } });
      emit(CodexThreadEventName.ITEM_COMPLETED, { item: { id, type: 'commandExecution', command: cmd, cwd: '/w',
        status: exitCode === 0 ? 'completed' : 'failed', aggregatedOutput: output, exitCode } });
    };
    const result = await driveExternal(RuntimeKind.CODEX_APP_SERVER, [
      { text: 'Check the build.', events: turn('codex-turn-1', (emit) => {
        emit(CodexThreadEventName.ITEM_COMPLETED, { item: { id: 'r-1', type: 'reasoning', summary: [{ text: 'Run the build first.' }] } });
        agentMessage(emit, 'm-1', 'Let me look.');
        command(emit, 'c-1', "/bin/bash -lc 'make build'", 'build ok\n');
        command(emit, 'c-2', "/bin/bash -lc 'make test'", 'boom\n', 2);
        agentMessage(emit, 'm-2', 'The build is green; one test fails.');
      }) },
      { text: 'Thanks.', events: turn('codex-turn-2', (emit) => agentMessage(emit, 'm-3', "You're welcome.")) },
    ]);
    console.log(`[writer-gate] Codex live:\n${result.live.join('\n')}\n[writer-gate] Codex history:\n${result.history.join('\n')}`);
    expect(result.live.length).toBeGreaterThan(4);
    expect(result.history).toEqual(result.live);
  });

  it('Claude (its session event converter): text, a tool segment with its lane metadata, its execution, reasoning', async () => {
    const converter = new ClaudeSessionEventConverter(RUN);
    type Emit = (method: ClaudeSessionEventName, params: Record<string, unknown>) => void;
    const turn = (turnId: string, body: (emit: Emit) => void) => (): AgentRunEvent[] => {
      const events: AgentRunEvent[] = [];
      const emit: Emit = (method, params) => { events.push(...converter.convert({ method, params: { turnId, turn_id: turnId, ...params } as never })); };
      emit(ClaudeSessionEventName.TURN_STARTED, { origin: 'input' }); // As the session's turn tracker sends it (autobyteus-695).
      body(emit);
      emit(ClaudeSessionEventName.TURN_COMPLETED, {});
      return events;
    };
    const segment = (emit: Emit, id: string, type: 'text' | 'reasoning', text: string) => {
      emit(ClaudeSessionEventName.ITEM_ADDED, { id, segment_type: type });
      emit(ClaudeSessionEventName.ITEM_OUTPUT_TEXT_DELTA, { id, segment_type: type, delta: text });
      emit(ClaudeSessionEventName.ITEM_OUTPUT_TEXT_COMPLETED, { id, segment_type: type });
    };
    const bash = (emit: Emit, id: string, command: string, result: string) => {
      emit(ClaudeSessionEventName.ITEM_ADDED, { id, segment_type: 'tool_call', tool_name: 'Bash', arguments: { command } });
      emit(ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_STARTED, { invocation_id: id, tool_name: 'Bash', arguments: { command } });
      emit(ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_COMPLETED, { invocation_id: id, tool_name: 'Bash', arguments: { command }, result });
      emit(ClaudeSessionEventName.ITEM_COMPLETED, { id, segment_type: 'tool_call', tool_name: 'Bash', arguments: { command },
        metadata: { tool_name: 'Bash', arguments: { command }, result } });
    };
    const result = await driveExternal(RuntimeKind.CLAUDE_AGENT_SDK, [
      { text: 'Check the build.', events: turn('claude-turn-1', (emit) => {
        segment(emit, 'claude-r-1', 'reasoning', 'Run the build first.');
        segment(emit, 'claude-t-1', 'text', 'Let me look.');
        bash(emit, 'toolu-1', 'make build', 'build ok');
        segment(emit, 'claude-t-2', 'text', 'The build is green.');
      }) },
      { text: 'Thanks.', events: turn('claude-turn-2', (emit) => segment(emit, 'claude-t-3', 'text', "You're welcome.")) },
      // A command the person denies (V-4): asked for approval, then denied.
      { text: 'Clean the cache.', events: turn('claude-turn-3', (emit) => {
        emit(ClaudeSessionEventName.ITEM_ADDED, { id: 'toolu-2', segment_type: 'tool_call', tool_name: 'Bash', arguments: { command: 'rm -rf /tmp/cache' } });
        emit(ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_REQUEST_APPROVAL, { invocation_id: 'toolu-2', tool_name: 'Bash', arguments: { command: 'rm -rf /tmp/cache' } });
        emit(ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_DENIED, { invocation_id: 'toolu-2', tool_name: 'Bash', arguments: { command: 'rm -rf /tmp/cache' }, reason: 'not now' });
        emit(ClaudeSessionEventName.ITEM_COMPLETED, { id: 'toolu-2', segment_type: 'tool_call', tool_name: 'Bash', arguments: { command: 'rm -rf /tmp/cache' } });
        segment(emit, 'claude-t-4', 'text', 'Understood, I left the cache.');
      }) },
      // A command running when the person stops the turn.
      { text: 'Watch the logs.', events: () => {
        const events: AgentRunEvent[] = [];
        const emit: Emit = (method, params) => { events.push(...converter.convert({ method, params: { turnId: 'claude-turn-4', turn_id: 'claude-turn-4', ...params } as never })); };
        emit(ClaudeSessionEventName.TURN_STARTED, { origin: 'input' });
        emit(ClaudeSessionEventName.ITEM_ADDED, { id: 'toolu-3', segment_type: 'tool_call', tool_name: 'Bash', arguments: { command: 'tail -f app.log' } });
        emit(ClaudeSessionEventName.ITEM_COMMAND_EXECUTION_STARTED, { invocation_id: 'toolu-3', tool_name: 'Bash', arguments: { command: 'tail -f app.log' } });
        emit(ClaudeSessionEventName.TURN_INTERRUPTED, {});
        return events;
      } },
    ]);
    console.log(`[writer-gate] Claude live:\n${result.live.join('\n')}\n[writer-gate] Claude history:\n${result.history.join('\n')}`);
    expect(result.live.length).toBeGreaterThan(4);
    expect(result.history).toEqual(result.live);
  });

  it.each(['prompt', 'mcp2'])('Grok/ACP (its session over the recorded %s traffic): tools, replies', async (fixture) => {
    const harness = createSessionHarness({ fixture: fixturePath(fixture), autoExecuteTools: true });
    try {
      await harness.connection.initialize();
      await harness.session.openNew({ cwd: os.tmpdir(), mcpServers: [], _meta: { rules: 'rules', yoloMode: true } });
      const result = await driveExternal(RuntimeKind.GROK_BUILD, [{ text: 'go', events: async () => {
        const events = [...harness.session.startTurn('acp-turn-1', [{ type: 'text', text: 'go' }])];
        harness.events.length = 0;
        await waitFor(() => harness.events.some((event) => event.eventType === AgentRunEventType.TURN_COMPLETED
          || event.eventType === AgentRunEventType.TURN_INTERRUPTED || event.eventType === AgentRunEventType.ERROR), 20_000);
        return [...events, ...harness.events];
      } }]);
      console.log(`[writer-gate] Grok/ACP ${fixture} live:\n${result.live.join('\n')}\n[writer-gate] Grok/ACP ${fixture} history:\n${result.history.join('\n')}`);
      expect(result.live.length).toBeGreaterThan(2);
      expect(result.history).toEqual(result.live);
    } finally {
      harness.session.close();
      await harness.connection.close();
    }
  });

  it.each(['multi_turn', 'run_command_allowed', 'run_command_nonzero', 'run_command_denied', 'file_write_allowed', 'view_file'])(
    'Antigravity (its stream converter over the recorded CLI capture %s)', async (capture) => {
      const file = path.resolve(__dirname, '../../tickets/done/antigravity-cli-runtime-redesign-20260924/agy-tool-event-capture', `${capture}.stdout.jsonl`);
      const messages = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => parseAgyStreamMessage(line))
        .filter((message): message is NonNullable<typeof message> => message !== null);
      const init = messages.find((message) => message.event === 'init');
      if (!init || init.event !== 'init') throw new Error('the capture has no init');
      const converter = new AgyStreamEventConverter(RUN, init.conversation_id, 'gemini-3.8-flash-low');
      // One turn per result, as the CLI ends each.
      const turns: (typeof messages)[] = [[]];
      for (const message of messages) {
        if (message.event === 'init') continue;
        turns.at(-1)!.push(message);
        if (message.event === 'result') turns.push([]);
      }
      const result = await driveExternal(RuntimeKind.ANTIGRAVITY_CLI, turns.filter((turn) => turn.length).map((turn, index) => ({
        text: `Turn ${index + 1} of ${capture}.`,
        events: () => [...converter.startTurn(`agy-turn-${index + 1}`), ...turn.flatMap((message) => converter.convert(message))],
      })));
      console.log(`[writer-gate] Antigravity ${capture} live:\n${result.live.join('\n')}\n[writer-gate] Antigravity ${capture} history:\n${result.history.join('\n')}`);
      expect(result.live.length).toBeGreaterThan(1);
      expect(result.history).toEqual(result.live);
    });

  it('native (its stream events through its converter; its memory written by its MemoryManager in the loop\'s order)', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'writer-gate-native-'));
    try {
      const memory = new MemoryManager({ store: new FileMemoryStore(path.join(root, RUN), RUN, { agentRootSubdir: '' }) });
      const converter = new AutoByteusStreamEventConverter(RUN);
      const pipeline = rowShapingPipeline();
      const runContext = new AgentRunContext({ runId: RUN, config: new AgentRunConfig({ runtimeKind: RuntimeKind.AUTOBYTEUS,
        agentDefinitionId: 'agent-def', llmModelIdentifier: 'm', autoExecuteTools: true, workspaceId: '/tmp/workspace', llmConfig: null,
        memberExecutionContext: null }), runtimeContext: null });
      const lifecycleState = new AgentTurnLifecycleState();
      const segmentLifecycleState = new AgentSegmentLifecycleState();
      const live: ServerMessage[] = [];
      /** Native stream events through the real converter and the run's pipeline, delivered as the run delivers them. */
      const stream = async (events: Array<{ event_type: string; data: Record<string, unknown> }>, row?: AgentInputUserMessage) => {
        const converted = events.flatMap((event) => { const one = converter.convert(event as never); return one ? [one] : []; });
        for (const event of await pipeline.process({ runContext: runContext as never, events: converted, lifecycleState, segmentLifecycleState,
          inputRows: row ? inputStarting(row) : undefined })) {
          const stamped = { ...event, occurredAt: tick() };
          if (isClientRunEvent(stamped)) live.push(parsed(mapper.map(stamped)));
        }
      };
      const segment = (turnId: string, id: string, type: string, text: string) => [
        { event_type: StreamEventType.SEGMENT_EVENT, data: { event_type: 'SEGMENT_START', segment_id: id, turn_id: turnId, segment_type: type, payload: {} } },
        { event_type: StreamEventType.SEGMENT_EVENT, data: { event_type: 'SEGMENT_CONTENT', segment_id: id, turn_id: turnId, segment_type: type, payload: { delta: text } } },
        { event_type: StreamEventType.SEGMENT_EVENT, data: { event_type: 'SEGMENT_END', segment_id: id, turn_id: turnId, segment_type: type, payload: {} } },
      ];
      const user = (turnId: string, n: number, text: string) => {
        tick(60_000);
        memory.ingestUserMessage(new LLMUserMessage({ content: text }), turnId, 'LLMUserMessageReadyEvent', [], null,
          { messageId: `native-message-${n}`, dedupeKey: `native:${n}` });
        return new AgentInputUserMessage(text, SenderType.USER, null, { message_id: `native-message-${n}`, dedupe_key: `native:${n}` });
      };
      const tool = (turnId: string, id: string, command: string) => ({ invocation_id: id, tool_name: 'run_bash', turn_id: turnId, arguments: { command } });

      // Turn 1: the model answers text with two tool calls, the tools run, then reasoning and a closing text (its loop order).
      const row1 = user('nat-1', 1, 'Check the build.');
      tick(); memory.ingestAssistantToolResponse(new CompleteResponse({ content: 'Let me look.' }), [
        new ToolInvocation('run_bash', { command: 'make build' }, 'nat-1-a', 'nat-1'),
        new ToolInvocation('run_bash', { command: 'make test' }, 'nat-1-b', 'nat-1'),
      ], 'nat-1', 'LlmPhase');
      await stream([{ event_type: StreamEventType.TURN_STARTED, data: { turn_id: 'nat-1' } }, ...segment('nat-1', 'nat-1-s1', 'text', 'Let me look.'),
        { event_type: StreamEventType.TOOL_EXECUTION_STARTED, data: tool('nat-1', 'nat-1-a', 'make build') },
        { event_type: StreamEventType.TOOL_EXECUTION_STARTED, data: tool('nat-1', 'nat-1-b', 'make test') }], row1);
      tick(); memory.ingestToolResults([
        new ToolResultEvent('run_bash', 'build ok', 'nat-1-a', undefined, { command: 'make build' }, 'nat-1'),
        new ToolResultEvent('run_bash', undefined, 'nat-1-b', 'tests failed', { command: 'make test' }, 'nat-1'),
      ], 'nat-1');
      await stream([
        { event_type: StreamEventType.TOOL_EXECUTION_SUCCEEDED, data: { ...tool('nat-1', 'nat-1-a', 'make build'), result: 'build ok' } },
        { event_type: StreamEventType.TOOL_EXECUTION_FAILED, data: { ...tool('nat-1', 'nat-1-b', 'make test'), error: 'tests failed' } }]);
      tick(); memory.ingestAssistantResponse(new CompleteResponse({ content: 'The build is green; the tests fail.', reasoning: 'One command failed.' }), 'nat-1', 'LlmPhase');
      await stream([...segment('nat-1', 'nat-1-r', 'reasoning', 'One command failed.'), ...segment('nat-1', 'nat-1-s2', 'text', 'The build is green; the tests fail.'),
        { event_type: StreamEventType.TURN_COMPLETED, data: { turn_id: 'nat-1' } }]);
      // Turn 2: plain text.
      const row2 = user('nat-2', 2, 'Thanks.');
      tick(); memory.ingestAssistantResponse(new CompleteResponse({ content: "You're welcome." }), 'nat-2', 'LlmPhase');
      await stream([{ event_type: StreamEventType.TURN_STARTED, data: { turn_id: 'nat-2' } }, ...segment('nat-2', 'nat-2-s', 'text', "You're welcome."),
        { event_type: StreamEventType.TURN_COMPLETED, data: { turn_id: 'nat-2' } }], row2);

      const service = new AgentMemoryService(new MemoryFileStore(root, { runRootSubdir: '' }));
      const history = historyFrames(RUN, buildHistoricalReplayEvents(service.getChatRawTraceSnapshot(RUN).rawTraces)).map(parsed);
      const result = { history: show(fold(history)), live: show(fold(live)) };
      console.log(`[writer-gate] native live:\n${result.live.join('\n')}\n[writer-gate] native history:\n${result.history.join('\n')}`);
      expect(result.live.length).toBeGreaterThan(4);
      expect(result.history).toEqual(result.live);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

