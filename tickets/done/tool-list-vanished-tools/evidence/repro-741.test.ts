import { buildDefaultAgentToolMcpAdapterProviders } from "../../../src/agent-tools/mcp/providers/default-agent-tool-mcp-adapter-providers.js";
import { describe, expect, it, vi } from "vitest";
import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import {
  buildRuntimeAgentToolExposure,
  resolveRuntimeAgentToolExposure,
} from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { SEARCH_MEMORY_TOOL_NAME } from "../../../src/agent-tools/memory/memory-tool-contract.js";
import { buildAgentRunMessageSenderContext } from "../../../src/agent-communication/domain/agent-run-message-sender.js";
import { SEND_MESSAGE_TO_TOOL_NAME } from "../../../src/agent-communication/services/send-message-to-tool-contract.js";
import { AgentToolMcpCatalog } from "../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import { AgentToolMcpSessionRegistry } from "../../../src/agent-tools/mcp/agent-tool-mcp-session-registry.js";
import { AgentToolMcpSessionService } from "../../../src/agent-tools/mcp/agent-tool-mcp-session-service.js";
import { AgentToolMcpToolExecutor } from "../../../src/agent-tools/mcp/agent-tool-mcp-tool-executor.js";
import { AgentToolsMcpSessionStreams } from "../../../src/agent-tools/mcp/agent-tools-mcp-session-streams.js";
import {
  toAgentToolMcpOperationResult,
  toAgentToolMcpToolResult,
  type AgentToolMcpToolAdapter,
} from "../../../src/agent-tools/mcp/agent-tool-mcp-adapter.js";
import {
  testMemberTaskCapability,
  testMemberExecutionContext,
} from "../../../fixtures/current-team-run-fixtures.js";
import type { ApplicationAgentToolCapability } from "../../../src/application-agent-tools/services/application-agent-tool-capability.js";
import type { ApplicationAgentToolRoute } from "../../../src/application-agent-tools/domain/application-agent-tool-route.js";
import { OFF_DISCOVERY } from "../../helpers/explicit-host-collaborators.js";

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
  getToolDefinition(name: string): ToolDefinition | undefined { return this.definitions.get(name); }
  createTool(name: string): BaseTool {
    const definition = this.definitions.get(name);
    if (!definition) throw new Error(`No definition for ${name}`);
    const tool = definition.customFactory!();
    tool.definition = definition;
    return tool;
  }
}


import { isSameRuntimeAgentToolExposure, resolveRuntimeAgentToolExposure } from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";

const dropletDefinition = () => new ToolDefinition(
  "droplet_ssh_health_check", "Health check", ToolOrigin.MCP, "MCP",
  () => new ParameterSchema(), () => null,
  { customFactory: () => new FakeConfiguredMcpTool(), metadata: { mcp_server_id: "ssh_remote" } },
);

describe("REPRO autobyteus-741: a run activated before its MCP tool is registered", () => {
  it("never gets the tool back, and a definition pass sees no change", () => {
    const registry = new AgentToolMcpSessionRegistry();
    const toolRegistry = new FakeToolRegistry();
    const catalog = new AgentToolMcpCatalog({ adapters: [buildSendMessageAdapter()], registry: toolRegistry as never });
    const service = buildService(registry, catalog);
    const definition = { toolNames: ["droplet_ssh_health_check", SEND_MESSAGE_TO_TOOL_NAME] };
    const exposure = resolveRuntimeAgentToolExposure(definition);
    // 08:05:53 restart-resume: the run's session is activated; the MCP task has not registered the tool yet.
    service.activateForRun({ owner: { runId: "run-r" }, sender: buildSender("run-r"), runtimeExposure: exposure });
    const atRestore = service.describeForRun("run-r").enabledTools;
    // ~1 s later the startup MCP task registers it.
    toolRegistry.register(dropletDefinition());
    const afterRegistration = service.describeForRun("run-r").enabledTools;
    // A definition pass: every backend compares requested names first.
    const samePass = isSameRuntimeAgentToolExposure(exposure, resolveRuntimeAgentToolExposure(definition));
    // What a re-resolution with the same exposure would give.
    const reResolved = service.replaceForRun({ runId: "run-r", runtimeExposure: exposure }).enabledTools;
    console.log(JSON.stringify({ atRestore, afterRegistration, definitionPassSeesSameExposure: samePass, reResolved }));
    expect(atRestore).not.toContain("droplet_ssh_health_check");
    expect(afterRegistration).not.toContain("droplet_ssh_health_check");
    expect(samePass).toBe(true);
    expect(reResolved).toContain("droplet_ssh_health_check");
  });
});
