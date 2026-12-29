import { randomUUID } from "node:crypto";
import type { ContentBlock } from "@agentclientprotocol/sdk";
import type { AcpClientConnection } from "../../../../runtime-management/acp/acp-client-connection.js";
import { UnreadMessageWatch } from "../../shared/unread-message-watch.js";
import type { AcpRunningTurnMessages, AcpToolCallSnapshot } from "../acp-agent-session-profile.js";

/**
 * Messages sent into the running turn of an agent that takes them there (autobyteus-925). Each is watched until the agent
 * settles it: while one waits, the running shell commands are moved to the background, so the agent reads it at once.
 */
export class AcpRunningTurnDelivery {
  private messages: AcpRunningTurnMessages | null = null;
  private readonly watch = new UnreadMessageWatch(() => this.moveShellCommands());

  constructor(private readonly input: {
    connection: Pick<AcpClientConnection, "extension">;
    sessionId(): string | null;
    openToolCalls(): readonly AcpToolCallSnapshot[];
  }) {}

  /** How this agent takes a message into a running turn; null when it does not. Known once the agent is initialized. */
  agentInitialized(messages: AcpRunningTurnMessages | null): void {
    this.messages = messages;
  }

  get takesMessages(): boolean {
    return this.messages !== null;
  }

  /** Sends the message to the running turn. Its id is known at once; `sent` rejects when the agent did not confirm it. */
  send(prompt: ContentBlock[]): Readonly<{ messageId: string; sent: Promise<void> }> {
    const messageId = randomUUID();
    this.watch.messageWaiting(messageId);
    const sent = this.request(messageId, prompt).catch((error: unknown) => {
      this.watch.messageRead(messageId);
      throw error;
    });
    return { messageId, sent };
  }

  /** The agent took the message, or will run it as a prompt of its own: nothing more is moved for it. */
  settled(messageId: string): void {
    this.watch.messageRead(messageId);
  }

  /** Stop and the turn's end: nothing more is moved for the messages so far. */
  clear(): void {
    this.watch.clear();
  }

  private async request(messageId: string, prompt: ContentBlock[]): Promise<void> {
    const sessionId = this.input.sessionId();
    if (!this.messages || !sessionId) throw new Error("ACP_SESSION_NOT_READY: the agent takes no message into a running turn.");
    const { method, params } = this.messages.deliver(sessionId, messageId, prompt);
    await this.input.connection.extension(method, params);
  }

  private async moveShellCommands(): Promise<void> {
    const sessionId = this.input.sessionId();
    if (!this.messages || !sessionId) return;
    for (const call of this.input.openToolCalls()) {
      if (!this.messages.isShellCommand(call)) continue;
      const { method, params } = this.messages.moveToBackground(sessionId, call.toolCallId);
      await this.input.connection.extension(method, params);
    }
  }
}
