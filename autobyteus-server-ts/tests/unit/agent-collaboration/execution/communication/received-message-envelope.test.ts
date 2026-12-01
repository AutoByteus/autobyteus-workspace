import { describe, expect, it } from "vitest";
import {
  parseTeammateMessage,
  receivedMessageEnvelope,
  type ReceivedMessageSender,
} from "../../../../../src/agent-collaboration/execution/communication/received-message-envelope.js";
import { buildRemoteCommunicationInputMessage } from "../../../../../src/agent-collaboration/execution/communication/root-communication-runtime-builder.js";

/** autobyteus-688 DEC-013: one module writes a received message's envelope and reads it back. */
describe("received message envelope", () => {
  const SENDERS: ReadonlyArray<readonly [string, ReceivedMessageSender, string]> = [
    ["an address and a run id", { runId: "run-9", address: "/code_reviewer" }, "/code_reviewer"],
    ["a run id alone", { runId: "run-7", address: null }, "run-7"],
    ["a run id on a peer node", { runId: "remote-run", address: null, node: "node-b" }, "remote-run"],
    ["a run id on a peer node, an address given too (the node form names no address)", { runId: "remote-run", address: "/x", node: "node-b" }, "remote-run"],
  ];
  const BODIES: ReadonlyArray<readonly [string, string, readonly string[]]> = [
    ["one line, no files", "Please fix F-001.", []],
    ["several lines with reference files", "Line one.\n\nLine two.", ["/w/review.md", "/w/log.txt"]],
  ];

  for (const [senderName, sender, expectedSender] of SENDERS) {
    it.each(BODIES)(`${senderName}: %s reads back to its sender, text and files`, (_name, text, files) => {
      expect(parseTeammateMessage(receivedMessageEnvelope(sender, text, files))).toEqual({ sender: expectedSender, text, files });
    });
  }

  it("the peer-node envelope a remote delivery writes reads back to its sender run id, text and files", () => {
    const root = { rootSubjectKind: "agent" as const, rootRunId: "root-run" };
    const message = buildRemoteCommunicationInputMessage({ root, senderNodeName: "node-b",
      receiverIdentity: { root, memberAddress: "/Editor", agentRunId: "receiver-run" } as never,
      message: { messageId: "m-1", senderAgentRunId: "remote-run", receiverAgentRunId: "receiver-run", content: "Review this.",
        messageType: "agent_message", referenceFiles: ["/in/report.md"], createdAt: "2026-12-01T09:00:00.000Z" } });
    expect(message.content).toContain('sender run id "remote-run" on node "node-b".');
    expect(parseTeammateMessage(message.content)).toEqual({ sender: "remote-run", text: "Review this.", files: ["/in/report.md"] });
  });

  it("the older stored form reads its sender address, else its name", () => {
    expect(parseTeammateMessage("You received a message from sender name: Reviewer, sender id: abc\nmessage:\nOlder\nform"))
      .toEqual({ sender: "Reviewer", text: "Older\nform", files: [] });
    expect(parseTeammateMessage("You received a message from sender name: Reviewer, sender address: /team/rev, sender id: abc\nmessage:\nWith address"))
      .toEqual({ sender: "/team/rev", text: "With address", files: [] });
  });

  it("an ordinary user message is not an envelope", () => {
    expect(parseTeammateMessage("You received a message from my boss")).toBeNull();
    expect(parseTeammateMessage("Please fix F-001.")).toBeNull();
  });
});
