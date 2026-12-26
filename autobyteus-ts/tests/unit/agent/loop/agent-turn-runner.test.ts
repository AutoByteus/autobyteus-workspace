import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  applyEventAndDeriveStatus: vi.fn(async () => undefined),
  inputProcessExternal: vi.fn(),
  inputProcessToolContinuation: vi.fn(),
  llmRun: vi.fn(),
  toolRun: vi.fn(),
  toolResultProcess: vi.fn(),
  llmResponseProcess: vi.fn(async () => undefined),
  continuationBuild: vi.fn(),
  notifyTurnStarted: vi.fn(),
  notifyTurnCompleted: vi.fn(),
  notifyTurnInterrupted: vi.fn(),
  notifyError: vi.fn(),
  notifyToolExecutionSucceeded: vi.fn(),
  notifyToolExecutionFailed: vi.fn(),
  notifyToolLog: vi.fn()
}));

vi.mock('../../../../src/agent/status/status-update-utils.js', () => ({
  applyEventAndDeriveStatus: mocks.applyEventAndDeriveStatus
}));

vi.mock('../../../../src/agent/pipelines/agent-input-pipeline.js', () => ({
  AgentInputPipeline: class MockAgentInputPipeline {
    processExternalTrigger = mocks.inputProcessExternal;
    processToolContinuation = mocks.inputProcessToolContinuation;
  }
}));

vi.mock('../../../../src/agent/loop/llm-phase.js', () => ({
  LlmPhase: class MockLlmPhase {
    run = mocks.llmRun;
  }
}));

vi.mock('../../../../src/agent/loop/tool-phase.js', () => ({
  ToolPhase: class MockToolPhase {
    run = mocks.toolRun;
  }
}));

vi.mock('../../../../src/agent/pipelines/tool-result-pipeline.js', () => ({
  ToolResultPipeline: class MockToolResultPipeline {
    process = mocks.toolResultProcess;
  }
}));

vi.mock('../../../../src/agent/pipelines/llm-response-pipeline.js', () => ({
  LLMResponsePipeline: class MockLLMResponsePipeline {
    processFinalResponse = mocks.llmResponseProcess;
  }
}));

vi.mock('../../../../src/agent/loop/tool-continuation-input-builder.js', () => ({
  ToolContinuationInputBuilder: class MockToolContinuationInputBuilder {
    build = mocks.continuationBuild;
  }
}));

import { AgentTurnRunner } from '../../../../src/agent/loop/agent-turn-runner.js';
import { AgentRuntimeState } from '../../../../src/agent/context/agent-runtime-state.js';
import {
  LLMUserMessageReadyEvent,
  TurnContinuationReadyEvent,
  UserMessageReceivedEvent
} from '../../../../src/agent/events/agent-events.js';
import { AgentInputUserMessage } from '../../../../src/agent/message/agent-input-user-message.js';
import { ToolInvocation } from '../../../../src/agent/tool-invocation.js';
import { ToolResultEvent } from '../../../../src/agent/events/agent-events.js';
import { CompleteResponse } from '../../../../src/llm/utils/response-types.js';

const makeContextAndTurn = () => {
  const state = new AgentRuntimeState('agent-1');
  const ingestToolResults = vi.fn();
  const finalizePendingToolCallsForTurn = vi.fn();
  const appendRawTrace = vi.fn();
  const buildOperationBoundaryNote = vi.fn(() => 'operation boundary note');
  const projectWorkingContextForNextLlm = vi.fn(async () => undefined);
  state.memoryManager = {
    startTurn: () => 'turn-1',
    ingestToolResults,
    finalizePendingToolCallsForTurn,
    appendRawTrace,
    buildOperationBoundaryNote,
    projectWorkingContextForNextLlm
  } as any;
  const turn = state.startActiveTurn('turn-1');
  const context = {
    agentId: 'agent-1',
    state,
    statusManager: {
      notifier: {
        notifyAgentTurnStarted: mocks.notifyTurnStarted,
        notifyAgentTurnCompleted: mocks.notifyTurnCompleted,
        notifyAgentTurnInterrupted: mocks.notifyTurnInterrupted,
        notifyAgentErrorOutputGeneration: mocks.notifyError,
        notifyAgentToolExecutionSucceeded: mocks.notifyToolExecutionSucceeded,
        notifyAgentToolExecutionFailed: mocks.notifyToolExecutionFailed,
        notifyAgentDataToolLog: mocks.notifyToolLog
      }
    }
  } as any;
  return { context, turn, ingestToolResults, finalizePendingToolCallsForTurn, appendRawTrace, buildOperationBoundaryNote, projectWorkingContextForNextLlm };
};

const makeTrigger = () => new UserMessageReceivedEvent(new AgentInputUserMessage('hello'));

describe('AgentTurnRunner interruption fences', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.inputProcessExternal.mockResolvedValue({ llmUserMessage: { role: 'user', content: 'hello' } });
    mocks.inputProcessToolContinuation.mockResolvedValue({
      llmUserMessage: { role: 'tool', content: 'tool result' },
      sourceEvent: {} as any
    });
    mocks.toolResultProcess.mockImplementation(async (event) => event);
    mocks.continuationBuild.mockReturnValue({ content: 'tool result continuation' });
  });

  it('does not publish final LLM completion after an interrupt accepted at the post-LLM seam', async () => {
    const { context, turn, ingestToolResults, finalizePendingToolCallsForTurn, appendRawTrace, buildOperationBoundaryNote, projectWorkingContextForNextLlm } = makeContextAndTurn();
    mocks.llmRun.mockImplementation(async (_nextInput, _context, activeTurn) => {
      activeTurn.interrupt('post_llm_interrupt');
      return {
        kind: 'final',
        response: new CompleteResponse({ content: 'normal completion that must be fenced' })
      };
    });

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'interrupted', turnId: 'turn-1', reason: 'post_llm_interrupt' });
    expect(mocks.llmResponseProcess).not.toHaveBeenCalled();
    expect(ingestToolResults).toHaveBeenCalledWith([], 'turn-1', {
      source: 'ToolResultEvent',
      appendToWorkingContext: false
    });
    expect(finalizePendingToolCallsForTurn).toHaveBeenCalledWith('turn-1', 'post_llm_interrupt', {
      source: 'AgentTurnInterruptedEvent', appendToWorkingContext: false,
    });
    expect(buildOperationBoundaryNote).toHaveBeenCalledWith({
      scope: { kind: 'agent_turn', id: 'turn-1' },
      reason: 'post_llm_interrupt'
    });
    expect(appendRawTrace).toHaveBeenCalledWith({
      turnId: 'turn-1',
      traceType: 'operation_boundary',
      content: 'operation boundary note',
      sourceEvent: 'AgentTurnInterruptedEvent'
    });
    expect(projectWorkingContextForNextLlm).toHaveBeenCalledWith({
      mode: 'llm_safe',
      fenceIncompleteToolProtocolScope: { kind: 'agent_turn', id: 'turn-1' },
      includeCommittedFacts: true
    });
    expect(appendRawTrace.mock.invocationCallOrder[0]).toBeLessThan(
      projectWorkingContextForNextLlm.mock.invocationCallOrder[0]
    );
    expect(mocks.notifyTurnCompleted).not.toHaveBeenCalled();
    expect(mocks.notifyTurnInterrupted).toHaveBeenCalledWith('turn-1', 'post_llm_interrupt');
  });

  it('commits the final ordered processed batch once before pure continuation construction and emits the ephemeral continuation event', async () => {
    const { context, turn, ingestToolResults } = makeContextAndTurn();
    const invocations = [
      new ToolInvocation('tool_a', {}, 'inv-1', 'turn-1'),
      new ToolInvocation('tool_b', {}, 'inv-2', 'turn-1'),
    ];
    mocks.llmRun
      .mockResolvedValueOnce({
        kind: 'tool_invocations',
        response: new CompleteResponse({ content: '' }),
        toolInvocations: invocations,
      })
      .mockResolvedValueOnce({
        kind: 'final',
        response: new CompleteResponse({ content: 'done' })
      });
    const rawResults = [
      new ToolResultEvent('tool_a', { raw: 1 }, 'inv-1', undefined, {}, 'turn-1', false),
      new ToolResultEvent('tool_b', { raw: 2 }, 'inv-2', undefined, {}, 'turn-1', false),
    ];
    mocks.toolRun.mockResolvedValue(rawResults);
    mocks.toolResultProcess.mockImplementation(async (event: ToolResultEvent) =>
      new ToolResultEvent(
        event.toolName,
        { processed: (event.result as { raw: number }).raw },
        event.toolInvocationId,
        event.error,
        event.toolArgs,
        event.turnId,
        event.isDenied,
      ));
    const continuationInput = { content: 'tool result continuation' };
    mocks.continuationBuild.mockReturnValue(continuationInput);
    mocks.inputProcessToolContinuation.mockResolvedValue({
      llmUserMessage: null,
      sourceEvent: {} as any,
    });

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'completed', turnId: 'turn-1' });
    const appliedEvents = mocks.applyEventAndDeriveStatus.mock.calls.map(([event]) => event);
    expect(
      appliedEvents.some(
        (event) => event instanceof TurnContinuationReadyEvent && event.turnId === 'turn-1'
      )
    ).toBe(true);
    expect(
      appliedEvents.filter(
        (event) =>
          event instanceof LLMUserMessageReadyEvent &&
          String((event as LLMUserMessageReadyEvent).llmUserMessage?.content ?? '').includes(
            'The tool tool call completed successfully.'
          )
      )
    ).toHaveLength(0);
    expect(mocks.toolResultProcess.mock.calls.map(([event]) => event.toolInvocationId)).toEqual([
      'inv-1',
      'inv-2',
    ]);
    expect(ingestToolResults).toHaveBeenCalledOnce();
    expect(ingestToolResults).toHaveBeenCalledWith([
      expect.objectContaining({ toolInvocationId: 'inv-1', result: { processed: 1 } }),
      expect.objectContaining({ toolInvocationId: 'inv-2', result: { processed: 2 } }),
    ], 'turn-1', {
      source: 'native_api_ordered_batch',
    });
    expect(turn.activeToolInvocationBatch).toBeNull();
    expect(mocks.continuationBuild).toHaveBeenCalledOnce();
    const [continuationResults, continuationTurnId] = mocks.continuationBuild.mock.calls[0];
    expect(continuationTurnId).toBe('turn-1');
    expect(continuationResults.map((event: ToolResultEvent) => event.toolInvocationId)).toEqual([
      'inv-1',
      'inv-2',
    ]);
    expect(ingestToolResults.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.continuationBuild.mock.invocationCallOrder[0],
    );
    expect(mocks.continuationBuild.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.inputProcessToolContinuation.mock.invocationCallOrder[0],
    );
    expect(mocks.llmRun.mock.calls[1][0]).toEqual(expect.objectContaining({
      llmUserMessage: null,
    }));
  });

  it('does not process tool results or publish terminal tool success after an interrupt accepted at the post-tool seam', async () => {
    const { context, turn, ingestToolResults, finalizePendingToolCallsForTurn, appendRawTrace, projectWorkingContextForNextLlm } = makeContextAndTurn();
    const invocation = new ToolInvocation('tool', {}, 'inv-1', 'turn-1');
    mocks.llmRun.mockResolvedValue({
      kind: 'tool_invocations',
      response: new CompleteResponse({ content: '' }),
      toolInvocations: [invocation]
    });
    const completedResult = new ToolResultEvent('tool', { ok: true }, 'inv-1', undefined, {}, 'turn-1', false);
    mocks.toolRun.mockImplementation(async (_invocations, _context, activeTurn, _notifier, options) => {
      await options.onToolResult(completedResult);
      activeTurn.interrupt('post_tool_interrupt');
      return [completedResult];
    });

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'interrupted', turnId: 'turn-1', reason: 'post_tool_interrupt' });
    expect(mocks.toolResultProcess).not.toHaveBeenCalled();
    expect(ingestToolResults).toHaveBeenCalledWith([
      expect.objectContaining({
        toolName: 'tool',
        result: { ok: true },
        toolInvocationId: 'inv-1',
        turnId: 'turn-1'
      })
    ], 'turn-1', {
      source: 'ToolResultEvent',
      appendToWorkingContext: false
    });
    expect(finalizePendingToolCallsForTurn).toHaveBeenCalledWith('turn-1', 'post_tool_interrupt', {
      source: 'AgentTurnInterruptedEvent', appendToWorkingContext: false,
    });
    expect(ingestToolResults.mock.invocationCallOrder[0]).toBeLessThan(
      finalizePendingToolCallsForTurn.mock.invocationCallOrder[0]
    );
    expect(finalizePendingToolCallsForTurn.mock.invocationCallOrder[0]).toBeLessThan(
      appendRawTrace.mock.invocationCallOrder[0]
    );
    expect(appendRawTrace).toHaveBeenCalledWith({
      turnId: 'turn-1',
      traceType: 'operation_boundary',
      content: 'operation boundary note',
      sourceEvent: 'AgentTurnInterruptedEvent'
    });
    expect(projectWorkingContextForNextLlm).toHaveBeenCalledWith({
      mode: 'llm_safe',
      fenceIncompleteToolProtocolScope: { kind: 'agent_turn', id: 'turn-1' },
      includeCommittedFacts: true
    });
    expect(appendRawTrace.mock.invocationCallOrder[0]).toBeLessThan(
      projectWorkingContextForNextLlm.mock.invocationCallOrder[0]
    );
    expect(mocks.notifyToolExecutionSucceeded).not.toHaveBeenCalled();
    expect(mocks.notifyToolExecutionFailed).not.toHaveBeenCalled();
    expect(mocks.notifyTurnCompleted).not.toHaveBeenCalled();
    expect(mocks.notifyTurnInterrupted).toHaveBeenCalledWith('turn-1', 'post_tool_interrupt');
  });
});

describe('AgentTurnRunner size refusals (DS-005)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.inputProcessExternal.mockResolvedValue({ llmUserMessage: { role: 'user', content: 'hello' } });
    mocks.inputProcessToolContinuation.mockResolvedValue({ llmUserMessage: null, sourceEvent: {} as any });
    mocks.toolResultProcess.mockImplementation(async (event) => event);
    mocks.continuationBuild.mockReturnValue({ content: 'tool result continuation' });
    mocks.toolRun.mockResolvedValue([new ToolResultEvent('tool_a', 'ok', 'inv-1', undefined, {}, 'turn-1', false)]);
  });
  const refused = { kind: 'size_refused', promptTokens: 1_002_286, limitTokens: 1_000_000, compactionRequested: true } as const;
  const toolStep = () => ({
    kind: 'tool_invocations', response: new CompleteResponse({ content: '' }),
    toolInvocations: [new ToolInvocation('tool_a', {}, 'inv-1', 'turn-1')],
  });

  it('sends again once after a refusal, without the input again; a second refusal ends the turn with the size message', async () => {
    const { context, turn } = makeContextAndTurn();
    mocks.llmRun.mockResolvedValueOnce(refused).mockResolvedValueOnce({ ...refused, promptTokens: 1_000_400 });

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'completed', turnId: 'turn-1' });
    expect(mocks.llmRun).toHaveBeenCalledTimes(2);
    expect(mocks.llmRun.mock.calls[1][0]).toEqual(expect.objectContaining({ llmUserMessage: null }));
    expect(mocks.notifyError).toHaveBeenCalledOnce();
    expect(mocks.notifyError).toHaveBeenCalledWith(expect.objectContaining({
      code: 'LLM_CONTEXT_WINDOW_EXCEEDED',
      message: 'The conversation is too long for this model (1,000,400 tokens > 1,000,000). Compacting it did not free enough '
        + 'room. Send a message to try again, or start a new run with a model that has a larger context window.',
    }));
    expect(mocks.llmResponseProcess).toHaveBeenCalledWith(expect.anything(), context, expect.anything(), { isError: true, turnId: 'turn-1' });
  });

  it('a refusal with no compaction requested ends the turn at once: the same request is not sent again (REQ-003)', async () => {
    const { context, turn } = makeContextAndTurn();
    mocks.llmRun.mockResolvedValueOnce({ ...refused, compactionRequested: false });

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'completed', turnId: 'turn-1' });
    expect(mocks.llmRun).toHaveBeenCalledOnce();
    expect(mocks.notifyError).toHaveBeenCalledOnce();
    expect(mocks.notifyError).toHaveBeenCalledWith(expect.objectContaining({ code: 'LLM_CONTEXT_WINDOW_EXCEEDED' }));
    expect(mocks.llmResponseProcess).toHaveBeenCalledWith(expect.anything(), context, expect.anything(), { isError: true, turnId: 'turn-1' });
  });

  it('a tool step between two refusals resets the count: each refusal gets its one resend', async () => {
    const { context, turn } = makeContextAndTurn();
    mocks.llmRun
      .mockResolvedValueOnce(refused)
      .mockResolvedValueOnce(toolStep())
      .mockResolvedValueOnce(refused)
      .mockResolvedValueOnce({ kind: 'final', response: new CompleteResponse({ content: 'done' }) });

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'completed', turnId: 'turn-1' });
    expect(mocks.llmRun).toHaveBeenCalledTimes(4);
    expect(mocks.notifyError).not.toHaveBeenCalled();
    expect(mocks.llmResponseProcess).toHaveBeenCalledWith(expect.anything(), context, expect.anything(), { isError: false, turnId: 'turn-1' });
  });
});

describe('AgentTurnRunner reasoning refusals (REQ-003)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.inputProcessExternal.mockResolvedValue({ llmUserMessage: { role: 'user', content: 'hello' } });
    mocks.inputProcessToolContinuation.mockResolvedValue({ llmUserMessage: null, sourceEvent: {} as any });
    mocks.toolResultProcess.mockImplementation(async (event) => event);
    mocks.continuationBuild.mockReturnValue({ content: 'tool result continuation' });
  });
  const refused = { kind: 'reasoning_refused' } as const;
  const final = () => ({ kind: 'final', response: new CompleteResponse({ content: 'done' }) });

  it('sends again in the same turn without the input again, and ends normally when the resend succeeds', async () => {
    const { context, turn } = makeContextAndTurn();
    mocks.llmRun.mockResolvedValueOnce(refused).mockResolvedValueOnce(final());

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'completed', turnId: 'turn-1' });
    expect(mocks.llmRun).toHaveBeenCalledTimes(2);
    expect(mocks.llmRun.mock.calls[0][0]).toEqual(expect.objectContaining({ llmUserMessage: { role: 'user', content: 'hello' } }));
    expect(mocks.llmRun.mock.calls[1][0]).toEqual(expect.objectContaining({ llmUserMessage: null, inputRawTraceIds: null }));
    expect(mocks.notifyError).not.toHaveBeenCalled();
    expect(mocks.llmResponseProcess).toHaveBeenCalledWith(expect.anything(), context, expect.anything(), { isError: false, turnId: 'turn-1' });
  });

  it('has no counter: each refusal the phase recovers is sent again (the phase bounds it by the reasoning it removes)', async () => {
    const { context, turn } = makeContextAndTurn();
    mocks.llmRun.mockResolvedValueOnce(refused).mockResolvedValueOnce(refused).mockResolvedValueOnce(refused).mockResolvedValueOnce(final());

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'completed', turnId: 'turn-1' });
    expect(mocks.llmRun).toHaveBeenCalledTimes(4);
    expect(mocks.notifyError).not.toHaveBeenCalled();
  });
});

describe('AgentTurnRunner internal errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.inputProcessExternal.mockResolvedValue({ llmUserMessage: { role: 'user', content: 'hello' } });
  });

  it('sends the error that ends a turn as terminal: the agent recovers, the turn does not', async () => {
    const { context, turn } = makeContextAndTurn();
    context.state.memoryManager.ensureWorkingContextToolProtocolSafeForNextLlm = vi.fn(() => ({ repairs: [] }));
    mocks.llmRun.mockRejectedValue(new Error('the memory file cannot be written'));

    const outcome = await new AgentTurnRunner(context, turn).run(makeTrigger());

    expect(outcome).toMatchObject({ kind: 'recovered', turnId: 'turn-1' });
    expect(mocks.notifyError).toHaveBeenCalledOnce();
    expect(mocks.notifyError).toHaveBeenCalledWith(expect.objectContaining({
      code: 'AgentTurnRunner.Recovered',
      message: "Agent turn 'turn-1' recovered after an execution failure: Error: the memory file cannot be written",
      classification: { scope: 'turn', effect: 'terminal', turnId: 'turn-1' },
    }));
    expect(mocks.notifyTurnCompleted).not.toHaveBeenCalled();
  });
});
