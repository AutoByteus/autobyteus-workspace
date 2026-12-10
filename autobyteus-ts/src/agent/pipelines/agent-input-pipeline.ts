import { UserMessageReceivedEvent, InterAgentMessageReceivedEvent } from '../events/agent-events.js';
import { AgentInputUserMessage } from '../message/agent-input-user-message.js';
import { buildLLMUserMessage } from '../message/multimodal-message-builder.js';
import { SenderType } from '../sender-type.js';
import { shouldSuppressSystemTaskNotification } from '../message/system-task-notification-metadata.js';
import { sortProcessors } from './processor-pipeline-runner.js';
import type { LLMUserMessage } from '../../llm/user-message.js';
import type { AgentContext } from '../context/agent-context.js';
import type { AgentTurn } from '../agent-turn.js';
import type { AgentExternalEventNotifier } from '../events/notifiers.js';

type InputProcessorLike = {
  getName: () => string;
  getOrder: () => number;
  process: (
    message: AgentInputUserMessage,
    context: AgentContext,
    triggeringEvent: UserMessageReceivedEvent
  ) => Promise<AgentInputUserMessage>;
};

export type AgentInputPipelineResult = {
  llmUserMessage: LLMUserMessage | null;
  turnId: string;
  sourceEvent: UserMessageReceivedEvent;
  /** The raw traces memory recorded for this input; null when it recorded none (a tool continuation). */
  inputRawTraceIds: readonly string[] | null;
};

/**
 * Where an input enters its turn: the external input that starts it, a tool continuation, or an
 * external input (user, agent, system) taken into the running turn at a request boundary.
 */
export type AgentInputOrigin = 'turn_start' | 'tool_continuation' | 'in_turn';

function isInputProcessor(value: unknown): value is InputProcessorLike {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as InputProcessorLike;
  return (
    typeof candidate.getName === 'function' &&
    typeof candidate.getOrder === 'function' &&
    typeof candidate.process === 'function'
  );
}

function cloneAgentInputUserMessage(message: AgentInputUserMessage): AgentInputUserMessage {
  return AgentInputUserMessage.fromDict(message.toDict());
}

const buildReferenceFilesBlock = (referenceFiles: string[]): string =>
  referenceFiles.length > 0
    ? `\n\nReference files:\n${referenceFiles.map((filePath) => `- ${filePath}`).join('\n')}`
    : '';

export class AgentInputPipeline {
  async processExternalTrigger(
    event: UserMessageReceivedEvent | InterAgentMessageReceivedEvent,
    context: AgentContext,
    turn: AgentTurn,
    notifier?: AgentExternalEventNotifier | null
  ): Promise<AgentInputPipelineResult> {
    const userEvent = event instanceof InterAgentMessageReceivedEvent
      ? this.convertInterAgentEvent(event, notifier ?? null)
      : event;
    return this.processForLlm(userEvent, context, turn, { origin: 'turn_start', notifier });
  }

  /** An external input offered to the running turn and taken at its request boundary (DS-006). */
  async processInTurnInput(
    event: UserMessageReceivedEvent,
    context: AgentContext,
    turn: AgentTurn,
    notifier?: AgentExternalEventNotifier | null
  ): Promise<AgentInputPipelineResult> {
    return this.processForLlm(event, context, turn, { origin: 'in_turn', notifier });
  }

  async processToolContinuation(
    message: AgentInputUserMessage,
    context: AgentContext,
    turn: AgentTurn,
    notifier?: AgentExternalEventNotifier | null
  ): Promise<AgentInputPipelineResult> {
    const event = new UserMessageReceivedEvent(message);
    return this.processForLlm(event, context, turn, { origin: 'tool_continuation', notifier });
  }

  async processForLlm(
    event: UserMessageReceivedEvent,
    context: AgentContext,
    turn: AgentTurn,
    options: { origin: AgentInputOrigin; notifier?: AgentExternalEventNotifier | null }
  ): Promise<AgentInputPipelineResult> {
    const originalMessage = event.agentInputUserMessage;
    const isToolContinuation = originalMessage.senderType === SenderType.TOOL;

    if (options.origin !== 'tool_continuation' && isToolContinuation) {
      throw new Error(`Agent '${context.agentId}' cannot take SenderType.TOOL input as an external input.`);
    }
    if (options.origin === 'tool_continuation' && !isToolContinuation) {
      throw new Error(`Agent '${context.agentId}' expected SenderType.TOOL for same-turn continuation.`);
    }
    if (!context.state.activeTurn || context.state.activeTurn.turnId !== turn.turnId) {
      throw new Error(
        `Agent '${context.agentId}' input pipeline expected active turn '${turn.turnId}', ` +
          `got '${context.state.activeTurn?.turnId ?? 'null'}'.`
      );
    }

    if (
      originalMessage.senderType === SenderType.SYSTEM &&
      !shouldSuppressSystemTaskNotification(originalMessage.metadata)
    ) {
      options.notifier?.notifyAgentDataSystemTaskNotificationReceived({
        sender_id: originalMessage.metadata?.sender_id ?? 'system',
        content: originalMessage.content,
        // No platform producer reaches this (each suppresses it); such a notice has no id (autobyteus-526 R-1).
        message_id: null
      });
    }

    let processedMessage = cloneAgentInputUserMessage(originalMessage);
    const validProcessors = (context.config.inputProcessors as unknown[]).filter(isInputProcessor);
    for (const processor of sortProcessors(validProcessors)) {
      let messageBeforeProcessor = processedMessage;
      let processorName = 'unknown';
      try {
        processorName = processor.getName();
        messageBeforeProcessor = processedMessage;
        processedMessage = await processor.process(messageBeforeProcessor, context, event);
      } catch (error) {
        console.error(
          `Agent '${context.agentId}': Error applying input processor '${processorName}': ${error}. ` +
            'Continuing with message from before this processor.'
        );
        processedMessage = messageBeforeProcessor;
      }
    }

    const hasToolContinuationContextFiles = isToolContinuation && (processedMessage.contextFiles?.length ?? 0) > 0;

    return {
      llmUserMessage: isToolContinuation && !hasToolContinuationContextFiles
        ? null
        : buildLLMUserMessage(processedMessage),
      turnId: turn.turnId,
      sourceEvent: event,
      inputRawTraceIds: turn.inputRawTraceIdsOf(event),
    };
  }

  private convertInterAgentEvent(
    event: InterAgentMessageReceivedEvent,
    notifier: AgentExternalEventNotifier | null
  ): UserMessageReceivedEvent {
    const interAgentMsg = event.interAgentMessage;
    notifier?.notifyAgentDataInterAgentMessageReceived({
      sender_agent_id: interAgentMsg.senderAgentId,
      recipient_role_name: interAgentMsg.recipientRoleName,
      content: interAgentMsg.content,
      message_type: interAgentMsg.messageType,
      reference_files: interAgentMsg.referenceFiles
    });

    const referenceFilesBlock = buildReferenceFilesBlock(interAgentMsg.referenceFiles);
    const contentForLlm =
      `You received a message from sender name: ${interAgentMsg.senderAgentId}, sender id: ${interAgentMsg.senderAgentId}\n` +
      `message:\n${interAgentMsg.content}${referenceFilesBlock}`;

    return new UserMessageReceivedEvent(
      new AgentInputUserMessage(contentForLlm, SenderType.AGENT, null, {
        sender_agent_id: interAgentMsg.senderAgentId,
        original_message_type: interAgentMsg.messageType,
        reference_files: interAgentMsg.referenceFiles
      })
    );
  }
}
