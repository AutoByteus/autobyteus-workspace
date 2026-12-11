import { beforeEach, describe, expect, it, vi } from "vitest";
import { CollaborationContractError } from "../../../../src/agent-collaboration/domain/collaboration-contract-error.js";
import { buildAgentRunMessageSenderContext } from "../../../../src/agent-communication/domain/agent-run-message-sender.js";
import type { GlobalAgentRunMessageRouter } from "../../../../src/agent-communication/services/global-agent-run-message-router.js";
import { SendMessageToDispatcher } from "../../../../src/agent-communication/services/send-message-to-dispatcher.js";
import type { InterAgentMessageDeliveryIntent } from "../../../../src/agent-team-execution/domain/inter-agent-message-delivery.js";
import { SEND_MESSAGE_TO_FIELD_DESCRIPTIONS, SEND_MESSAGE_TO_TOOL_DESCRIPTION } from "../../../../src/agent-communication/services/send-message-to-tool-contract.js";
import { AutoByteusSendMessageToTool, createBoundAutoByteusSendMessageToTool } from "../../../../src/agent-tools/agent-communication/send-message-to.js";
import { SendMessageToMcpAdapterProvider } from "../../../../src/agent-tools/mcp/providers/send-message-to-mcp-adapter-provider.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { testMemberExecutionContext } from "../../../fixtures/current-team-run-fixtures.js";

const parseEnvelope = (value: string) => JSON.parse(value) as {
  accepted: boolean;
  code: string;
  message: string;
  target_agent_run_id: string | null;
};

const createMemberExecutionContext = (
  deliverInterAgentMessage: (request: InterAgentMessageDeliveryIntent) => Promise<{
    accepted: boolean;
    code?: string;
    message?: string;
    agentRunId?: string;
  }>,
) => testMemberExecutionContext({
  rootTeamRunId: "team-run-1",
  memberAddress: "/professor",
  agentRunId: "run-professor",
  deliverInterAgentMessage,
});

const createDispatcher = (globalResult = {
  accepted: true,
  code: "DIRECT_DELIVERED",
  message: "Delivered globally.",
  agentRunId: "active-target-run",
}) => {
  const globalRouter = {
    deliver: vi.fn(async () => globalResult),
  } as unknown as GlobalAgentRunMessageRouter;
  return {
    globalRouter,
    dispatcher: new SendMessageToDispatcher({ tree: { collaborationTreeOf: () => ({ resolve: async () => null }) } as never, globalRouter }),
  };
};

describe("AutoByteus server-owned send_message_to", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("projects work/result/blocker guidance through native and MCP tool contracts without changing fields", () => {
    const { dispatcher } = createDispatcher();
    const adapter = new SendMessageToMcpAdapterProvider(() => (dispatcher)).getAdapters()[0]!;
    expect(AutoByteusSendMessageToTool.getDescription()).toBe(SEND_MESSAGE_TO_TOOL_DESCRIPTION);
    expect(adapter.definition.description).toBe(SEND_MESSAGE_TO_TOOL_DESCRIPTION);
    expect(adapter.definition.description).toContain("self-contained request, result, question or blocker");
    const schema = AutoByteusSendMessageToTool.getArgumentSchema();
    expect(adapter.definition.inputSchema).toEqual(schema);
    expect(schema.parameters.map(({ name, required }) => ({ name, required }))).toEqual([
      { name: "recipient_address", required: false },
      { name: "target_agent_run_id", required: false },
      { name: "node", required: false },
      { name: "content", required: true },
      { name: "message_type", required: false },
      { name: "reference_files", required: false },
    ]);
    expect(schema.parameters.find(({ name }) => name === "content")?.description).toBe(SEND_MESSAGE_TO_FIELD_DESCRIPTIONS.content);
    expect(SEND_MESSAGE_TO_FIELD_DESCRIPTIONS.content).toContain("Self-contained work request, result, or specific blocker");
    expect(SEND_MESSAGE_TO_FIELD_DESCRIPTIONS.content).not.toContain("email body");
  });

  it("gives reference_files' example as a JSON list (autobyteus-88 AC-006)", () => {
    const description = AutoByteusSendMessageToTool.getArgumentSchema().parameters
      .find(({ name }) => name === "reference_files")?.description ?? "";
    expect(description).toContain('Example: ["/Users/me/project/implementation-handoff.md", "/Users/me/project/test.log"].');
    expect(description).not.toContain("['");
    // The example is a JSON array: what the model is shown parses as the value it must send.
    const example = /Example: (\[.*?\])\./.exec(description)?.[1] ?? "";
    expect(JSON.parse(example)).toEqual(["/Users/me/project/implementation-handoff.md", "/Users/me/project/test.log"]);
  });

  it("routes a hierarchical recipient_address through Team delivery and returns canonical JSON", async () => {
    const deliverInterAgentMessage = vi.fn(async () => ({
      accepted: true,
      agentRunId: "run-research-lead",
    }));
    const memberExecutionContext = createMemberExecutionContext(deliverInterAgentMessage);
    const { dispatcher, globalRouter } = createDispatcher();
    const tool = createBoundAutoByteusSendMessageToTool(
      buildAgentRunMessageSenderContext({
        senderRunId: memberExecutionContext.identity.agentRunId,
        senderName: "professor",
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext,
      }),
      dispatcher,
    );

    const result = parseEnvelope(await tool.execute({}, {
      recipient_address: "/research_team/research_lead",
      content: "Please review this handoff.",
      message_type: "handoff",
    }));

    expect(result).toEqual({
      accepted: true,
      code: "DELIVERED",
      message: "Delivered message to /research_team/research_lead.",
      target_agent_run_id: "run-research-lead",
    });
    expect(globalRouter.deliver).not.toHaveBeenCalled();
    expect(deliverInterAgentMessage).toHaveBeenCalledWith({
      recipientAddress: "/research_team/research_lead",
      content: "Please review this handoff.",
      messageType: "handoff",
      referenceFiles: [],
    });
  });

  describe("autobyteus-461 contract §2.3: after the sender's own run misses", () => {
    const notFound = () => { throw new CollaborationContractError("COLLABORATION_TARGET_NOT_FOUND", "No agent or agent team you can talk with has the address /x."); };
    const toolWith = (resolve: (identity: unknown, address: string) => Promise<string | null>) => {
      const memberExecutionContext = createMemberExecutionContext(vi.fn(async () => notFound()));
      const globalRouter = { deliver: vi.fn(async () => ({ accepted: true, code: "DELIVERED", message: "Delivered message to /project_task_manager.", agentRunId: "manager" })) };
      // The sender's collaboration tree resolves beyond its own run (SR-060).
      const map = { resolve: vi.fn((address: string) => resolve(undefined, address)) };
      const collaborationTreeOf = vi.fn(() => map);
      const dispatcher = new SendMessageToDispatcher({ globalRouter: globalRouter as unknown as GlobalAgentRunMessageRouter, tree: { collaborationTreeOf } as never });
      const tool = createBoundAutoByteusSendMessageToTool(buildAgentRunMessageSenderContext({ senderRunId: "run-professor", senderName: "professor",
        runtimeKind: RuntimeKind.AUTOBYTEUS, memberExecutionContext }), dispatcher);
      return { tool, globalRouter, map, collaborationTreeOf, memberExecutionContext };
    };

    it("B-1: step 2 finds the assigner's agent; the message goes between the two runs, shown as the address written", async () => {
      const h = toolWith(async () => "manager");
      const result = parseEnvelope(await h.tool.execute({}, { recipient_address: "/project_task_manager", content: "Done." }));
      expect(result).toEqual({ accepted: true, code: "DELIVERED", message: "Delivered message to /project_task_manager.", target_agent_run_id: "manager" });
      expect(h.collaborationTreeOf).toHaveBeenCalledWith(h.memberExecutionContext.identity.root);
      expect(h.map.resolve).toHaveBeenCalledWith("/project_task_manager");
      expect(h.globalRouter.deliver).toHaveBeenCalledWith(expect.objectContaining({ targetAgentRunId: "manager", content: "Done.", shownAs: "/project_task_manager" }));
    });

    it("A-6: the correction is the refusal the agent reads", async () => {
      const h = toolWith(async () => { throw new CollaborationContractError("COLLABORATION_TARGET_NOT_FOUND", "/team/x is no longer an address: your team is addressed from its own root. Use /x."); });
      expect(parseEnvelope(await h.tool.execute({}, { recipient_address: "/team/x", content: "Hi" }))).toMatchObject({
        accepted: false, code: "COLLABORATION_TARGET_NOT_FOUND", message: "/team/x is no longer an address: your team is addressed from its own root. Use /x." });
      expect(h.globalRouter.deliver).not.toHaveBeenCalled();
    });

    it("C-4: not found there either (or a run that works on no Task): the root's refusal stands", async () => {
      const h = toolWith(async () => null);
      expect(parseEnvelope(await h.tool.execute({}, { recipient_address: "/x", content: "Hi" }))).toMatchObject({
        accepted: false, code: "COLLABORATION_TARGET_NOT_FOUND", message: "No agent or agent team you can talk with has the address /x." });
      expect(h.globalRouter.deliver).not.toHaveBeenCalled();
    });
  });

  it("preserves exact-run operation codes unchanged in the public envelope", async () => {
    const { dispatcher, globalRouter } = createDispatcher({
      accepted: true,
      code: "DIRECT_MESSAGE_DELIVERED",
      message: "Delivered globally.",
      agentRunId: "active-target-run",
    });
    const tool = createBoundAutoByteusSendMessageToTool(
      buildAgentRunMessageSenderContext({
        senderRunId: "standalone-sender",
        senderName: "Standalone Sender",
        runtimeKind: RuntimeKind.AUTOBYTEUS,
      }),
      dispatcher,
    );

    const result = parseEnvelope(await tool.execute({}, {
      target_agent_run_id: "active-target-run",
      content: "Direct message body.",
      message_type: "direct_note",
      reference_files: ["/tmp/direct-note.md"],
    }));

    expect(result).toEqual({
      accepted: true,
      code: "DIRECT_MESSAGE_DELIVERED",
      message: "Delivered globally.",
      target_agent_run_id: "active-target-run",
    });
    expect(globalRouter.deliver).toHaveBeenCalledWith(expect.objectContaining({
      sender: expect.objectContaining({ senderRunId: "standalone-sender" }),
      targetAgentRunId: "active-target-run",
      content: "Direct message body.",
      messageType: "direct_note",
      referenceFiles: ["/tmp/direct-note.md"],
    }));
  });

  it("accepts reference_files written as JSON text through the MCP adapter, and still refuses other text (autobyteus-88)", async () => {
    const { dispatcher, globalRouter } = createDispatcher();
    const sender = buildAgentRunMessageSenderContext({
      senderRunId: "standalone-sender",
      senderName: "Standalone Sender",
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    });
    const adapter = new SendMessageToMcpAdapterProvider(() => (dispatcher)).getAdapters()[0]!;
    const send = async (referenceFiles: unknown) => {
      const projected = await adapter.execute({
        session: { sender } as never,
        rawArguments: { target_agent_run_id: "active-target-run", content: "Direct message body.", reference_files: referenceFiles },
      });
      if (projected.kind !== "mcp_tool_result") throw new Error("Expected MCP tool result.");
      return projected.result;
    };

    expect((await send(JSON.stringify(["/tmp/direct-note.md"]))).isError).toBeUndefined();
    expect(globalRouter.deliver).toHaveBeenCalledTimes(1);
    expect(globalRouter.deliver).toHaveBeenCalledWith(expect.objectContaining({ referenceFiles: ["/tmp/direct-note.md"] }));

    // Text that is not JSON of a list is refused as before, and nothing is sent.
    expect((await send("/tmp/direct-note.md")).isError).toBe(true);
    expect((await send("")).isError).toBe(true);
    expect(globalRouter.deliver).toHaveBeenCalledTimes(1);
  });

  it("exposes a typed Team placement rejection without provider rewording", async () => {
    const memberExecutionContext = createMemberExecutionContext(async () => {
      throw new CollaborationContractError(
        "COLLABORATION_TARGET_NOT_FOUND",
        "Collaboration target '/missing' was not found.",
      );
    });
    const { dispatcher } = createDispatcher();
    const tool = createBoundAutoByteusSendMessageToTool(
      buildAgentRunMessageSenderContext({
        senderRunId: memberExecutionContext.identity.agentRunId,
        senderName: "professor",
        runtimeKind: RuntimeKind.AUTOBYTEUS,
        memberExecutionContext,
      }),
      dispatcher,
    );

    expect(parseEnvelope(await tool.execute({}, {
      recipient_address: "/missing",
      content: "Team-only delivery.",
    }))).toEqual({
      accepted: false,
      code: "COLLABORATION_TARGET_NOT_FOUND",
      message: "Collaboration target '/missing' was not found.",
    });
  });

  it("rejects recipient_address for a non-Team sender with all envelope fields", async () => {
    const { dispatcher } = createDispatcher();
    const tool = createBoundAutoByteusSendMessageToTool(
      buildAgentRunMessageSenderContext({
        senderRunId: "standalone-sender",
        senderName: "Standalone Sender",
        runtimeKind: RuntimeKind.AUTOBYTEUS,
      }),
      dispatcher,
    );

    expect(parseEnvelope(await tool.execute({}, {
      recipient_address: "./writer",
      content: "Team-only delivery.",
    }))).toMatchObject({
      accepted: false,
      code: "COLLABORATION_CONTEXT_REQUIRED",
    });
  });

  it.each([
    {
      label: "accepted",
      result: {
        accepted: true,
        code: "DELIVERED",
        message: "Delivered through Team routing.",
        agentRunId: "run-writer",
      },
      isError: undefined,
    },
    {
      label: "rejected",
      result: { accepted: false, code: "COLLABORATION_TARGET_NOT_FOUND", message: "Target was not found." },
      isError: true,
    },
  ])("keeps AutoByteus and MCP $label envelopes byte-for-byte equivalent", async ({ result, isError }) => {
    const deliverInterAgentMessage = vi.fn(async () => result);
    const memberExecutionContext = createMemberExecutionContext(deliverInterAgentMessage);
    const sender = buildAgentRunMessageSenderContext({
      senderRunId: memberExecutionContext.identity.agentRunId,
      senderName: "professor",
      runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      memberExecutionContext,
    });
    const { dispatcher } = createDispatcher();
    const input = { recipient_address: "/writer", content: "Provider parity." };
    const nativeTool = createBoundAutoByteusSendMessageToTool(sender, dispatcher);
    const nativeText = await nativeTool.execute({}, input);
    const adapter = new SendMessageToMcpAdapterProvider(() => (dispatcher)).getAdapters()[0]!;

    const projected = await adapter.execute({
      session: { sender } as never,
      rawArguments: input,
    });
    expect(projected.kind).toBe("mcp_tool_result");
    if (projected.kind !== "mcp_tool_result") throw new Error("Expected MCP tool result.");
    expect(projected.result.content).toEqual([{ type: "text", text: nativeText }]);
    expect(projected.result.structuredContent).toEqual(JSON.parse(nativeText));
    expect(projected.result.isError).toBe(isError);
  });
  it("an invalid recipient_address is refused with a next step (by ID, not by name), natively and over MCP (SR-003 F-3b)", async () => {
    const memberExecutionContext = createMemberExecutionContext(vi.fn());
    const sender = buildAgentRunMessageSenderContext({
      senderRunId: memberExecutionContext.identity.agentRunId,
      senderName: "professor",
      runtimeKind: RuntimeKind.AUTOBYTEUS,
      memberExecutionContext,
    });
    const { dispatcher } = createDispatcher();
    const input = { recipient_address: "research_lead", content: "Done." };
    const expected = {
      accepted: false,
      code: "COLLABORATION_ADDRESS_INVALID",
      message: "'research_lead' is not a valid address (a canonical rooted value beginning with '/' is required). An address is exact and begins with '/', for example /team/agent. To answer a message or report your task result, use send_message_to with target_agent_run_id set to the sender run id.",
    };
    const nativeText = await createBoundAutoByteusSendMessageToTool(sender, dispatcher).execute({}, input);
    expect(parseEnvelope(nativeText)).toEqual(expected);
    const adapter = new SendMessageToMcpAdapterProvider(() => (dispatcher)).getAdapters()[0]!;
    const projected = await adapter.execute({ session: { sender } as never, rawArguments: input });
    if (projected.kind !== "mcp_tool_result") throw new Error("Expected MCP tool result.");
    expect(projected.result.structuredContent).toEqual(expected);
  });
});
