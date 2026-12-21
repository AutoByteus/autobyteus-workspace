import { LLMModel } from './models.js';
import { LLMConfig } from './utils/llm-config.js';
import { ExtensionRegistry } from './extensions/extension-registry.js';
import { LLMExtension } from './extensions/base-extension.js';
import { Message, MessageRole } from './utils/messages.js';
import { LLMUserMessage } from './user-message.js';
import { CompleteResponse, ChunkResponse } from './utils/response-types.js';
import { isRefusedApiKeyError } from './errors/refused-api-key.js';
import { resolveRequestMaxOutputTokens } from './utils/max-output-tokens.js';

export type LLMInvocationOptions = {
  /**
   * `'conversation'`: this call is a step of a growing conversation whose next call
   * resends this call's prefix, so providers with explicit prompt caching may cache it.
   * Absent: a one-shot call; providers must not request caching.
   */
  promptCacheScope?: 'conversation';
  retryMode?: 'single_attempt';
  signal?: AbortSignal | null;
  turnId?: string | null;
  /**
   * Per-request output limit that replaces the agent's resolved limit for this call only (for
   * example a compaction summary request). Agent conversation requests never set it.
   */
  maxOutputTokens?: number;
};

export abstract class BaseLLM {
  public static DEFAULT_SYSTEM_MESSAGE = "You are a helpful assistant";
  
  public model: LLMModel;
  public config: LLMConfig;
  protected extensionRegistry: ExtensionRegistry;
  public systemMessage: string;
  /** The client of a provider that is called with a key; a local provider has none. */
  protected readonly providerClient: { noteRefusedKey(): Promise<void> } | null = null;

  constructor(model: LLMModel, llmConfig: LLMConfig) {
    // Validation handled by types usually, but we can recurse logic.
    this.model = model;
    this.config = llmConfig;
    this.extensionRegistry = new ExtensionRegistry();

    this.systemMessage = this.config.systemMessage || BaseLLM.DEFAULT_SYSTEM_MESSAGE;
  }


  registerExtension(extension: LLMExtension): LLMExtension {
    this.extensionRegistry.register(extension);
    return extension;
  }

  unregisterExtension(extension: LLMExtension): void {
    this.extensionRegistry.unregister(extension);
  }

  getExtension<T extends LLMExtension>(extensionClass: { new(...args: unknown[]): T }): T | null {
    return this.extensionRegistry.get(extensionClass);
  }

  configureSystemPrompt(newSystemPrompt: string): void {
    if (!newSystemPrompt) return; // Warning log

    this.systemMessage = newSystemPrompt;
    this.config.systemMessage = newSystemPrompt;
  }

  /**
   * The request's output limit: the invocation's `maxOutputTokens` override when set, otherwise
   * the configured limit, else the model maximum; `null` means omit.
   */
  protected resolveMaxOutputTokens(options: LLMInvocationOptions): number | null {
    return options.maxOutputTokens ?? resolveRequestMaxOutputTokens(this.model, this.config);
  }

  protected buildUserMessage(userMessage: LLMUserMessage): Message {
    return new Message(MessageRole.USER, {
      content: userMessage.content,
      image_urls: userMessage.image_urls,
      audio_urls: userMessage.audio_urls,
      video_urls: userMessage.video_urls
    });
  }

  protected buildSystemMessage(): Message | null {
    if (!this.systemMessage) {
      return null;
    }
    return new Message(MessageRole.SYSTEM, this.systemMessage);
  }

  protected async executeBeforeHooks(
    messages: Message[],
    kwargs: Record<string, unknown>
  ): Promise<void> {
    for (const ext of this.extensionRegistry.getAll()) {
      await ext.beforeInvoke(messages, kwargs);
    }
  }

  protected async executeAfterHooks(
    messages: Message[],
    response: CompleteResponse | null,
    kwargs: Record<string, unknown>
  ): Promise<void> {
    for (const ext of this.extensionRegistry.getAll()) {
      await ext.afterInvoke(messages, response, kwargs);
    }
  }

  async sendMessages(
    messages: Message[],
    kwargs: Record<string, unknown> = {},
    options: LLMInvocationOptions = {}
  ): Promise<CompleteResponse> {
    await this.executeBeforeHooks(messages, kwargs);
    let response: CompleteResponse;
    try {
      response = await this._sendMessagesToLLM(messages, kwargs, options);
    } catch (error) {
      await this.noteRefusedKey(error);
      throw error;
    }
    await this.executeAfterHooks(messages, response, kwargs);
    return response;
  }

  private async noteRefusedKey(error: unknown): Promise<void> {
    if (this.providerClient && isRefusedApiKeyError(error)) await this.providerClient.noteRefusedKey();
  }

  async *streamMessages(
    messages: Message[],
    kwargs: Record<string, unknown> = {},
    options: LLMInvocationOptions = {}
  ): AsyncGenerator<ChunkResponse, void, unknown> {
    await this.executeBeforeHooks(messages, kwargs);

    let accumulatedContent = "";
    let accumulatedReasoning = "";
    let finalChunk: ChunkResponse | null = null;

    try {
      for await (const chunk of this._streamMessagesToLLM(messages, kwargs, options)) {
        if (chunk.content) accumulatedContent += chunk.content;
        if (chunk.reasoning) accumulatedReasoning += chunk.reasoning;

        // Adapters yield exactly one terminal chunk, last, carrying usage and finish.
        if (chunk.is_complete) finalChunk = chunk;

        yield chunk;
      }
    } catch (error) {
      await this.noteRefusedKey(error);
      throw error;
    }

    const completeResponse = new CompleteResponse({
      content: accumulatedContent,
      reasoning: accumulatedReasoning || null,
      usage: finalChunk?.usage,
      finish: finalChunk?.finish ?? null,
    });

    await this.executeAfterHooks(messages, completeResponse, kwargs);
  }

  async sendUserMessage(userMessage: LLMUserMessage, kwargs: Record<string, unknown> = {}, options: LLMInvocationOptions = {}): Promise<CompleteResponse> {
    const messages: Message[] = [];
    const systemMessage = this.buildSystemMessage();
    if (systemMessage) {
      messages.push(systemMessage);
    }
    messages.push(this.buildUserMessage(userMessage));
    return this.sendMessages(messages, kwargs, options);
  }

  async *streamUserMessage(
    userMessage: LLMUserMessage,
    kwargs: Record<string, unknown> = {},
    options: LLMInvocationOptions = {}
  ): AsyncGenerator<ChunkResponse, void, unknown> {
    const messages: Message[] = [];
    const systemMessage = this.buildSystemMessage();
    if (systemMessage) {
      messages.push(systemMessage);
    }
    messages.push(this.buildUserMessage(userMessage));
    for await (const chunk of this.streamMessages(messages, kwargs, options)) {
      yield chunk;
    }
  }

  protected async _sendUserMessageToLLM(
    userMessage: LLMUserMessage,
    kwargs: Record<string, unknown> = {}
  ): Promise<CompleteResponse> {
    const messages: Message[] = [];
    const systemMessage = this.buildSystemMessage();
    if (systemMessage) {
      messages.push(systemMessage);
    }
    messages.push(this.buildUserMessage(userMessage));
    return this._sendMessagesToLLM(messages, kwargs);
  }

  protected async *_streamUserMessageToLLM(
    userMessage: LLMUserMessage,
    kwargs: Record<string, unknown> = {},
    options: LLMInvocationOptions = {}
  ): AsyncGenerator<ChunkResponse, void, unknown> {
    const messages: Message[] = [];
    const systemMessage = this.buildSystemMessage();
    if (systemMessage) {
      messages.push(systemMessage);
    }
    messages.push(this.buildUserMessage(userMessage));
    for await (const chunk of this._streamMessagesToLLM(messages, kwargs, options)) {
      yield chunk;
    }
  }

  protected abstract _sendMessagesToLLM(
    messages: any,
    kwargs?: Record<string, unknown>,
    options?: LLMInvocationOptions
  ): Promise<CompleteResponse>;

  protected abstract _streamMessagesToLLM(
    messages: any,
    kwargs?: Record<string, unknown>,
    options?: LLMInvocationOptions
  ): AsyncGenerator<ChunkResponse, void, unknown>;

  async cleanup(_options: { signal?: AbortSignal } = {}): Promise<void> {
    for (const ext of this.extensionRegistry.getAll()) {
      await ext.cleanup();
    }
    this.extensionRegistry.clear();
  }
}
