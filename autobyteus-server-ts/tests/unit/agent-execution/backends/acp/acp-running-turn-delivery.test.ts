import type { ContentBlock } from "@agentclientprotocol/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AcpRunningTurnMessages, AcpToolCallSnapshot } from "../../../../../src/agent-execution/backends/acp/acp-agent-session-profile.js";
import { AcpRunningTurnDelivery } from "../../../../../src/agent-execution/backends/acp/session/acp-running-turn-delivery.js";

/** What is sent and what is moved. The 3 s and 1 s rule itself is tested with the watch (unread-message-watch.test.ts). */
const messages: AcpRunningTurnMessages = {
  deliver: (sessionId, messageId, prompt) => ({ method: "deliver", params: { sessionId, messageId, prompt } }),
  moveToBackground: (sessionId, toolCallId) => ({ method: "move", params: { sessionId, toolCallId } }),
  isShellCommand: (call) => call.kind === "execute",
};
const call = (toolCallId: string, kind: string): AcpToolCallSnapshot => ({
  toolCallId, title: null, kind, status: "in_progress", rawInput: {}, rawOutput: null, content: [], locations: [], meta: null,
});
const prompt: ContentBlock[] = [{ type: "text", text: "Stop." }];

const create = (options: { sessionId?: string | null; answer?: (method: string) => Promise<Record<string, unknown>> } = {}) => {
  const extension = vi.fn((method: string, _params: Record<string, unknown>) => (options.answer ?? (async () => ({})))(method));
  const delivery = new AcpRunningTurnDelivery({
    connection: { extension },
    sessionId: () => (options.sessionId === undefined ? "s-1" : options.sessionId),
    openToolCalls: () => [call("shell-1", "execute"), call("read-1", "read"), call("shell-2", "execute")],
  });
  delivery.agentInitialized(messages);
  const moved = () => extension.mock.calls.filter(([method]) => method === "move").map(([, params]) => params.toolCallId);
  return { delivery, extension, moved };
};
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe("AcpRunningTurnDelivery (autobyteus-925)", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("takes messages only once the initialized agent has a way to", () => {
    const delivery = new AcpRunningTurnDelivery({ connection: { extension: vi.fn() }, sessionId: () => "s-1", openToolCalls: () => [] });
    expect(delivery.takesMessages).toBe(false);
    delivery.agentInitialized(null);
    expect(delivery.takesMessages).toBe(false);
    delivery.agentInitialized(messages);
    expect(delivery.takesMessages).toBe(true);
  });

  it("sends each message under an id of its own and moves every running shell command while one is unsettled", async () => {
    const h = create();
    const first = h.delivery.send(prompt);
    const second = h.delivery.send(prompt);
    expect(first.messageId).not.toBe(second.messageId);
    await Promise.all([first.sent, second.sent]);
    expect(h.extension.mock.calls[0]).toEqual(["deliver", { sessionId: "s-1", messageId: first.messageId, prompt }]);
    expect(h.moved()).toEqual([]);
    h.delivery.settled(first.messageId);
    await pass(3_000);
    expect(h.moved()).toEqual(["shell-1", "shell-2"]);
    h.delivery.settled(second.messageId);
    await pass(10_000);
    expect(h.moved()).toEqual(["shell-1", "shell-2"]);
  });

  it("moves nothing for a message the agent took at once, or after clear", async () => {
    const h = create();
    const taken = h.delivery.send(prompt);
    h.delivery.settled(taken.messageId);
    h.delivery.send(prompt);
    h.delivery.clear();
    await pass(10_000);
    expect(h.moved()).toEqual([]);
  });

  it("gives the sender the request's failure and moves nothing for that message", async () => {
    const refusal = new Error("refused");
    const h = create({ answer: async (method) => { if (method === "deliver") throw refusal; return {}; } });
    await expect(h.delivery.send(prompt).sent).rejects.toBe(refusal);
    await pass(10_000);
    expect(h.moved()).toEqual([]);
  });

  it("sends nothing without an open session", async () => {
    const h = create({ sessionId: null });
    await expect(h.delivery.send(prompt).sent).rejects.toThrow("ACP_SESSION_NOT_READY");
    expect(h.extension).not.toHaveBeenCalled();
  });
});
