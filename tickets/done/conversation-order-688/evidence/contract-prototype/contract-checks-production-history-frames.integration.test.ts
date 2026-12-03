import 'reflect-metadata';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { AgentRunEventType, type AgentRunEvent } from '../../autobyteus-server-ts/src/agent-execution/domain/agent-run-event';
import { AgentMemoryService } from '../../autobyteus-server-ts/src/agent-memory/services/agent-memory-service';
import { MemoryFileStore } from '../../autobyteus-server-ts/src/agent-memory/store/memory-file-store';
import { buildHistoricalReplayEvents } from '../../autobyteus-server-ts/src/run-history/projection/transformers/raw-trace-to-historical-replay-events';
import { turnIdOfReplayTurnGroup } from '../../autobyteus-server-ts/src/run-history/projection/historical-replay-event-identity';
import type { HistoricalReplayEvent } from '../../autobyteus-server-ts/src/run-history/projection/historical-replay-event-types';
import { getAgentRunEventMessageMapper, isClientRunEvent } from '../../autobyteus-server-ts/src/services/agent-streaming/agent-run-event-message-mapper';
import { historyFrames as productionHistoryFrames } from '../../autobyteus-server-ts/src/services/agent-streaming/history-frames';
import { inputRowEvents } from '../../autobyteus-server-ts/src/agent-execution/input/agent-run-input-rows';
import { AgentContext } from '~/types/agent/AgentContext';
import { AgentRunState } from '~/types/agent/AgentRunState';
import { dispatchAgentStreamMessage } from '~/services/agentStreaming/agentStreamMessageProjector';
import { parseAgentStreamMessage } from '~/services/agentStreaming/protocol/agentStreamEnvelope';
import { useAgentActivityStore } from '~/stores/agentActivityStore';
import type { ServerMessage } from '~/services/agentStreaming/protocol';
import { HISTORIES, type HistoryStep, type SyntheticHistory } from './syntheticRunHistory';
import { SyntheticNode, feedRows, followAgentStream, type Row } from './conversationEntryPoints';

vi.mock('~/utils/apolloClient', () => ({ getApolloClient: () => ({ query: async () => ({ data: { getRunFileChanges: [] } }) }) }));
vi.mock('~/stores/runHistoryStore', () => ({ useRunHistoryStore: () => ({
  applyRunNavigationEffect: () => true, refreshRunNavigationTopology: () => undefined, refreshTreeQuietly: () => undefined,
}) }));

/**
 * autobyteus-688 Part B, data contract validation (disposable prototype, not committed).
 * C-2: the stored traces of a run become the same frames as live, through the node's real mapper; each frame passes the
 * web's strict parser; folded by the web's stream handlers they give the rows of the live view (UC-1, UC-2). C-4/C-5: the
 * fold of whole turns split anywhere equals the fold of all (UC-5). C-1/UC-4: confirmed turns from history plus the open
 * turn's live frames equal live. C-3: USER_MESSAGE does not exist yet; its stand-in is the Team's MEMBER_INPUT_MESSAGE
 * (the same user-row payload). Every gap found is collected, not thrown, and printed.
 */

const setClock = (at: number) => vi.setSystemTime(at);
beforeEach(() => { setActivePinia(createPinia()); vi.useFakeTimers({ toFake: ['Date'] }); });
afterEach(() => vi.useRealTimers());

type Frame = ServerMessage;
const gaps = new Map<string, string>();
const gap = (key: string, detail: string) => { if (!gaps.has(key)) gaps.set(key, detail); };

const mapper = getAgentRunEventMessageMapper();
const wire = (message: unknown) => JSON.stringify(message);

/** A run event through the real mapper and the web's strict parser. */
const frameOf = (event: AgentRunEvent, kind: string): Frame | null => {
  try {
    const message = mapper.map(event);
    const parsed = parseAgentStreamMessage(wire(message));
    return parsed as Frame;
  } catch (error) {
    gap(`frame:${kind}`, String(error).slice(0, 300));
    return null;
  }
};

const event = (runId: string, eventType: AgentRunEventType, payload: Record<string, unknown>, at: number): AgentRunEvent =>
  ({ eventType, runId, payload, statusHint: null, occurredAt: at });

/** C-2, production: the run's stored traces as frames (historyRunEvents through the one live mapper). */
const historyFrames = (runId: string, replay: readonly HistoricalReplayEvent[], keepTurn: (turn: string | null) => boolean = () => true): Frame[] =>
  productionHistoryFrames(runId, replay.filter((item) => item.kind === 'system_instruction' || keepTurn(turnIdOfReplayTurnGroup(item.turnGroupId))))
    .map((frame) => { try { return parseAgentStreamMessage(wire(frame)) as Frame; } catch (error) { gap(`frame:${frame.type}`, String(error).slice(0, 300)); return null; } })
    .filter((frame): frame is Frame => frame !== null);

const newContext = (runId: string): AgentContext => new AgentContext({
  agentDefinitionId: 'agent-def', agentDefinitionName: 'Writer', llmModelIdentifier: 'm', runtimeKind: 'claude_agent_sdk',
  workspaceId: null, workspaceMetadata: null, autoExecuteTools: true, isLocked: false, llmConfig: null,
}, new AgentRunState(runId, { id: runId, messages: [], createdAt: '', updatedAt: '' }));

/** The one builder: the web's stream handlers fold frames into a fresh view. */
const fold = (runId: string, frames: readonly Frame[]): Row[] => {
  setActivePinia(createPinia()); // each fold is its own view: its own Activity store
  const context = newContext(runId);
  for (const frame of frames) dispatchAgentStreamMessage(frame, { kind: 'standalone', context, runId });
  return feedRows(context.state.conversation, useAgentActivityStore().getCompactionActivities(runId));
};

/** The run recorded up to step `upTo` on a node; its stored traces replayed. */
const recordAndReplay = async (history: SyntheticHistory, upTo = history.steps.length) => {
  const node = await SyntheticNode.create(history.runId);
  try {
    for (const step of history.steps.slice(0, upTo)) { setClock(step.at); node.record(step); }
    const service = new AgentMemoryService(new MemoryFileStore(path.dirname(node.memoryDir), { runRootSubdir: '' }));
    return buildHistoricalReplayEvents(service.getChatRawTraceSnapshot(path.basename(node.memoryDir)).rawTraces);
  } finally {
    await node.dispose();
  }
};

/** B's live frames for steps: each client event through the mapper. Inputs publish their rows as run events (C-3). */
const liveFrames = (_history: SyntheticHistory, steps: readonly HistoryStep[]): Frame[] => steps.flatMap((step): Frame[] => {
  if (step.kind !== 'event' || !isClientRunEvent(step.event)) return [];
  if (step.event.eventType === AgentRunEventType.AGENT_INPUT_STATE) return []; // the pending tray, not rows (C-3)
  const frame = frameOf(step.event, `live:${step.event.eventType}`);
  return frame ? [frame] : [];
});

import { AgentInputUserMessage } from '../../autobyteus-ts/dist/agent/message/agent-input-user-message.js';
import { SenderType } from '../../autobyteus-ts/dist/agent/sender-type.js';

/** H-edge: reasoning, a failed tool, a denied tool (approval asked), a tool log, an interrupted turn. Invented. */
const hEdge = (): SyntheticHistory => {
  const runId = 'run-edge';
  const steps: HistoryStep[] = [];
  let clock = Date.UTC(2026, 10, 30, 20, 0, 0);
  const ev = (eventType: AgentRunEventType, payload: Record<string, unknown>) => {
    clock += 40; steps.push({ kind: 'event', at: clock, event: { eventType, runId, payload, statusHint: null, occurredAt: clock } });
  };
  const input = (turnId: string, n: number, text: string) => {
    clock += 60_000;
    const message = new AgentInputUserMessage(text, SenderType.USER, null, { message_id: `edge-message-${n}`, dedupe_key: `edge:${n}` });
    steps.push({ kind: 'input', at: clock, turnId, sequence: n, message });
    ev(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId });
    for (const row of inputRowEvents(runId, { message, turnId, preface: null })) ev(row.eventType, row.payload);
  };
  const segment = (turnId: string, id: string, type: string, text: string) => {
    ev(AgentRunEventType.SEGMENT_START, { id, turn_id: turnId, segment_type: type });
    ev(AgentRunEventType.SEGMENT_CONTENT, { id, turn_id: turnId, segment_type: type, delta: text });
    ev(AgentRunEventType.SEGMENT_END, { id, turn_id: turnId });
  };
  input('edge-1', 1, 'Check the logs.');
  segment('edge-1', 'edge-1-r', 'reasoning', 'The logs are under /var/log.');
  ev(AgentRunEventType.TOOL_EXECUTION_STARTED, { turnId: 'edge-1', turn_id: 'edge-1', invocation_id: 'edge-1-a', tool_name: 'run_bash', arguments: { command: 'cat /var/log/app.log' } });
  ev(AgentRunEventType.TOOL_LOG, { turnId: 'edge-1', turn_id: 'edge-1', invocation_id: 'edge-1-a', tool_name: 'run_bash', log_entry: 'reading' });
  ev(AgentRunEventType.TOOL_EXECUTION_FAILED, { turnId: 'edge-1', turn_id: 'edge-1', invocation_id: 'edge-1-a', tool_name: 'run_bash', error: 'permission denied' });
  ev(AgentRunEventType.TOOL_APPROVAL_REQUESTED, { turnId: 'edge-1', turn_id: 'edge-1', invocation_id: 'edge-1-b', tool_name: 'run_bash', arguments: { command: 'sudo cat /var/log/app.log' } });
  ev(AgentRunEventType.TOOL_DENIED, { turnId: 'edge-1', turn_id: 'edge-1', invocation_id: 'edge-1-b', tool_name: 'run_bash', reason: 'not allowed' });
  segment('edge-1', 'edge-1-t', 'text', 'I could not read them.');
  ev(AgentRunEventType.TURN_COMPLETED, { turnId: 'edge-1', turn_id: 'edge-1' });
  input('edge-2', 2, 'Try again.');
  ev(AgentRunEventType.TOOL_EXECUTION_STARTED, { turnId: 'edge-2', turn_id: 'edge-2', invocation_id: 'edge-2-a', tool_name: 'run_bash', arguments: { command: 'tail -f /var/log/app.log' } });
  ev(AgentRunEventType.TOOL_EXECUTION_INTERRUPTED, { turnId: 'edge-2', turn_id: 'edge-2', invocation_id: 'edge-2-a', tool_name: 'run_bash' });
  ev(AgentRunEventType.TURN_INTERRUPTED, { turnId: 'edge-2', turn_id: 'edge-2' });
  input('edge-3', 3, 'Summarize.');
  segment('edge-3', 'edge-3-t', 'text', 'Done.');
  ev(AgentRunEventType.TURN_COMPLETED, { turnId: 'edge-3', turn_id: 'edge-3' });
  input('edge-4', 4, 'Clean the cache.');
  ev(AgentRunEventType.TOOL_APPROVAL_REQUESTED, { turnId: 'edge-4', turn_id: 'edge-4', invocation_id: 'edge-4-a', tool_name: 'run_bash', arguments: { command: 'rm -rf /tmp/cache' } });
  // The run stops here: the call is never decided (no result, no turn end).
  const mid = steps.findIndex((step) => step.kind === 'event' && step.event.eventType === AgentRunEventType.TOOL_LOG);
  return { name: 'H-edge', runId, steps, cuts: { boundary: steps.findIndex((s) => s.kind === 'input' && s.turnId === 'edge-3'), midTurn: mid + 1 } };
};
const ALL_HISTORIES = { ...HISTORIES, hEdge } as const;

const show = (rows: readonly Row[]) => rows.map((row) => row.filter((part) => part !== null).join(' | '));
const results: string[] = [];

describe('B contract prototype: history frames fold to the live rows', () => {
  for (const [name, make] of Object.entries(ALL_HISTORIES)) {
    const history = make();

    it(`${history.name}: UC-1/UC-2 history frames, folded, equal today's live view (E1)`, async () => {
      const replay = await recordAndReplay(history);
      const fromHistory = fold(history.runId, historyFrames(history.runId, replay));
      const live = (await followAgentStream(history, 0, setClock)).rows;
      const equal = JSON.stringify(show(fromHistory)) === JSON.stringify(show(live));
      results.push(`${history.name} UC-2 history=live: ${equal ? 'EQUAL' : 'DIFFERENT'} (${fromHistory.length} vs ${live.length} rows)`);
      if (!equal) {
        const a = show(fromHistory); const b = show(live);
        const first = a.findIndex((row, i) => row !== b[i]);
        results.push(`  first difference at ${first}: history=${JSON.stringify(a.slice(first, first + 3))} live=${JSON.stringify(b.slice(first, first + 3))}`);
      }
    });

    it(`${history.name}: UC-2 under B: history frames, folded, equal B's live frames folded`, async () => {
      const fromHistory = fold(history.runId, historyFrames(history.runId, await recordAndReplay(history)));
      const live = fold(history.runId, liveFrames(history, history.steps));
      const equal = JSON.stringify(show(fromHistory)) === JSON.stringify(show(live));
      results.push(`${history.name} UC-2 history=B live: ${equal ? 'EQUAL' : 'DIFFERENT'} (${fromHistory.length} vs ${live.length})`);
      if (history.name === 'H-edge') results.push(`  H-edge last rows: history=${JSON.stringify(show(fromHistory).slice(-3))} live=${JSON.stringify(show(live).slice(-3))}`);
      if (!equal) {
        const a = show(fromHistory); const b = show(live);
        const first = a.findIndex((row, i) => row !== b[i]);
        results.push(`  first difference at ${first}: history=${JSON.stringify(a.slice(first, first + 3))} live=${JSON.stringify(b.slice(first, first + 3))}`);
      }
    });

    it(`${history.name}: UC-5 whole turns folded in two parts equal one fold`, async () => {
      if (name === 'hLong' || name === 'hHandover' || name === 'hToolHeavy') { results.push(`${history.name} UC-5: skipped (window cap applies to long histories)`); return; }
      const frames = historyFrames(history.runId, await recordAndReplay(history));
      const starts = frames.flatMap((frame, i) => frame.type === 'TURN_STARTED' ? [i] : []);
      for (const cut of starts.slice(1)) {
        const split = [...fold(history.runId, frames.slice(0, cut)), ...fold(history.runId, frames.slice(cut))];
        const whole = fold(history.runId, frames);
        const equal = JSON.stringify(show(split)) === JSON.stringify(show(whole));
        results.push(`${history.name} UC-5 split at frame ${cut}: ${equal ? 'EQUAL' : 'DIFFERENT'}`);
        if (!equal) results.push(`  split=${JSON.stringify(show(split))}\n  whole=${JSON.stringify(show(whole))}`);
      }
    });

    it(`${history.name}: UC-4 confirmed turns from history + the open turn's live frames equal live`, async () => {
      const cut = history.cuts.midTurn;
      const before = history.steps.slice(0, cut);
      const completed = new Set(before.flatMap((step) => step.kind === 'event' && step.event.eventType === AgentRunEventType.TURN_COMPLETED
        ? [String(step.event.payload.turn_id)] : []));
      const openStart = [...before.keys()].reverse().find((i) => {
        const step = before[i]!;
        return step.kind === 'input' && !completed.has(step.turnId);
      }) ?? cut;
      const replay = await recordAndReplay(history, cut);
      const snapshotFrames = [...historyFrames(history.runId, replay, (turn) => turn !== null && completed.has(turn)),
        ...liveFrames(history, history.steps.slice(openStart))];
      const midTurn = fold(history.runId, snapshotFrames);
      const live = fold(history.runId, liveFrames(history, history.steps));
      const equal = JSON.stringify(show(midTurn)) === JSON.stringify(show(live));
      results.push(`${history.name} UC-4 mid-turn snapshot=B live: ${equal ? 'EQUAL' : 'DIFFERENT'} (${midTurn.length} vs ${live.length})`);
      if (!equal) {
        const a = show(midTurn); const b = show(live);
        const first = a.findIndex((row, i) => row !== b[i]);
        results.push(`  first difference at ${first}: snapshot=${JSON.stringify(a.slice(first, first + 3))} live=${JSON.stringify(b.slice(first, first + 3))}`);
      }
    });
  }

  for (const [name, make] of Object.entries(HISTORIES)) {
    if (name === 'hMixed') continue;
    const history = make();
    it(`${history.name}: C-5 the newest whole turns folded alone equal the same rows of the whole history`, async () => {
      const frames = historyFrames(history.runId, await recordAndReplay(history));
      const whole = show(fold(history.runId, frames));
      const starts = frames.flatMap((frame, i) => frame.type === 'TURN_STARTED' ? [i] : []);
      // The window: the newest whole turns holding at least 30 rows (kept under the web's own 100-row trim on both sides).
      let cut = starts.at(-1)!;
      for (const start of [...starts].reverse()) { cut = start; if (fold(history.runId, frames.slice(start)).length >= 30) break; }
      const window = show(fold(history.runId, frames.slice(cut)));
      const equal = window.length <= 100 && JSON.stringify(window) === JSON.stringify(whole.slice(whole.length - window.length));
      results.push(`${history.name} C-5 window of ${window.length} rows from frame ${cut} = tail of whole: ${equal ? 'EQUAL' : 'DIFFERENT'}`);
    });
  }

  it('native writer (autobyteus-ts MemoryManager, in its loop order): history frames fold to the canonical live rows', async () => {
    const { MemoryManager } = await import('../../autobyteus-ts/dist/memory/memory-manager.js');
    const { FileMemoryStore } = await import('../../autobyteus-ts/dist/memory/store/file-store.js');
    const { ToolInvocation } = await import('../../autobyteus-ts/dist/agent/tool-invocation.js');
    const { ToolResultEvent } = await import('../../autobyteus-ts/dist/agent/events/agent-events.js');
    const { LLMUserMessage } = await import('../../autobyteus-ts/dist/llm/user-message.js');
    const { CompleteResponse } = await import('../../autobyteus-ts/dist/llm/utils/response-types.js');
    const os = await import('node:os'); const fs = await import('node:fs');
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'native-688-'));
    const runId = 'run-native';
    try {
      let clock = Date.UTC(2026, 10, 30, 21, 0, 0);
      const tick = () => { clock += 40; setClock(clock); return clock; };
      const memory = new MemoryManager({ store: new FileMemoryStore(path.join(base, runId), runId, { agentRootSubdir: '' }) });
      const live: Frame[] = [];
      const ev = (eventType: AgentRunEventType, payload: Record<string, unknown>) => {
        const frame = frameOf(event(runId, eventType, payload, tick()), `native-live:${eventType}`); if (frame) live.push(frame);
      };
      const user = (turnId: string, n: number, text: string) => {
        tick();
        memory.ingestUserMessage(new LLMUserMessage({ content: text }), turnId, 'LLMUserMessageReadyEvent', [], null,
          { messageId: `native-message-${n}`, dedupeKey: `native:${n}` });
        ev(AgentRunEventType.TURN_STARTED, { turnId, turn_id: turnId });
        const message = new AgentInputUserMessage(text, SenderType.USER, null, { message_id: `native-message-${n}`, dedupe_key: `native:${n}` });
        for (const row of inputRowEvents(runId, { message, turnId, preface: null })) ev(row.eventType, row.payload);
      };
      const text = (turnId: string, id: string, type: string, content: string) => {
        ev(AgentRunEventType.SEGMENT_START, { id, turn_id: turnId, segment_type: type });
        ev(AgentRunEventType.SEGMENT_CONTENT, { id, turn_id: turnId, segment_type: type, delta: content });
        ev(AgentRunEventType.SEGMENT_END, { id, turn_id: turnId });
      };
      // Turn 1: the model answers text with two tool calls in one response, the tools run, the model closes with reasoning + text.
      user('nat-1', 1, 'Check the build.');
      tick(); memory.ingestAssistantToolResponse(new CompleteResponse({ content: 'Let me look.' }), [
        new ToolInvocation('run_bash', { command: 'make build' }, 'nat-1-a', 'nat-1'),
        new ToolInvocation('run_bash', { command: 'make test' }, 'nat-1-b', 'nat-1'),
      ], 'nat-1', 'LlmPhase');
      text('nat-1', 'nat-1-s1', 'text', 'Let me look.');
      for (const id of ['nat-1-a', 'nat-1-b']) ev(AgentRunEventType.TOOL_EXECUTION_STARTED, { turnId: 'nat-1', turn_id: 'nat-1', invocation_id: id,
        tool_name: 'run_bash', arguments: { command: id === 'nat-1-a' ? 'make build' : 'make test' } });
      tick(); memory.ingestToolResults([
        new ToolResultEvent('run_bash', 'build ok', 'nat-1-a', undefined, { command: 'make build' }, 'nat-1'),
        new ToolResultEvent('run_bash', 'tests ok', 'nat-1-b', undefined, { command: 'make test' }, 'nat-1'),
      ], 'nat-1');
      for (const [id, result] of [['nat-1-a', 'build ok'], ['nat-1-b', 'tests ok']]) ev(AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
        { turnId: 'nat-1', turn_id: 'nat-1', invocation_id: id, tool_name: 'run_bash', result });
      tick(); memory.ingestAssistantResponse(new CompleteResponse({ content: 'The build is green.', reasoning: 'Both commands passed.' }), 'nat-1', 'LlmPhase');
      text('nat-1', 'nat-1-r', 'reasoning', 'Both commands passed.');
      text('nat-1', 'nat-1-s2', 'text', 'The build is green.');
      ev(AgentRunEventType.TURN_COMPLETED, { turnId: 'nat-1', turn_id: 'nat-1' });
      // Turn 2: plain text.
      user('nat-2', 2, 'Thanks.');
      tick(); memory.ingestAssistantResponse(new CompleteResponse({ content: "You're welcome." }), 'nat-2', 'LlmPhase');
      text('nat-2', 'nat-2-s', 'text', "You're welcome.");
      ev(AgentRunEventType.TURN_COMPLETED, { turnId: 'nat-2', turn_id: 'nat-2' });

      const service = new AgentMemoryService(new MemoryFileStore(base, { runRootSubdir: '' }));
      const replay = buildHistoricalReplayEvents(service.getChatRawTraceSnapshot(runId).rawTraces);
      const fromHistory = show(fold(runId, historyFrames(runId, replay)));
      const fromLive = show(fold(runId, live));
      const equal = JSON.stringify(fromHistory) === JSON.stringify(fromLive);
      results.push(`native writer history=B live: ${equal ? 'EQUAL' : 'DIFFERENT'} (${fromHistory.length} vs ${fromLive.length})`);
      if (!equal) results.push(`  history=${JSON.stringify(fromHistory)}\n  live=${JSON.stringify(fromLive)}`);
    } finally {
      fs.rmSync(base, { recursive: true, force: true });
    }
  });

  it('report', () => {
    console.log(['', '=== B contract prototype results ===', ...results, '', '=== contract gaps ===',
      ...[...gaps].map(([key, detail]) => `${key}: ${detail}`)].join('\n'));
    expect(true).toBe(true);
  });
});
