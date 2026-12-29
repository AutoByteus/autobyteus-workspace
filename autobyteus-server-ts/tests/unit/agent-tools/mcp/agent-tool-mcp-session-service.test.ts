import { AgentToolsMcpToolListReads } from "../../../../src/agent-tools/mcp/agent-tools-mcp-tool-list-reads.js";
import { buildDefaultAgentToolMcpAdapterProviders } from "../../../../src/agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.js";
import { describe, expect, it, vi } from "vitest";
import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import {
  buildRuntimeAgentToolExposure,
  resolveRuntimeAgentToolExposure,
} from "../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { SEARCH_MEMORY_TOOL_NAME } from "../../../../src/agent-tools/memory/memory-tool-contract.js";
import { buildAgentRunMessageSenderContext } from "../../../../src/agent-communication/domain/agent-run-message-sender.js";
import { SEND_MESSAGE_TO_TOOL_NAME } from "../../../../src/agent-communication/services/send-message-to-tool-contract.js";
import { AgentToolMcpCatalog } from "../../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import { AgentToolMcpSessionRegistry } from "../../../../src/agent-tools/mcp/agent-tool-mcp-session-registry.js";
import { AgentToolMcpSessionService } from "../../../../src/agent-tools/mcp/agent-tool-mcp-session-service.js";
import { AgentToolMcpToolExecutor } from "../../../../src/agent-tools/mcp/agent-tool-mcp-tool-executor.js";
import { AgentToolsMcpSessionStreams } from "../../../../src/agent-tools/mcp/agent-tools-mcp-session-streams.js";
import {
  toAgentToolMcpOperationResult,
  toAgentToolMcpToolResult,
  type AgentToolMcpToolAdapter,
} from "../../../../src/agent-tools/mcp/agent-tool-mcp-adapter.js";
import {
  testMemberTaskCapability,
  testMemberExecutionContext,
} from "../../../fixtures/current-team-run-fixtures.js";
import type { ApplicationAgentToolCapability } from "../../../../src/application-agent-tools/services/application-agent-tool-capability.js";
import type { ApplicationAgentToolRoute } from "../../../../src/application-agent-tools/domain/application-agent-tool-route.js";
import { OFF_DISCOVERY } from "../../../helpers/explicit-host-collaborators.js";

const createPublisher = () => ({ publishManyForRun: vi.fn(async () => []) });

const buildSender = (runId = "run-1") => buildAgentRunMessageSenderContext({
  senderRunId: runId,
  senderName: runId,
});

const buildSendMessageAdapter = (
  dispatch: ReturnType<typeof vi.fn> = vi.fn(),
): AgentToolMcpToolAdapter => ({
  definition: {
    name: SEND_MESSAGE_TO_TOOL_NAME,
    description: "Send a message",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  isAvailable: () => true,
  execute: async ({ session, rawArguments }) =>
    toAgentToolMcpOperationResult(await dispatch({
      toolName: SEND_MESSAGE_TO_TOOL_NAME,
      rawArguments,
      sender: session.sender,
    })),
});

const buildService = (
  registry = new AgentToolMcpSessionRegistry(),
  catalog = new AgentToolMcpCatalog({ adapters: [buildSendMessageAdapter()] }),
  getLocalBaseUrl: () => string = () => "http://127.0.0.1:43124",
  applicationAgentTools: ApplicationAgentToolCapability | null = null,
  streams: AgentToolsMcpSessionStreams = new AgentToolsMcpSessionStreams(),
) => new AgentToolMcpSessionService({
  toolListReads: new AgentToolsMcpToolListReads(),
  registry,
  catalog,
  streams,
  getLocalBaseUrl,
  executionCapabilities: {
    publishedArtifactPublisher: createPublisher(),
    applicationAgentTools,
  },
});

class FakeConfiguredMcpTool extends BaseTool {
  static getDescription(): string { return "Fake configured MCP tool"; }
  static getArgumentSchema(): ParameterSchema | null { return null; }
  protected async _execute(): Promise<unknown> {
    return { content: [{ type: "text", text: "ok" }] };
  }
}

class FakeToolRegistry {
  private readonly definitions = new Map<string, ToolDefinition>();
  register(definition: ToolDefinition): void { this.definitions.set(definition.name, definition); }
  unregister(name: string): void { this.definitions.delete(name); }
  getToolDefinition(name: string): ToolDefinition | undefined { return this.definitions.get(name); }
  createTool(name: string): BaseTool {
    const definition = this.definitions.get(name);
    if (!definition) throw new Error(`No definition for ${name}`);
    const tool = definition.customFactory!();
    tool.definition = definition;
    return tool;
  }
}

const DROPLET_TOOL_NAME = "droplet_ssh_health_check";
const dropletToolDefinition = () => new ToolDefinition(
  DROPLET_TOOL_NAME, "Health check", ToolOrigin.MCP, "MCP",
  () => new ParameterSchema(), () => null,
  { customFactory: () => new FakeConfiguredMcpTool(), metadata: { mcp_server_id: "ssh_remote" } },
);

describe("AgentToolMcpSessionService.replaceForRun against the tools available now (autobyteus-741)", () => {
  const setup = async () => {
    const registry = new AgentToolMcpSessionRegistry();
    const toolRegistry = new FakeToolRegistry();
    const catalog = new AgentToolMcpCatalog({ adapters: [buildSendMessageAdapter()], registry: toolRegistry as never });
    const streams = new AgentToolsMcpSessionStreams();
    const notifyToolsChanged = vi.spyOn(streams, "notifyToolsChanged");
    const service = buildService(registry, catalog, undefined, null, streams);
    const exposure = await resolveRuntimeAgentToolExposure({ toolNames: [DROPLET_TOOL_NAME, SEND_MESSAGE_TO_TOOL_NAME] });
    // A restored run's session is activated before the startup load registers its configured MCP tool.
    const activation = service.activateForRun({ owner: { runId: "run-r" }, sender: buildSender("run-r"), runtimeExposure: exposure });
    return { registry, toolRegistry, service, notifyToolsChanged, exposure, activation };
  };

  it("gives a session activated before its configured MCP tool was registered that tool with the same exposure, once (AC-001, AC-007)", async () => {
    const { registry, toolRegistry, service, notifyToolsChanged, exposure, activation } = await setup();
    expect(service.describeForRun("run-r").enabledTools).not.toContain(DROPLET_TOOL_NAME);

    toolRegistry.register(dropletToolDefinition());
    const replaced = service.replaceForRun({ runId: "run-r", runtimeExposure: exposure });
    expect(replaced.enabledTools).toContain(DROPLET_TOOL_NAME);
    expect(registry.getSession(activation.sessionId)!.toolRoutes[DROPLET_TOOL_NAME]).toEqual({
      kind: "configured_mcp_tool", registeredToolName: DROPLET_TOOL_NAME, mcpServerId: "ssh_remote",
    });
    expect(notifyToolsChanged).toHaveBeenCalledOnce();

    // Nothing changed since: the record stays, and the streams hear nothing.
    const record = registry.getSession(activation.sessionId);
    const again = service.replaceForRun({ runId: "run-r", runtimeExposure: exposure });
    expect(again).toEqual(replaced);
    expect(registry.getSession(activation.sessionId)).toBe(record);
    expect(notifyToolsChanged).toHaveBeenCalledOnce();
  });

  it("drops a configured MCP tool that is no longer registered, and tells the streams (REQ-005)", async () => {
    const { toolRegistry, service, notifyToolsChanged, exposure } = await setup();
    toolRegistry.register(dropletToolDefinition());
    service.replaceForRun({ runId: "run-r", runtimeExposure: exposure });
    toolRegistry.unregister(DROPLET_TOOL_NAME);
    expect(service.replaceForRun({ runId: "run-r", runtimeExposure: exposure }).enabledTools).not.toContain(DROPLET_TOOL_NAME);
    expect(notifyToolsChanged).toHaveBeenCalledTimes(2);
  });

  it("compares application routes by identity and declaration fingerprint, not by the cloned object", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const resolveSelectedRoutes = vi.fn();
    const capability = { resolveSelectedRoutes, invoke: vi.fn(), close: vi.fn() } as unknown as ApplicationAgentToolCapability;
    const streams = new AgentToolsMcpSessionStreams();
    const notifyToolsChanged = vi.spyOn(streams, "notifyToolsChanged");
    const service = buildService(registry, new AgentToolMcpCatalog({ adapters: [] }), undefined, capability, streams);
    const route = (fingerprint: string, bindingId = "binding-1"): ApplicationAgentToolRoute => ({
      kind: "application_agent_tool",
      identity: { applicationId: "brief-studio", bindingId, producer: { kind: "agent", agentRunId: "run-app" } },
      declarationSnapshot: {
        declaration: { name: "get_brief_context", description: `Context ${fingerprint}`, inputSchema: { type: "object", properties: {} } },
        fingerprint,
      },
    }) as ApplicationAgentToolRoute;
    resolveSelectedRoutes.mockImplementation(() => new Map([["get_brief_context", route("v1")]]));
    const exposure = buildRuntimeAgentToolExposure(["get_brief_context"]);
    service.activateForRun({
      owner: { runId: "run-app" }, sender: buildSender("run-app"), runtimeExposure: exposure,
      executionContext: { applicationExecutionContext: {
        applicationId: "brief-studio", bindingId: "binding-1", producer: { agentRunId: "run-app", displayName: "Brief agent" },
      } },
    });

    service.replaceForRun({ runId: "run-app", runtimeExposure: exposure });
    expect(notifyToolsChanged).not.toHaveBeenCalled();
    resolveSelectedRoutes.mockImplementation(() => new Map([["get_brief_context", route("v2")]]));
    service.replaceForRun({ runId: "run-app", runtimeExposure: exposure });
    expect(notifyToolsChanged).toHaveBeenCalledOnce();
    resolveSelectedRoutes.mockImplementation(() => new Map([["get_brief_context", route("v2", "binding-2")]]));
    service.replaceForRun({ runId: "run-app", runtimeExposure: exposure });
    expect(notifyToolsChanged).toHaveBeenCalledTimes(2);
  });
});

describe("AgentToolMcpSessionService", () => {
  it("activates a deterministic headerless descriptor and active-only record", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const service = buildService(registry);
    const activation = service.activateForRun({
      owner: { runId: "  run-1  " },
      sender: buildSender(),
      runtimeExposure: buildRuntimeAgentToolExposure([SEND_MESSAGE_TO_TOOL_NAME]),
    });

    expect(activation).toMatchObject({
      kind: "active",
      sessionId: "agtrun_TmXT--itZTVoGwIbMHhbErbA4_iHiFmkFIs_WLiDXbA",
      descriptor: {
        name: "autobyteus_agent_tools",
        transport: "streamable_http",
        enabledTools: [SEND_MESSAGE_TO_TOOL_NAME],
      },
    });
    if (activation.kind !== "active") throw new Error("Expected active result.");
    expect(activation.descriptor.serverUrl).toBe(
      `http://127.0.0.1:43124/mcp/agent-tools/${activation.sessionId}`,
    );
    expect(activation.descriptor).not.toHaveProperty("headers");
    expect(registry.resolveSession(activation.sessionId)).toMatchObject({
      ok: true,
      session: { owner: { runId: "run-1" } },
    });
    expect(Object.isFrozen(activation)).toBe(true);
    expect(Object.isFrozen(activation.descriptor)).toBe(true);
    const resolved = registry.resolveSession(activation.sessionId);
    if (!resolved.ok) throw new Error("Expected active record.");
    expect(resolved.session.executionCapabilities.applicationAgentTools).toBeNull();
  });

  it("activates a session with an empty tool list", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const result = buildService(registry).activateForRun({
      owner: { runId: "run-empty" },
      sender: buildSender("run-empty"),
      runtimeExposure: buildRuntimeAgentToolExposure([]),
    });

    expect(result).toMatchObject({ kind: "active", descriptor: { enabledTools: [] } });
    expect(result.descriptor.serverUrl).toBe(
      `http://127.0.0.1:43124/mcp/agent-tools/${result.sessionId}`,
    );
    expect(registry.resolveSession(result.sessionId)).toMatchObject({
      ok: true,
      session: { enabledTools: [] },
    });
  });

  it("lists the platform-given search_memory for a definition that does not select it, once when it does (autobyteus-496 AC-001)", async () => {
    const registry = new AgentToolMcpSessionRegistry();
    // The production adapter set, as every MCP runtime's Agent Tools session uses it.
    const catalog = new AgentToolMcpCatalog({ providers: buildDefaultAgentToolMcpAdapterProviders({ peerDiscovery: OFF_DISCOVERY }) });
    const service = buildService(registry, catalog);
    const activate = async (runId: string, toolNames: string[]) => {
      const result = service.activateForRun({
        owner: { runId },
        sender: buildSender(runId),
        runtimeExposure: await resolveRuntimeAgentToolExposure({ toolNames }, null),
      });
      if (result.kind !== "active") throw new Error("Expected active result.");
      const session = registry.getSession(result.sessionId);
      if (!session) throw new Error("Expected an active session.");
      return { descriptor: result.descriptor, listed: catalog.listMcpToolsForSession(session, "2025-03-26").map((tool) => tool.name) };
    };

    const unselected = await activate("run-default", []);
    expect(unselected.descriptor.enabledTools).toEqual([SEARCH_MEMORY_TOOL_NAME]);
    expect(unselected.listed).toEqual([SEARCH_MEMORY_TOOL_NAME]);

    const selected = await activate("run-explicit", [SEARCH_MEMORY_TOOL_NAME, "publish_artifacts"]);
    expect(selected.listed.filter((name) => name === SEARCH_MEMORY_TOOL_NAME)).toHaveLength(1);
  });

  it("replaces a run's exposure as one new frozen record and notifies its streams", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const streams = new AgentToolsMcpSessionStreams();
    const notifyToolsChanged = vi.spyOn(streams, "notifyToolsChanged");
    const service = buildService(registry, undefined, undefined, null, streams);
    const activation = service.activateForRun({
      owner: { runId: "run-replace" },
      sender: buildSender("run-replace"),
      runtimeExposure: buildRuntimeAgentToolExposure([]),
    });
    const before = registry.getSession(activation.sessionId)!;
    expect(Object.isFrozen(before)).toBe(true);

    const added = service.replaceForRun({
      runId: "run-replace",
      runtimeExposure: buildRuntimeAgentToolExposure([SEND_MESSAGE_TO_TOOL_NAME]),
    });
    const after = registry.getSession(activation.sessionId)!;
    expect(added).toEqual({ ...activation.descriptor, enabledTools: [SEND_MESSAGE_TO_TOOL_NAME] });
    expect(Object.isFrozen(added)).toBe(true);
    expect(after).not.toBe(before);
    expect(Object.isFrozen(after)).toBe(true);
    expect(after.enabledTools).toEqual([SEND_MESSAGE_TO_TOOL_NAME]);
    expect(after.toolRoutes[SEND_MESSAGE_TO_TOOL_NAME]).toBeDefined();
    expect(after.runtimeExposure.sendMessageToEnabled).toBe(true);
    expect(after.sender).toBe(before.sender);
    expect(after.createdAt).toBe(before.createdAt);
    expect(before.enabledTools).toEqual([]);
    expect(notifyToolsChanged).toHaveBeenCalledWith(activation.sessionId);
    expect(service.describeForRun("run-replace")).toEqual(added);

    const removed = service.replaceForRun({
      runId: "run-replace",
      runtimeExposure: buildRuntimeAgentToolExposure([]),
    });
    expect(removed.enabledTools).toEqual([]);
    expect(registry.getSession(activation.sessionId)!.toolRoutes).toEqual({});
    expect(notifyToolsChanged).toHaveBeenCalledTimes(2);
  });

  it("refuses to replace or describe a run without a session", () => {
    const service = buildService();
    expect(() => service.describeForRun("run-missing")).toThrow("is not active");
    expect(() => service.replaceForRun({
      runId: "run-missing",
      runtimeExposure: buildRuntimeAgentToolExposure([]),
    })).toThrow("is not active");
  });

  it("fails before insertion when the owned local listener is not ready", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const service = buildService(registry, undefined, () => {
      throw new Error("local listener not ready");
    });
    expect(() => service.activateForRun({
      owner: { runId: "run-not-ready" },
      sender: buildSender("run-not-ready"),
      runtimeExposure: buildRuntimeAgentToolExposure([SEND_MESSAGE_TO_TOOL_NAME]),
    })).toThrow("local listener not ready");
    expect(registry.listSessions()).toEqual([]);
  });

  it("composes configured MCP routes into the active record", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const toolRegistry = new FakeToolRegistry();
    toolRegistry.register(new ToolDefinition(
      "db_query",
      "Query database",
      ToolOrigin.MCP,
      "MCP",
      () => new ParameterSchema(),
      () => null,
      {
        customFactory: () => new FakeConfiguredMcpTool(),
        metadata: { mcp_server_id: "sqlite" },
      },
    ));
    const catalog = new AgentToolMcpCatalog({
      adapters: [buildSendMessageAdapter()],
      registry: toolRegistry as never,
    });
    const result = buildService(registry, catalog).activateForRun({
      owner: { runId: "run-configured" },
      sender: buildSender("run-configured"),
      runtimeExposure: buildRuntimeAgentToolExposure([
        "db_query",
        SEND_MESSAGE_TO_TOOL_NAME,
      ]),
    });
    if (result.kind !== "active") throw new Error("Expected active result.");
    const resolved = registry.resolveSession(result.sessionId);
    if (!resolved.ok) throw new Error("Expected active record.");
    expect(resolved.session.configuredMcpToolSources).toEqual([
      { kind: "configured_mcp_tool", registeredToolName: "db_query", mcpServerId: "sqlite" },
    ]);
    expect(resolved.session.toolRoutes.db_query).toEqual({
      kind: "configured_mcp_tool",
      registeredToolName: "db_query",
      mcpServerId: "sqlite",
    });
  });

  it("builds exact Team-member capabilities and rejects mismatched ownership", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const taskCapability = testMemberTaskCapability("root-team");
    const memberExecutionContext = testMemberExecutionContext({
      rootTeamRunId: "root-team",
      memberAddress: "/researcher",
      agentRunId: "researcher-run",
      taskCapability,
    });
    const service = buildService(registry);
    const result = service.activateForRun({
      owner: { runId: "researcher-run", collaborationIdentity: memberExecutionContext.identity },
      sender: buildAgentRunMessageSenderContext({
        senderRunId: "researcher-run",
        memberExecutionContext,
      }),
      runtimeExposure: buildRuntimeAgentToolExposure([SEND_MESSAGE_TO_TOOL_NAME]),
    });
    if (result.kind !== "active") throw new Error("Expected active result.");
    const resolved = registry.resolveSession(result.sessionId);
    if (!resolved.ok || resolved.session.executionCapabilities.kind !== "collaboration_member") {
      throw new Error("Expected Team-member capabilities.");
    }
    expect(resolved.session.executionCapabilities.taskDelegation.commands).toBe(memberExecutionContext.tasks);
    expect(resolved.session.executionCapabilities.applicationAgentTools).toBeNull();

    expect(() => service.activateForRun({
      owner: { runId: "other-run", collaborationIdentity: memberExecutionContext.identity },
      sender: buildAgentRunMessageSenderContext({
        senderRunId: "researcher-run",
        memberExecutionContext,
      }),
      runtimeExposure: buildRuntimeAgentToolExposure([SEND_MESSAGE_TO_TOOL_NAME]),
    })).toThrow("does not match");
  });

  it("rematerializes current application routes at the same deterministic URL after stop", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const resolveSelectedRoutes = vi.fn();
    const capability = {
      resolveSelectedRoutes,
      invoke: vi.fn(),
      close: vi.fn(),
    } as unknown as ApplicationAgentToolCapability;
    const catalog = new AgentToolMcpCatalog({ adapters: [] });
    const service = buildService(
      registry,
      catalog,
      () => "http://127.0.0.1:43124",
      capability,
    );
    const route = (fingerprint: string): ApplicationAgentToolRoute => Object.freeze({
      kind: "application_agent_tool",
      identity: Object.freeze({
        applicationId: "brief-studio",
        bindingId: "binding-1",
        producer: Object.freeze({ kind: "agent", agentRunId: "run-app" }),
      }),
      declarationSnapshot: Object.freeze({
        declaration: Object.freeze({
          name: "get_brief_context",
          description: `Context ${fingerprint}`,
          inputSchema: Object.freeze({ type: "object", properties: Object.freeze({}) }),
        }),
        fingerprint,
      }),
    }) as ApplicationAgentToolRoute;
    resolveSelectedRoutes.mockReturnValueOnce(new Map([
      ["get_brief_context", route("v1")],
    ]));
    const activationInput = {
      owner: { runId: "run-app" },
      sender: buildSender("run-app"),
      runtimeExposure: buildRuntimeAgentToolExposure(["get_brief_context"]),
      executionContext: {
        applicationExecutionContext: {
          applicationId: "brief-studio",
          bindingId: "binding-1",
          producer: { agentRunId: "run-app", displayName: "Brief agent" },
        },
      },
    };

    const first = service.activateForRun(activationInput);
    if (first.kind !== "active") throw new Error("Expected active result.");
    const firstRecord = registry.resolveSession(first.sessionId);
    if (!firstRecord.ok) throw new Error("Expected active record.");
    expect(firstRecord.session.executionCapabilities.applicationAgentTools).toBe(capability);
    expect(firstRecord.session.toolRoutes.get_brief_context).toMatchObject({
      declarationSnapshot: { fingerprint: "v1" },
    });
    expect(Object.isFrozen(firstRecord.session.toolRoutes)).toBe(true);
    expect(registry.deactivateSession(first.sessionId)).toBe(true);

    resolveSelectedRoutes.mockReturnValueOnce(new Map([
      ["get_brief_context", route("v2")],
    ]));
    const restored = service.activateForRun(activationInput);
    if (restored.kind !== "active") throw new Error("Expected active result.");
    const restoredRecord = registry.resolveSession(restored.sessionId);
    if (!restoredRecord.ok) throw new Error("Expected restored record.");
    expect(restored.descriptor.serverUrl).toBe(first.descriptor.serverUrl);
    expect(restoredRecord.session).not.toBe(firstRecord.session);
    expect(restoredRecord.session.toolRoutes.get_brief_context).toMatchObject({
      declarationSnapshot: { fingerprint: "v2" },
    });
    expect(resolveSelectedRoutes).toHaveBeenCalledTimes(2);
  });
});

describe("AgentToolMcpToolExecutor", () => {
  it("dispatches with current live sender context and emits observer events", async () => {
    const dispatch = vi.fn(async () => ({ accepted: true, code: "DELIVERED", message: "Delivered." }));
    const starts = vi.fn();
    const completes = vi.fn();
    const registry = new AgentToolMcpSessionRegistry();
    const session = registry.activateSession({
      owner: { runId: "run-executor" },
      sender: buildSender("run-executor"),
      runtimeExposure: buildRuntimeAgentToolExposure([SEND_MESSAGE_TO_TOOL_NAME]),
      executionCapabilities: {
        kind: "agent",
        publishedArtifactPublisher: createPublisher(),
        applicationAgentTools: null,
      },
      enabledTools: [SEND_MESSAGE_TO_TOOL_NAME],
      toolRoutes: {
        [SEND_MESSAGE_TO_TOOL_NAME]: {
          kind: "static_adapter",
          toolName: SEND_MESSAGE_TO_TOOL_NAME,
        },
      },
      toolExecutionObserver: { onToolStart: starts, onToolComplete: completes },
    });
    const executor = new AgentToolMcpToolExecutor({
      catalog: new AgentToolMcpCatalog({ adapters: [buildSendMessageAdapter(dispatch)] }),
    });

    await executor.executeAgentToolMcpCall({
      session,
      toolName: SEND_MESSAGE_TO_TOOL_NAME,
      rawArguments: { content: "hello" },
    });
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ sender: session.sender }));
    expect(starts).toHaveBeenCalledWith(expect.objectContaining({
      sessionId: session.sessionId,
      senderRunId: "run-executor",
    }));
    expect(completes).toHaveBeenCalledWith(expect.objectContaining({ accepted: true }));
  });

  it("reports raw MCP semantic errors as rejected observer completions", async () => {
    const completes = vi.fn();
    const adapter: AgentToolMcpToolAdapter = {
      definition: {
        name: "db_query",
        description: "Query database",
        inputSchema: { type: "object", properties: {}, required: [] },
      },
      isAvailable: () => true,
      execute: async () => toAgentToolMcpToolResult({
        content: [{ type: "text", text: "failed" }],
        isError: true,
      }),
    };
    const registry = new AgentToolMcpSessionRegistry();
    const session = registry.activateSession({
      owner: { runId: "run-error" },
      sender: buildSender("run-error"),
      runtimeExposure: buildRuntimeAgentToolExposure(["db_query"]),
      executionCapabilities: {
        kind: "agent",
        publishedArtifactPublisher: createPublisher(),
        applicationAgentTools: null,
      },
      enabledTools: ["db_query"],
      toolRoutes: { db_query: { kind: "static_adapter", toolName: "db_query" } },
      toolExecutionObserver: { onToolComplete: completes },
    });
    await new AgentToolMcpToolExecutor({
      catalog: new AgentToolMcpCatalog({ adapters: [adapter] }),
    }).executeAgentToolMcpCall({ session, toolName: "db_query", rawArguments: {} });
    expect(completes).toHaveBeenCalledWith(expect.objectContaining({ accepted: false }));
  });
});
