import { ToolExecutionApprovalEvent, ToolResultEvent } from '../events/agent-events.js';
import { ToolInvocation } from '../tool-invocation.js';
import { ToolInvocationPipeline } from '../pipelines/tool-invocation-pipeline.js';
import { formatToCleanString } from '../../utils/llm-output-formatter.js';
import { buildToolLifecyclePayloadFromInvocation } from '../handlers/tool-lifecycle-payload.js';
import { isAgentInterruptionError } from '../interruption/agent-interruption.js';
import { SYNTHETIC_TOOL_RESULT_ERROR } from '../../memory/working-context-tool-protocol-repairer.js';
import { ToolArgumentsError } from '../../tools/tool-arguments-error.js';
import { CALL_TOOL_NAME } from '../tool-search/call-tool.js';
import type { BaseTool, ToolExecutionPreparation } from '../../tools/base-tool.js';
import type { AgentContext } from '../context/agent-context.js';
import type { AgentTurn } from '../agent-turn.js';
import type { AgentExternalEventNotifier } from '../events/notifiers.js';

/** The error result for a call whose arguments could not be parsed (Claude Code's retry wording). */
export const buildMalformedToolCallError = (parseError: string): string =>
  `Your tool call was malformed and could not be parsed (${parseError}). Please retry.`;

export type ToolPhaseRunOptions = {
  onToolResult?: (event: ToolResultEvent) => void | Promise<void>;
};

export class ToolPhase {
  private readonly invocationPipeline = new ToolInvocationPipeline();

  async run(
    invocations: ToolInvocation[],
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null,
    options: ToolPhaseRunOptions = {}
  ): Promise<ToolResultEvent[]> {
    const results: ToolResultEvent[] = [];
    for (const originalInvocation of invocations) {
      turn.executionScope.throwIfAborted({ kind: 'tool_phase' });
      let result: ToolResultEvent | null = null;
      try {
        result = await this.runOneInvocation(originalInvocation, context, turn, notifier);
      } catch (error) {
        if (!isAgentInterruptionError(error)) throw error;
        result = new ToolResultEvent(
          originalInvocation.name,
          null,
          originalInvocation.id,
          SYNTHETIC_TOOL_RESULT_ERROR(originalInvocation.name, originalInvocation.id),
          originalInvocation.arguments,
          originalInvocation.turnId ?? turn.turnId,
          false,
        );
        notifier?.notifyAgentDataToolLog({
          log_entry: `[TOOL_INTERRUPTED_TERMINALIZED] Tool: ${originalInvocation.name}, Invocation_ID: ${originalInvocation.id}, Reason: ${error.reason}`,
          tool_invocation_id: originalInvocation.id,
          tool_name: originalInvocation.name,
          turn_id: turn.turnId,
        });
      }
      if (result) {
        results.push(result);
        await options.onToolResult?.(result);
      }
      if (turn.executionScope.isInterrupted) break;
      turn.executionScope.throwIfAborted({ kind: 'post_tool_invocation' });
    }
    return results;
  }

  private async runOneInvocation(
    originalInvocation: ToolInvocation,
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null
  ): Promise<ToolResultEvent | null> {
    const agentId = context.agentId;
    const activeTurnId = turn.turnId;
    let toolInvocation = originalInvocation;
    let toolName = toolInvocation.name;
    let arguments_ = toolInvocation.arguments;
    let invocationId = toolInvocation.id;

    // Admission: a malformed call never reaches preprocessing, approval or execution.
    if (toolInvocation.argumentsParseError !== null) {
      const errorMessage = buildMalformedToolCallError(toolInvocation.argumentsParseError);
      notifier?.notifyAgentDataToolLog({
        log_entry: `[TOOL_CALL_MALFORMED] Tool: ${toolName}, Invocation_ID: ${invocationId}, Error: ${toolInvocation.argumentsParseError}`,
        tool_invocation_id: invocationId,
        tool_name: toolName,
        turn_id: activeTurnId
      });
      return new ToolResultEvent(toolName, null, invocationId, errorMessage, arguments_, activeTurnId, false);
    }

    try {
      toolInvocation = await turn.executionScope.runAbortable(
        { kind: 'tool_invocation_preprocess', operationId: invocationId },
        () => this.invocationPipeline.process(toolInvocation, context)
      );
      turn.executionScope.throwIfAborted({ kind: 'tool_invocation_preprocess', operationId: invocationId });
      toolName = toolInvocation.name;
      arguments_ = toolInvocation.arguments;
      invocationId = toolInvocation.id;
      toolInvocation.turnId = activeTurnId;
      turn.toolInputPort.registerToolInvocation(invocationId);
    } catch (error) {
      if (isAgentInterruptionError(error)) throw error;
      const errorMessage = `Error in tool invocation preprocessor for tool '${toolName}': ${error}`;
      console.error(`Agent '${agentId}': ${errorMessage}`);
      return new ToolResultEvent(toolName, null, invocationId, errorMessage, undefined, activeTurnId, false);
    }

    if (!context.autoExecuteTools) {
      const approvalResult = await this.waitForApproval(toolInvocation, context, turn, notifier);
      if (approvalResult) {
        return approvalResult;
      }
    }

    const toolInstance = context.getTool(toolName) as
      | BaseTool<AgentContext, Record<string, unknown>, unknown>
      | undefined;
    if (!toolInstance) {
      const errorMessage = `Tool '${toolName}' not found or configured for agent '${agentId}'.`;
      notifier?.notifyAgentDataToolLog({
        log_entry: `[TOOL_ERROR] ${errorMessage}`,
        tool_invocation_id: invocationId,
        tool_name: toolName,
        turn_id: activeTurnId
      });
      notifier?.notifyAgentErrorOutputGeneration({
        code: `ToolExecution.ToolNotFound.${toolName}`,
        message: errorMessage,
        classification: { scope: 'turn', effect: 'diagnostic', turnId: activeTurnId }
      });
      return new ToolResultEvent(toolName, null, invocationId, errorMessage, undefined, activeTurnId, false);
    }

    const preparation = await this.prepareToolExecution(toolInstance, toolInvocation, context, turn, notifier);
    if (preparation instanceof ToolResultEvent) {
      return preparation;
    }

    arguments_ = preparation.args;
    toolInvocation.arguments = arguments_;

    const awaitsExternalResult = preparation.resultExecutionMode === 'external_result';
    const externalResultPromise = awaitsExternalResult
      ? this.waitForExternalToolResult(toolInvocation, context, turn, notifier)
      : null;

    notifier?.notifyAgentToolExecutionStarted({
      ...buildToolLifecyclePayloadFromInvocation(agentId, toolInvocation),
      arguments: arguments_
    });

    let argsStr = '';
    try { argsStr = formatToCleanString(arguments_); } catch { argsStr = String(arguments_); }
    notifier?.notifyAgentDataToolLog({
      log_entry: `[TOOL_CALL] Agent_ID: ${agentId}, Tool: ${toolName}, Invocation_ID: ${invocationId}, Arguments: ${argsStr}`,
      tool_invocation_id: invocationId,
      tool_name: toolName,
      turn_id: activeTurnId
    });

    if (externalResultPromise) {
      notifier?.notifyAgentDataToolLog({
        log_entry: `[TOOL_EXTERNAL_RESULT_PENDING] Agent_ID: ${agentId}, Tool: ${toolName}, Invocation_ID: ${invocationId}`,
        tool_invocation_id: invocationId,
        tool_name: toolName,
        turn_id: activeTurnId
      });
      return externalResultPromise;
    }

    try {
      const executionResult = await turn.executionScope.runAbortable(
        { kind: 'tool_execution', operationId: invocationId },
        () => toolInstance.execute(context, arguments_, {
          signal: turn.executionScope.signal,
          turnId: activeTurnId,
          invocationId,
          foregroundCommands: turn.foregroundCommands
        })
      );

      turn.executionScope.throwIfAborted({ kind: 'tool_execution_result', operationId: invocationId });
      let resultJsonForLog = '';
      try { resultJsonForLog = formatToCleanString(executionResult); }
      catch { resultJsonForLog = formatToCleanString(String(executionResult)); }
      notifier?.notifyAgentDataToolLog({
        log_entry: `[TOOL_RESULT] ${resultJsonForLog}`,
        tool_invocation_id: invocationId,
        tool_name: toolName,
        turn_id: activeTurnId
      });
      return new ToolResultEvent(toolName, executionResult, invocationId, undefined, arguments_, activeTurnId, false);
    } catch (error) {
      if (isAgentInterruptionError(error)) {
        notifier?.notifyAgentToolExecutionInterrupted({
          ...buildToolLifecyclePayloadFromInvocation(agentId, toolInvocation),
          reason: error.reason,
          interrupted: true
        });
        notifier?.notifyAgentDataToolLog({
          log_entry: `[TOOL_INTERRUPTED] Agent_ID: ${agentId}, Tool: ${toolName}, Invocation_ID: ${invocationId}, Reason: ${error.reason}`,
          tool_invocation_id: invocationId,
          tool_name: toolName,
          turn_id: activeTurnId
        });
        throw error;
      }

      turn.executionScope.throwIfAborted({ kind: 'tool_execution_error', operationId: invocationId });
      const errorMessage = `Error executing tool '${toolName}' (ID: ${invocationId}): ${String(error)}`;
      const errorDetails = error instanceof Error ? error.stack ?? String(error) : String(error);
      notifier?.notifyAgentDataToolLog({
        log_entry: `[TOOL_EXCEPTION] ${errorMessage}\nDetails:\n${errorDetails}`,
        tool_invocation_id: invocationId,
        tool_name: toolName,
        turn_id: activeTurnId
      });
      notifier?.notifyAgentErrorOutputGeneration({
        code: `ToolExecution.Exception.${toolName}`,
        message: errorMessage,
        details: errorDetails,
        classification: { scope: 'turn', effect: 'diagnostic', turnId: activeTurnId }
      });
      return new ToolResultEvent(
        toolName,
        null,
        invocationId,
        this.withArgumentsHelp(errorMessage, error, toolInvocation, context),
        undefined,
        activeTurnId,
        false
      );
    }
  }

  /**
   * The model's answer to a failed call. A tool called through `call_tool` whose arguments do not
   * fit is answered with its definition too: a model that calls this way mostly has not seen the
   * schema (a searchable tool's is only in a search result). The rule is the route, not the tool's
   * kind: a listed tool called through `call_tool` gets the line as well, a direct call keeps the
   * plain message.
   */
  private withArgumentsHelp(
    errorMessage: string,
    error: unknown,
    toolInvocation: ToolInvocation,
    context: AgentContext
  ): string {
    if (toolInvocation.calledThrough !== CALL_TOOL_NAME || !(error instanceof ToolArgumentsError)) {
      return errorMessage;
    }
    const help = context.toolSearch.argumentsMismatchHelp(toolInvocation.name, context.toolInstances);
    return help ? `${errorMessage}\n${help}` : errorMessage;
  }

  private async prepareToolExecution(
    toolInstance: BaseTool<AgentContext, Record<string, unknown>, unknown>,
    toolInvocation: ToolInvocation,
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null
  ): Promise<ToolExecutionPreparation<Record<string, unknown>> | ToolResultEvent> {
    try {
      const preparation = await turn.executionScope.runAbortable(
        { kind: 'tool_execution_prepare', operationId: toolInvocation.id },
        () => toolInstance.prepareExecution(context, toolInvocation.arguments, {
          signal: turn.executionScope.signal,
          turnId: turn.turnId,
          invocationId: toolInvocation.id
        })
      );
      turn.executionScope.throwIfAborted({ kind: 'tool_execution_prepare', operationId: toolInvocation.id });
      return preparation;
    } catch (error) {
      if (isAgentInterruptionError(error)) throw error;
      turn.executionScope.throwIfAborted({ kind: 'tool_execution_prepare_error', operationId: toolInvocation.id });
      const errorMessage = `Error preparing tool '${toolInvocation.name}' (ID: ${toolInvocation.id}): ${String(error)}`;
      const errorDetails = error instanceof Error ? error.stack ?? String(error) : String(error);
      // Arguments that do not fit are answered with the tool's own refusal: it already says that the tool
      // was not run and what to correct. The log and the diagnostic event below keep the prefixed text.
      const modelAnswer = error instanceof ToolArgumentsError ? error.message : errorMessage;
      notifier?.notifyAgentDataToolLog({
        log_entry: `[TOOL_PREPARE_EXCEPTION] ${errorMessage}\nDetails:\n${errorDetails}`,
        tool_invocation_id: toolInvocation.id,
        tool_name: toolInvocation.name,
        turn_id: toolInvocation.turnId ?? turn.turnId
      });
      notifier?.notifyAgentErrorOutputGeneration({
        code: `ToolExecution.Prepare.${toolInvocation.name}`,
        message: errorMessage,
        details: errorDetails,
        classification: { scope: 'turn', effect: 'diagnostic', turnId: toolInvocation.turnId ?? turn.turnId }
      });
      return new ToolResultEvent(
        toolInvocation.name,
        null,
        toolInvocation.id,
        this.withArgumentsHelp(modelAnswer, error, toolInvocation, context),
        toolInvocation.arguments,
        toolInvocation.turnId ?? turn.turnId,
        false
      );
    }
  }

  private async waitForExternalToolResult(
    toolInvocation: ToolInvocation,
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null
  ): Promise<ToolResultEvent> {
    try {
      const [message] = await turn.toolInputPort.waitForToolResults(
        [toolInvocation.id],
        { signal: turn.executionScope.signal, reason: () => turn.executionScope.getReason() }
      );
      turn.executionScope.throwIfAborted({ kind: 'external_tool_result', operationId: toolInvocation.id });
      this.publishExternalToolResultLog(message, toolInvocation, context, turn, notifier);
      return new ToolResultEvent(
        message.toolName ?? toolInvocation.name,
        Object.prototype.hasOwnProperty.call(message, 'result') ? message.result : null,
        message.toolInvocationId,
        message.error,
        message.toolArgs ?? toolInvocation.arguments,
        message.turnId ?? turn.turnId,
        message.isDenied ?? false
      );
    } catch (error) {
      if (isAgentInterruptionError(error)) {
        notifier?.notifyAgentToolExecutionInterrupted({
          ...buildToolLifecyclePayloadFromInvocation(context.agentId, toolInvocation),
          reason: error.reason,
          interrupted: true
        });
        notifier?.notifyAgentDataToolLog({
          log_entry: `[TOOL_INTERRUPTED] Agent_ID: ${context.agentId}, Tool: ${toolInvocation.name}, Invocation_ID: ${toolInvocation.id}, Reason: ${error.reason}`,
          tool_invocation_id: toolInvocation.id,
          tool_name: toolInvocation.name,
          turn_id: toolInvocation.turnId ?? turn.turnId
        });
      }
      throw error;
    }
  }

  private publishExternalToolResultLog(
    message: ToolResultEvent,
    toolInvocation: ToolInvocation,
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null
  ): void {
    const toolName = message.toolName || toolInvocation.name;
    const invocationId = message.toolInvocationId ?? toolInvocation.id;
    let resultJsonForLog = '';
    try { resultJsonForLog = formatToCleanString(message.result); }
    catch { resultJsonForLog = formatToCleanString(String(message.result)); }
    notifier?.notifyAgentDataToolLog({
      log_entry: message.error
        ? `[TOOL_RESULT_ERROR] ${message.error}`
        : `[TOOL_RESULT] ${resultJsonForLog}`,
      tool_invocation_id: invocationId,
      tool_name: toolName,
      turn_id: message.turnId ?? turn.turnId
    });
    if (message.error) {
      notifier?.notifyAgentErrorOutputGeneration({
        code: `ToolExecution.ExternalResult.${toolName}`,
        message: message.error,
        classification: { scope: 'turn', effect: 'diagnostic', turnId: message.turnId ?? turn.turnId }
      });
    }
  }

  private async waitForApproval(
    toolInvocation: ToolInvocation,
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null
  ): Promise<ToolResultEvent | null> {
    turn.toolInputPort.registerToolInvocation(toolInvocation.id);
    context.storePendingToolInvocation(toolInvocation);
    notifier?.notifyAgentToolApprovalRequested({
      ...buildToolLifecyclePayloadFromInvocation(context.agentId, toolInvocation),
      arguments: toolInvocation.arguments
    });

    let approvalEvent: ToolExecutionApprovalEvent;
    try {
      approvalEvent = await turn.toolInputPort.waitForApproval(
        toolInvocation.id,
        { signal: turn.executionScope.signal, reason: () => turn.executionScope.getReason() }
      );
    } catch (error) {
      if (isAgentInterruptionError(error)) {
        this.publishApprovalInterrupted(toolInvocation, context, turn, notifier, error.reason);
      }
      throw error;
    }

    turn.executionScope.throwIfAborted({ kind: 'tool_approval', operationId: toolInvocation.id });
    const retrievedInvocation = context.state.retrievePendingToolInvocation(toolInvocation.id) ?? toolInvocation;
    if (approvalEvent.isApproved) {
      notifier?.notifyAgentToolApproved({
        ...buildToolLifecyclePayloadFromInvocation(context.agentId, retrievedInvocation),
        reason: approvalEvent.reason ?? null
      });
      return null;
    }

    const denialReason = approvalEvent.reason ?? 'Tool execution was denied by user/system.';
    notifier?.notifyAgentToolDenied({
      ...buildToolLifecyclePayloadFromInvocation(context.agentId, retrievedInvocation),
      reason: denialReason,
      error: denialReason
    });
    return new ToolResultEvent(
      retrievedInvocation.name,
      null,
      retrievedInvocation.id,
      denialReason,
      retrievedInvocation.arguments,
      retrievedInvocation.turnId ?? turn.turnId,
      true
    );
  }

  private publishApprovalInterrupted(
    toolInvocation: ToolInvocation,
    context: AgentContext,
    turn: AgentTurn,
    notifier: AgentExternalEventNotifier | null,
    reason: string
  ): void {
    notifier?.notifyAgentToolExecutionInterrupted({
      ...buildToolLifecyclePayloadFromInvocation(context.agentId, toolInvocation),
      arguments: toolInvocation.arguments,
      reason,
      interrupted: true
    });
    notifier?.notifyAgentDataToolLog({
      log_entry: `[TOOL_INTERRUPTED] Agent_ID: ${context.agentId}, Tool: ${toolInvocation.name}, Invocation_ID: ${toolInvocation.id}, Reason: ${reason}`,
      tool_invocation_id: toolInvocation.id,
      tool_name: toolInvocation.name,
      turn_id: toolInvocation.turnId ?? turn.turnId
    });
  }
}
