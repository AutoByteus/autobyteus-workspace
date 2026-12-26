import {
  AgentErrorEvent,
  AgentTurnInterruptedEvent,
  AgentTurnRecoveredEvent,
  InterAgentMessageReceivedEvent,
  LLMCompleteResponseReceivedEvent,
  LLMUserMessageReadyEvent,
  PendingToolInvocationEvent,
  ToolResultEvent,
  TurnContinuationReadyEvent,
  UserMessageReceivedEvent
} from '../events/agent-events.js';
import { applyEventAndDeriveStatus } from '../status/status-update-utils.js';
import { AgentInputPipeline } from '../pipelines/agent-input-pipeline.js';
import { LLMResponsePipeline } from '../pipelines/llm-response-pipeline.js';
import { ToolResultPipeline } from '../pipelines/tool-result-pipeline.js';
import { ToolContinuationInputBuilder } from './tool-continuation-input-builder.js';
import { LlmPhase } from './llm-phase.js';
import type { LlmPhaseOutcome } from './llm-phase-outcome.js';
import { CompleteResponse } from '../../llm/utils/response-types.js';
import { OPERATION_BOUNDARY_TRACE_TYPE } from '../../memory/operation-boundary-trace.js';
import { AGENT_TURN_INTERRUPTED_SOURCE_EVENT } from '../../memory/turn-interruption-trace.js';
import {
  MAX_OUTPUT_LIMIT_RECOVERIES,
  buildOutputLimitExhaustedMessage,
  buildOutputLimitRecoveryNote,
} from './output-limit-recovery.js';
import { ToolPhase } from './tool-phase.js';
import { contextTooLongMessage } from './turn-failure-messages.js';
import { buildToolLifecyclePayloadFromResult } from '../handlers/tool-lifecycle-payload.js';
import { formatToCleanString } from '../../utils/llm-output-formatter.js';
import { isAgentInterruptionError } from '../interruption/agent-interruption.js';
import type { AgentContext } from '../context/agent-context.js';
import type { AgentTurn, TurnOutcome } from '../agent-turn.js';
import type { AgentInputPipelineResult } from '../pipelines/agent-input-pipeline.js';
import type { AgentExternalEventNotifier } from '../events/notifiers.js';

export type AgentTurnTrigger = UserMessageReceivedEvent | InterAgentMessageReceivedEvent;

export class AgentTurnRunner {
  private readonly inputPipeline = new AgentInputPipeline();
  private readonly llmPhase = new LlmPhase();
  private readonly toolPhase = new ToolPhase();
  private readonly toolResultPipeline = new ToolResultPipeline();
  private readonly llmResponsePipeline = new LLMResponsePipeline();
  private readonly continuationInputBuilder = new ToolContinuationInputBuilder();
  private readonly notifier: AgentExternalEventNotifier | null;

  constructor(private readonly context: AgentContext, private readonly turn: AgentTurn) {
    this.notifier = context.statusManager?.notifier ?? null;
  }

  async run(trigger: AgentTurnTrigger): Promise<TurnOutcome> {
    const turnId = this.turn.turnId;
    const completedToolResultsForInterruptedProjection: ToolResultEvent[] = [];
    try {
      this.turn.executionScope.throwIfAborted({ kind: 'turn_start' });
      this.notifier?.notifyAgentTurnStarted(turnId);
      await this.applyStatusEvent(trigger);
      this.turn.executionScope.throwIfAborted({ kind: 'external_trigger_status' });
      let nextInput = await this.inputPipeline.processExternalTrigger(trigger, this.context, this.turn, this.notifier);
      this.turn.executionScope.throwIfAborted({ kind: 'input_pipeline' });
      let consecutiveOutputLimitStops = 0;
      // DS-005: one compaction and resend after a size refusal; a second refusal ends the turn.
      let consecutiveSizeRefusals = 0;

      while (true) {
        this.turn.executionScope.throwIfAborted({ kind: 'turn_loop' });
        await this.applyStatusEvent(this.buildLlmPhaseReadyEvent(nextInput, turnId));
        this.turn.executionScope.throwIfAborted({ kind: 'llm_phase_ready_status' });
        const llmOutcome = await this.llmPhase.run(nextInput, this.context, this.turn, this.notifier);
        this.turn.executionScope.throwIfAborted({ kind: 'post_llm_phase' });

        switch (llmOutcome.kind) {
          case 'output_limited': {
            consecutiveOutputLimitStops += 1;
            const step = await this.handleOutputLimited(llmOutcome, consecutiveOutputLimitStops, nextInput);
            if (step.kind === 'completed') return step.outcome;
            nextInput = step.nextInput;
            continue;
          }
          case 'size_refused':
            consecutiveSizeRefusals += 1;
            // No compaction requested (none configured, no token budget): the same request would be refused again.
            if (!llmOutcome.compactionRequested || consecutiveSizeRefusals > 1) return await this.completeWithSizeRefused(llmOutcome);
            // The inputs are in the context; the next call's boundary compacts, then sends again.
            nextInput = { llmUserMessage: null, turnId, sourceEvent: nextInput.sourceEvent, inputRawTraceIds: null };
            continue;
          case 'reasoning_refused':
            // The phase removed all kept reasoning and kept the inputs: send again with the context as it is.
            // No counter: the phase returns this only after removing some, and only a successful call adds more.
            nextInput = { llmUserMessage: null, turnId, sourceEvent: nextInput.sourceEvent, inputRawTraceIds: null };
            continue;
          case 'compaction_blocked':
            consecutiveOutputLimitStops = 0;
            consecutiveSizeRefusals = 0;
            await this.waitForCompactionRetry();
            continue; // Same prepared input and turn; never rerun the external input pipeline.
          case 'final':
            return await this.completeWithFinalResponse(llmOutcome.response, llmOutcome.isError ?? false);
          case 'tool_invocations':
            consecutiveOutputLimitStops = 0;
            consecutiveSizeRefusals = 0;
            nextInput = await this.runToolStep(llmOutcome, completedToolResultsForInterruptedProjection);
            continue;
          default: {
            // A new LlmPhaseOutcome without a handler is a compile error here, never a silent re-run.
            const unhandled: never = llmOutcome;
            throw new Error(`Unhandled LLM outcome: ${JSON.stringify(unhandled)}`);
          }
        }
      }
    } catch (error) {
      if (isAgentInterruptionError(error)) {
        const reason = error.reason;
        const interruptionScope = { kind: 'agent_turn' as const, id: turnId };
        const memoryManager = this.context.state.memoryManager;
        if (memoryManager) {
          const completedToolFacts = this.buildCompletedToolFactsForMemory(
            completedToolResultsForInterruptedProjection,
            turnId
          );
          memoryManager.ingestToolResults(completedToolFacts, turnId, {
            source: 'ToolResultEvent',
            appendToWorkingContext: false
          });
          memoryManager.finalizePendingToolCallsForTurn(turnId, reason, {
            source: AGENT_TURN_INTERRUPTED_SOURCE_EVENT,
            appendToWorkingContext: false,
          });
          memoryManager.appendRawTrace({
            turnId,
            traceType: OPERATION_BOUNDARY_TRACE_TYPE,
            content: memoryManager.buildOperationBoundaryNote({ scope: interruptionScope, reason }),
            sourceEvent: AGENT_TURN_INTERRUPTED_SOURCE_EVENT
          });
          await memoryManager.projectWorkingContextForNextLlm({
            mode: 'llm_safe',
            fenceIncompleteToolProtocolScope: interruptionScope,
            includeCommittedFacts: true
          });
        }
        this.notifier?.notifyAgentTurnInterrupted(turnId, reason);
        await this.applyStatusEvent(new AgentTurnInterruptedEvent(turnId, reason));
        return { kind: 'interrupted', turnId, reason };
      }

      const errorMessage = `Agent turn '${turnId}' recovered after an execution failure: ${String(error)}`;
      const memoryManager = this.context.state.memoryManager;
      try {
        const repair = memoryManager?.ensureWorkingContextToolProtocolSafeForNextLlm({
          scope: { kind: 'agent_turn', id: turnId },
          includeCommittedFacts: true,
          recoverySourceEvent: 'AgentTurnRecoveredEvent',
          rawTraceScope: 'active',
        });
        const recoveredToolInvocationIds = repair?.repairs.map(({ toolCallId }) => toolCallId) ?? [];
        this.notifier?.notifyAgentErrorOutputGeneration({
          code: 'AgentTurnRunner.Recovered',
          message: errorMessage,
          details: error instanceof Error ? error.stack : String(error),
          // The agent recovered and takes its next input; this turn is over, so the error ends it.
          classification: { scope: 'turn', effect: 'terminal', turnId }
        });
        await this.applyStatusEvent(new AgentTurnRecoveredEvent(turnId, errorMessage, recoveredToolInvocationIds));
        return { kind: 'recovered', turnId, reason: errorMessage, recoveredToolInvocationIds };
      } catch (recoveryError) {
        const terminalMessage = `Agent turn '${turnId}' recovery failed: ${String(recoveryError)}`;
        this.notifier?.notifyAgentErrorOutputGeneration({
          code: 'AgentTurnRunner.RecoveryFailed',
          message: terminalMessage,
          details: recoveryError instanceof Error ? recoveryError.stack : String(recoveryError),
          classification: { scope: 'turn', effect: 'terminal', turnId }
        });
        await this.applyStatusEvent(new AgentErrorEvent(terminalMessage, String(recoveryError)));
        return { kind: 'failed', turnId, error: recoveryError };
      }
    }
  }

  /**
   * Output-limit recovery: below the limit, record the hidden note and continue the turn with
   * a runner-built input; on the stop after the last recovery, end the turn with a clear error.
   */
  private async handleOutputLimited(
    outcome: Extract<LlmPhaseOutcome, { kind: 'output_limited' }>,
    consecutiveStops: number,
    previousInput: AgentInputPipelineResult,
  ): Promise<{ kind: 'continue'; nextInput: AgentInputPipelineResult } | { kind: 'completed'; outcome: TurnOutcome }> {
    if (consecutiveStops > MAX_OUTPUT_LIMIT_RECOVERIES) {
      return { kind: 'completed', outcome: await this.completeWithOutputLimitExhausted(outcome.outputTokenLimit) };
    }
    this.recordOutputLimitRecoveryNote(outcome);
    // Built here, not by the input pipeline: no processors and no user-message notification.
    // The source event is carried only for the type and is not re-applied as a status event.
    return { kind: 'continue', nextInput: { llmUserMessage: null, turnId: this.turn.turnId, sourceEvent: previousInput.sourceEvent, inputRawTraceIds: null } };
  }

  private async waitForCompactionRetry(): Promise<void> {
    const recovery = this.context.state.compactionRecovery;
    if (!recovery) throw new Error('Compaction recovery controller is unavailable.');
    await this.turn.executionScope.runAbortable({ kind: 'compaction_recovery_wait' },
      () => recovery.waitForRetry(this.turn.turnId, this.turn.executionScope.signal));
  }

  /**
   * One tool step: the runner owns the tool batch (started here, cleared after the results),
   * runs the tools, processes and records the results, and builds the continuation input.
   * Completed results are also pushed to `completedResults` for the interruption projection.
   */
  private async runToolStep(
    outcome: Extract<LlmPhaseOutcome, { kind: 'tool_invocations' }>,
    completedResults: ToolResultEvent[],
  ): Promise<AgentInputPipelineResult> {
    const turnId = this.turn.turnId;
    this.turn.startToolInvocationBatch(outcome.toolInvocations);
    for (const invocation of outcome.toolInvocations) {
      this.turn.executionScope.throwIfAborted({ kind: 'pending_tool_invocation' });
      await this.applyStatusEvent(new PendingToolInvocationEvent(invocation));
    }

    const rawResults = await this.toolPhase.run(outcome.toolInvocations, this.context, this.turn, this.notifier, {
      onToolResult: (event) => {
        completedResults.push(event);
      }
    });
    this.turn.executionScope.throwIfAborted({ kind: 'post_tool_phase' });
    const processedResults: ToolResultEvent[] = [];
    for (const rawResult of rawResults) {
      const processed = await this.toolResultPipeline.process(rawResult, this.context);
      this.turn.executionScope.throwIfAborted({
        kind: 'post_tool_result_pipeline',
        operationId: processed.toolInvocationId
      });
      processedResults.push(processed);
      await this.applyStatusEvent(processed);
      this.turn.executionScope.throwIfAborted({
        kind: 'pre_tool_terminal_lifecycle',
        operationId: processed.toolInvocationId
      });
      this.emitToolTerminalLifecycle(processed);
    }

    this.turn.executionScope.throwIfAborted({ kind: 'post_tool_terminal_lifecycle' });
    const activeBatch = this.turn.activeToolInvocationBatch;
    if (activeBatch) {
      this.turn.clearActiveToolInvocationBatch(activeBatch);
    }

    const memoryManager = this.context.state.memoryManager;
    if (!memoryManager) {
      throw new Error(`Agent '${this.context.agentId}' requires a memory manager to ingest tool results.`);
    }
    memoryManager.ingestToolResults(processedResults, turnId, {
      source: 'native_api_ordered_batch'
    });
    const continuationInput = this.continuationInputBuilder.build(processedResults, turnId);
    const nextInput = await this.inputPipeline.processToolContinuation(
      continuationInput,
      this.context,
      this.turn,
      this.notifier
    );
    this.turn.executionScope.throwIfAborted({ kind: 'post_tool_continuation_pipeline' });
    await this.applyStatusEvent(nextInput.sourceEvent);
    this.turn.executionScope.throwIfAborted({ kind: 'tool_continuation_status' });
    return nextInput;
  }

  private recordOutputLimitRecoveryNote(outcome: Extract<LlmPhaseOutcome, { kind: 'output_limited' }>): void {
    const memoryManager = this.context.state.memoryManager;
    if (!memoryManager) {
      throw new Error(`Agent '${this.context.agentId}' requires a memory manager to record a recovery note.`);
    }
    memoryManager.appendOutputLimitRecoveryNote({
      turnId: this.turn.turnId,
      content: buildOutputLimitRecoveryNote({
        discardedToolNames: outcome.truncatedToolNames,
        keptText: Boolean(outcome.response.content),
        limit: outcome.outputTokenLimit,
      }),
    });
  }

  /** The recovery attempts are used up: end the turn with a clear error (not ingested into memory). */
  private async completeWithOutputLimitExhausted(limit: number | null): Promise<TurnOutcome> {
    const message = buildOutputLimitExhaustedMessage(limit);
    this.notifier?.notifyAgentErrorOutputGeneration({
      code: 'LLM_OUTPUT_LIMIT_EXHAUSTED',
      message,
      classification: { scope: 'turn', effect: 'diagnostic', turnId: this.turn.turnId }
    });
    return this.completeWithFinalResponse(new CompleteResponse({ content: message }), true);
  }

  private async completeWithSizeRefused(refusal: Extract<LlmPhaseOutcome, { kind: 'size_refused' }>): Promise<TurnOutcome> {
    const message = contextTooLongMessage(refusal);
    this.notifier?.notifyAgentErrorOutputGeneration({
      code: 'LLM_CONTEXT_WINDOW_EXCEEDED',
      message,
      classification: { scope: 'turn', effect: 'diagnostic', turnId: this.turn.turnId }
    });
    return this.completeWithFinalResponse(new CompleteResponse({ content: message }), true);
  }

  private async completeWithFinalResponse(response: CompleteResponse, isError: boolean): Promise<TurnOutcome> {
    const turnId = this.turn.turnId;
    await this.applyStatusEvent(new LLMCompleteResponseReceivedEvent(response, isError, turnId));
    this.turn.executionScope.throwIfAborted({ kind: 'pre_llm_response_pipeline' });
    await this.llmResponsePipeline.processFinalResponse(response, this.context, this.notifier, { isError, turnId });
    this.turn.executionScope.throwIfAborted({ kind: 'post_llm_response_pipeline' });
    this.notifier?.notifyAgentTurnCompleted(turnId);
    return { kind: 'completed', turnId };
  }

  private buildLlmPhaseReadyEvent(
    input: AgentInputPipelineResult,
    turnId: string
  ): LLMUserMessageReadyEvent | TurnContinuationReadyEvent {
    if (input.llmUserMessage === null) {
      return new TurnContinuationReadyEvent(turnId);
    }
    return new LLMUserMessageReadyEvent(input.llmUserMessage, turnId);
  }

  private async applyStatusEvent(event: Parameters<typeof applyEventAndDeriveStatus>[0]): Promise<void> {
    await applyEventAndDeriveStatus(event, this.context);
  }

  private buildCompletedToolFactsForMemory(events: ToolResultEvent[], turnId: string): ToolResultEvent[] {
    return events
      .filter((event) => !event.turnId || event.turnId === turnId)
      .map((event) => new ToolResultEvent(
        event.toolName,
        event.result,
        event.toolInvocationId,
        event.error,
        event.toolArgs,
        turnId,
        event.isDenied
      ));
  }

  private emitToolTerminalLifecycle(processedEvent: ToolResultEvent): void {
    if (processedEvent.isDenied) {
      return;
    }

    const payloadBase = buildToolLifecyclePayloadFromResult(this.context.agentId, processedEvent);
    if (processedEvent.error) {
      this.notifier?.notifyAgentToolExecutionFailed({ ...payloadBase, error: processedEvent.error });
      return;
    }

    this.notifier?.notifyAgentToolExecutionSucceeded({
      ...payloadBase,
      result: processedEvent.result ?? null
    });

    const toolInvocationId = processedEvent.toolInvocationId ?? 'N/A';
    try {
      this.notifier?.notifyAgentDataToolLog({
        log_entry: `[TOOL_RESULT_SUCCESS_PROCESSED] Agent_ID: ${this.context.agentId}, Tool: ${processedEvent.toolName}, Invocation_ID: ${toolInvocationId}, Result: ${formatToCleanString(processedEvent.result)}`,
        tool_invocation_id: toolInvocationId,
        tool_name: processedEvent.toolName,
        turn_id: processedEvent.turnId ?? this.turn.turnId
      });
    } catch {
      // log formatting best-effort only
    }
  }
}
