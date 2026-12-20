import { AgentToolsMcpToolListReads } from "../../../../src/agent-tools/mcp/agent-tools-mcp-tool-list-reads.js";
import { assertAgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";
import { afterEach, expect, it, vi } from "vitest";
import fastify from "fastify";
import { Ajv } from "ajv";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { ToolConfig } from "autobyteus-ts/tools/tool-config.js";
import { DelegateTaskTool } from "../../../../src/agent-tools/task-delegation/delegate-task.js";
import { getTaskDelegationToolManifestEntry } from "../../../../src/agent-tools/task-delegation/task-delegation-tool-manifest.js";
import { TaskDelegationToolService, setProcessTaskDelegationToolService } from "../../../../src/agent-tools/task-delegation/task-delegation-tool-service.js";
import { TaskDelegationToolsMcpAdapterProvider } from "../../../../src/agent-tools/mcp/providers/task-delegation-tools-mcp-adapter-provider.js";
import { registerAgentToolsMcpRoutes } from "../../../../src/agent-tools/mcp/agent-tools-mcp-routes.js";
import { AgentToolMcpSessionRegistry } from "../../../../src/agent-tools/mcp/agent-tool-mcp-session-registry.js";
import { AgentToolMcpCatalog } from "../../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import { AgentToolsMcpMethodDispatcher } from "../../../../src/agent-tools/mcp/agent-tools-mcp-method-dispatcher.js";
import { AgentToolsMcpLocalAccessGate } from "../../../../src/agent-tools/mcp/agent-tools-mcp-local-access.js";
import { AgentToolsMcpSessionStreams } from "../../../../src/agent-tools/mcp/agent-tools-mcp-session-streams.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { buildRuntimeAgentToolExposure } from "../../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";

const name = "delegate_task";
const args = {
  recipient_address: "/team", description: "Review",
  runtime_model: {
    runtime: "claude_agent_sdk", model: "opus", settings: { effort: "high" },
    members: [{ name: "dev", runtime: "codex_app_server", model: "m", settings: { reasoning_effort: "high" } }],
  },
};
const checkSchema = (schema: object) => {
  expect(schema).toMatchObject({ properties: { runtime_model: { type: "object", properties: {
    settings: { type: "object" }, members: { items: { properties: { settings: { type: "object" } } } },
  } } } });
  expect(new Ajv().validate(schema, args)).toBe(true);
};
const runId = "delegate-sender";
const root = { rootSubjectKind: "agent", rootRunId: runId } as const;
const taskDelegation = {
  identity: { root, memberAddress: assertAgentTeamAddress("/manager"), agentRunId: runId },
  commands: {
    root, ownedTaskOf: () => null,
    delegationSource: async () => ({ delegated: false, message: "Reached delegation" } as const),
  },
} as const;
const service = new TaskDelegationToolService({
  delegation: { toNewRun: vi.fn(), toExistingRun: vi.fn() }, remote: { delegate: vi.fn() },
});

const observeParser = () => vi.spyOn(getTaskDelegationToolManifestEntry(name), "parseInput");
afterEach(() => { vi.restoreAllMocks(); });

it("preserves members[].settings through the native tool", async () => {
  const parse = observeParser();
  const release = setProcessTaskDelegationToolService(service);
  try {
    checkSchema(DelegateTaskTool.getArgumentSchema().toJsonSchema());
    const tool = new DelegateTaskTool(new ToolConfig({ taskDelegation }));
    expect(await tool.execute({}, args)).toContain("Reached delegation");
    expect(parse).toHaveBeenCalledWith(args);
  } finally { release(); }
});

it.each([RuntimeKind.CODEX_APP_SERVER, RuntimeKind.CLAUDE_AGENT_SDK])(
  "scripted %s lists, validates and calls with members[].settings over Agent Tools MCP",
  async runtimeKind => {
    const parse = observeParser();
    const app = fastify();
    const registry = new AgentToolMcpSessionRegistry();
    const toolListReads = new AgentToolsMcpToolListReads();
    const streams = new AgentToolsMcpSessionStreams();
    const catalog = new AgentToolMcpCatalog({ providers: [new TaskDelegationToolsMcpAdapterProvider(() => service)] });
    const client = new Client({ name: runtimeKind, version: "1.0.0" });
    try {
      await registerAgentToolsMcpRoutes(app, {
        registry, dispatcher: new AgentToolsMcpMethodDispatcher({ toolListReads, catalog }),
        localAccessGate: new AgentToolsMcpLocalAccessGate(), streams,
      });
      const { sessionId } = registry.activateSession({
        owner: { runId }, runtimeKind, executionContext: {},
        sender: { senderRunId: runId, senderName: "manager", runtimeKind, memberExecutionContext: { identity: taskDelegation.identity } as never },
        runtimeExposure: buildRuntimeAgentToolExposure([name]),
        enabledTools: [name], toolRoutes: { [name]: { kind: "static_adapter", toolName: name } },
        executionCapabilities: {
          kind: "collaboration_member", taskDelegation, applicationAgentTools: null,
          publishedArtifactPublisher: { publishManyForRun: vi.fn() },
        },
      });
      const url = await app.listen({ host: "127.0.0.1", port: 0 });
      await client.connect(new StreamableHTTPClientTransport(new URL(url + "/mcp/agent-tools/" + sessionId)));
      const listed = await client.listTools();
      checkSchema(listed.tools.find(tool => tool.name === name)!.inputSchema);
      const result = await client.callTool({ name, arguments: args });
      expect(result.structuredContent).toEqual({ delegated: false, message: "Reached delegation" });
      expect(parse).toHaveBeenCalledWith(args);
    } finally {
      await client.close();
      streams.closeAll();
      await app.close();
    }
  },
);
