import type { ContentBlock, InitializeResponse } from "@agentclientprotocol/sdk";
import { describe, expect, it } from "vitest";
import type { AcpToolCallSnapshot } from "../../../../../src/agent-execution/backends/acp/acp-agent-session-profile.js";
import { grokBuildSessionProfile } from "../../../../../src/agent-execution/backends/grok/grok-build-session-profile.js";
import { readFixture } from "../acp/acp-fake-agent-harness.js";

/** How Grok takes a message into a running turn (autobyteus-925). Frames as recorded in the ticket's Grok probes. */
const context = {
  sessionId: "s-1", turnId: "t-1", hasCallUsage: false, callOrdinal: 0, model: "grok-4.7",
  callsAfterAnswer: { count: 0, lastUnfinished: false },
};
const initialized = (agentVersion?: unknown) =>
  ({ protocolVersion: 1, ...(agentVersion === undefined ? {} : { _meta: { agentVersion } }) }) as InitializeResponse;
const runningTurnMessages = (answer: InitializeResponse) => grokBuildSessionProfile.runningTurnMessages!(answer);
const messages = () => runningTurnMessages(initialized("2.0.25"))!;
const call = (kind: string, toolName: string): AcpToolCallSnapshot => ({
  toolCallId: "call-1", title: toolName, kind, status: "in_progress", rawInput: {}, rawOutput: null, content: [], locations: [],
  meta: { "x.ai/tool": { name: toolName } },
});

describe("Grok messages into a running turn (autobyteus-925)", () => {
  it("takes them from version 2 on, read from initialize's _meta.agentVersion", () => {
    for (const version of ["2.0.0", "2.0.25", "10.1.0"]) expect(runningTurnMessages(initialized(version))).not.toBeNull();
    for (const version of ["1.0.116", "1.9.9", "", "next", 2, undefined]) {
      expect(runningTurnMessages(initialized(version)), String(version)).toBeNull();
    }
    const recorded = readFixture("handshake").find((row) => row.dir === "in" && row.msg.result?.protocolVersion)!.msg.result;
    expect(recorded._meta.agentVersion).toMatch(/^1\./);
    expect(runningTurnMessages(recorded)).toBeNull();
  });

  it("interjects the text under the message's id, and adds all blocks only when there is more than the text", () => {
    expect(messages().deliver("s-1", "m-1", [{ type: "text", text: "Stop and look." }])).toEqual({
      method: "_x.ai/interject", params: { sessionId: "s-1", interjectionId: "m-1", text: "Stop and look." },
    });
    const blocks: ContentBlock[] = [{ type: "text", text: "Look." }, { type: "resource_link", uri: "file:///a.png", name: "a.png" }];
    expect(messages().deliver("s-1", "m-2", blocks)).toEqual({
      method: "_x.ai/interject", params: { sessionId: "s-1", interjectionId: "m-2", text: "Look.", content: blocks },
    });
  });

  it("moves a command to the background by its full tool call id", () => {
    const toolCallId = "call-29c89b89-df69-4576-b155-8441181fe5ce-0\nfc_67d7ebdb";
    expect(messages().moveToBackground("s-1", toolCallId)).toEqual({
      method: "_x.ai/terminal/background", params: { sessionId: "s-1", toolCallId, terminalId: toolCallId },
    });
  });

  it("counts only run_terminal_command calls as shell commands", () => {
    expect(messages().isShellCommand(call("execute", "run_terminal_command"))).toBe(true);
    expect(messages().isShellCommand(call("execute", "get_command_or_subagent_output"))).toBe(false);
    expect(messages().isShellCommand(call("read", "read_file"))).toBe(false);
  });

  it("reads steer_settled: the turn took the message, or Grok runs it next", () => {
    const settled = (params: Record<string, unknown>) =>
      grokBuildSessionProfile.interpretExtNotification("_x.ai/session/steer_settled", { sessionId: "s-1", ...params }, context);
    expect(settled({ interjectionId: "m-1", state: "delivered" }))
      .toEqual([{ kind: "message_settled", messageId: "m-1", outcome: "taken" }]);
    expect(settled({ interjectionId: "m-1", state: "queued_for_next_turn", resentText: "Say hello." }))
      .toEqual([{ kind: "message_settled", messageId: "m-1", outcome: "runs_next" }]);
    expect(settled({ interjectionId: "m-1", state: "something_new" })).toEqual([]);
    expect(settled({ state: "delivered" })).toEqual([]);
  });
});
