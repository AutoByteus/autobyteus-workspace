import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { RuntimeMemoryEventAccumulator } from "../../../src/agent-memory/services/runtime-memory-event-accumulator.js";
import { ExternalRuntimeMemoryWriter } from "../../../src/agent-memory/store/external-runtime-memory-writer.js";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunEventType } from "../../../src/agent-execution/domain/agent-run-event.js";
import { buildTaskAssigneeWorkPacket } from "../../../src/agent-collaboration/execution/task/task-execution-input.js";
import { remoteOwnerUserMessage } from "../../../src/agent-collaboration/execution/remote/run-agent-access.js";
import { LocalMemoryRunViewProjectionProvider } from "../../../src/run-history/projection/providers/local-memory-run-view-projection-provider.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { buildAgentRunMessageSenderContext } from "../../../src/agent-communication/domain/agent-run-message-sender.js";
import { buildDirectAgentRunInputMessage } from "../../../src/agent-communication/services/global-agent-run-message-runtime-builders.js";

/**
 * autobyteus-677 S-3, S-5 on an external runtime (Claude Agent SDK; Codex and AGY record through the same accumulator):
 * a delegation's work packet is recorded once, as the "New task" notice the run publishes for it, never as a user
 * message; a peer owner's message is a user trace that names its node. Read back, the packet is a notice and the
 * peer's message a user message with `peerOwnerNode`. Real files, the real recorder, writer and projection provider.
 */
describe("who wrote a message, as an external runtime records it and a reload reads it", () => {
  let root: string;
  let runDir: string;
  let writer: ExternalRuntimeMemoryWriter;
  let accumulator: RuntimeMemoryEventAccumulator;
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "message-sender-recording-"));
    runDir = path.join(root, "agents", "run-1");
    fs.mkdirSync(runDir, { recursive: true });
    writer = new ExternalRuntimeMemoryWriter({ memoryDir: runDir });
    accumulator = new RuntimeMemoryEventAccumulator({ runId: "run-1", writer, toolTraceLifecycleGroups: writer.readToolTraceLifecycleGroups() });
  });
  afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

  const forward = (message: AgentInputUserMessage, turnId: string, acceptedAt: number) => accumulator.recordForwardedUserMessage({
    runId: "run-1", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, platformAgentRunId: "session-1", message,
    config: new AgentRunConfig({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, agentDefinitionId: "agent-def-1", llmModelIdentifier: "claude",
      autoExecuteTools: false, memoryDir: runDir }),
    result: { accepted: true, turnId }, acceptedAt: new Date(acceptedAt),
  });
  const records = () => fs.readdirSync(runDir).filter((name) => name.startsWith("raw_traces") && name.endsWith(".jsonl"))
    .flatMap((name) => fs.readFileSync(path.join(runDir, name), "utf8").split("\n").filter(Boolean))
    .map((line) => JSON.parse(line) as Record<string, unknown>);
  const conversation = async () => (await new LocalMemoryRunViewProjectionProvider(root).buildProjection({
    source: { runId: "run-1", runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, workspaceRootPath: "/w", memoryDir: runDir, platformRunId: "p" } as never,
  })).conversation;

  it("S-3: the packet records no user trace; its published notice is the one notice trace, from system.task_delegation, with its id", async () => {
    const packet = buildTaskAssigneeWorkPacket({ delegator: { agentRunId: "lead_run_1" }, delegatorAddress: "/lead", description: "Draft the plan.", referenceFiles: [] });
    forward(packet, "turn-1", 1_000);
    expect(records()).toEqual([]);
    accumulator.recordRunEvent({ eventType: AgentRunEventType.SYSTEM_TASK_NOTIFICATION, runId: "run-1", statusHint: null, occurredAt: 1_001,
      payload: { sender_id: "system.task_delegation", content: packet.content, message_id: packet.metadata.message_id, turn_id: "turn-1" } });
    expect(records().map((record) => [record.trace_type, record.sender_id, record.message_id, record.content]))
      .toEqual([["system_task_notification", "system.task_delegation", packet.metadata.message_id, packet.content]]);
    const entries = await conversation();
    expect(entries.filter((entry) => entry.role === "user")).toEqual([]);
    expect(JSON.stringify(entries)).toContain("system.task_delegation");
  });

  it("S-5: each peer owner's message is a user trace naming its own node; read back, each user message carries it", async () => {
    forward(remoteOwnerUserMessage({ kind: "post_message", content: "status?", messageId: "m-peer", dedupeKey: "d-peer" } as never,
      { nodeId: "node-studio", nodeName: "studio" } as never), "turn-1", 1_000);
    forward(remoteOwnerUserMessage({ kind: "post_message", content: "mine", messageId: "m-own", dedupeKey: "d-own" } as never,
      { nodeId: "node-x", nodeName: "x" } as never), "turn-2", 2_000);
    const [peer, other] = records();
    expect(peer).toMatchObject({ trace_type: "user", peer_owner_node: "studio", message_id: "m-peer" });
    expect(other).toMatchObject({ trace_type: "user", peer_owner_node: "x" });
    const users = (await conversation()).filter((entry) => entry.role === "user");
    expect(users.map((entry) => [entry.messageId, entry.peerOwnerNode ?? null])).toEqual([["m-peer", "studio"], ["m-own", "x"]]);
  });

  it("the person's own message has no peer_owner_node key, and reads back without one", async () => {
    const { AgentInputUserMessage: Message } = await import("autobyteus-ts/agent/message/agent-input-user-message.js");
    forward(new Message("my own words", undefined, null, { message_id: "m-1", dedupe_key: "d-1" }), "turn-1", 1_000);
    expect(records().every((record) => !("peer_owner_node" in record))).toBe(true);
    expect((await conversation()).filter((entry) => entry.role === "user").map((entry) => "peerOwnerNode" in entry)).toEqual([false]);
  });

  it("autobyteus-688 REQ-A5: an agent's direct message carries the one inter-agent origin, and its user trace keeps the sender's run", async () => {
    const message = buildDirectAgentRunInputMessage({
      sender: buildAgentRunMessageSenderContext({ senderRunId: "reviewer_run_7", senderName: "reviewer", runtimeKind: RuntimeKind.CODEX_APP_SERVER,
        memberExecutionContext: null }),
      targetAgentRunId: "run-1", content: "Please review section 2.", messageId: "m-direct",
    });
    expect(message.metadata.input_origin).toBe("inter_agent_delivery");
    forward(message, "turn-1", 1_000);
    expect(records()).toEqual([expect.objectContaining({ trace_type: "user", sender_id: "reviewer_run_7", message_id: "m-direct" })]);
    // Read back, it is the sender's delivery ("From <Sender>:"), not the person's own message (RD-004).
    expect((await conversation()).map((entry) => [entry.kind, entry.messageId, entry.senderAgentRunId ?? null]))
      .toEqual([["inter_agent_message", "m-direct", "reviewer_run_7"]]);
  });
});
