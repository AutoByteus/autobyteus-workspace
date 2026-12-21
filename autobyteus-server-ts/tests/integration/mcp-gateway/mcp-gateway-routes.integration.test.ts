import fs from "node:fs/promises";
import path from "node:path";
import fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { BaseTool } from "autobyteus-ts/tools/base-tool.js";
import { McpConfigService } from "autobyteus-ts/tools/mcp/config-service.js";
import { McpServerInstanceManager } from "autobyteus-ts/tools/mcp/server-instance-manager.js";
import { StdioMcpServerConfig } from "autobyteus-ts/tools/mcp/types.js";
import { McpToolRegistrar } from "autobyteus-ts/tools/mcp/tool-registrar.js";
import { defaultToolRegistry } from "autobyteus-ts/tools/registry/tool-registry.js";
import { ToolDefinition } from "autobyteus-ts/tools/registry/tool-definition.js";
import { ToolOrigin } from "autobyteus-ts/tools/tool-origin.js";
import { ParameterSchema } from "autobyteus-ts/utils/parameter-schema.js";
import { registerMcpGatewayRoutes } from "../../../src/api/mcp/mcp-gateway-routes.js";
import { McpGatewayAccessGate } from "../../../src/mcp-gateway/mcp-gateway-access.js";

/** The gateway's checks after its origin rule: admission (here: this computer and `203.0.113.0/24`), then its token. */
const GATEWAY_TOKEN = "mcpg_integration_token";
const gatewayAccess = (token = GATEWAY_TOKEN) => new McpGatewayAccessGate(
  { admits: async ({ clientAddress }) => clientAddress === "127.0.0.1" || String(clientAddress).startsWith("203.0.113.") },
  { getToken: async () => ({ token, source: "node" as const }) },
);
const withToken = { requestInit: { headers: { authorization: `Bearer ${GATEWAY_TOKEN}` } } };
import { McpGatewayMethodDispatcher } from "../../../src/mcp-gateway/mcp-gateway-method-dispatcher.js";
import { McpGatewayToolCatalog } from "../../../src/mcp-gateway/mcp-gateway-tool-catalog.js";
import { MCP_GATEWAY_EXECUTION_SCOPE_ID } from "../../../src/mcp-gateway/mcp-gateway-scope.js";
import { McpGatewayToolExecutor } from "../../../src/mcp-gateway/mcp-gateway-tool-executor.js";

type CallRecord = {
  agentId: string | null;
  args: Record<string, unknown>;
};

type HttpExchange = { rpcMethod: string | null; status: number };

/** A test-owned fetch for the SDK transport that records each POST's JSON-RPC method and HTTP status. */
const recordingFetch = (exchanges: HttpExchange[]): typeof fetch => async (input, init) => {
  const response = await fetch(input, init);
  if (init?.method === "POST" && typeof init.body === "string") {
    const body = JSON.parse(init.body) as { method?: unknown };
    exchanges.push({ rpcMethod: typeof body.method === "string" ? body.method : null, status: response.status });
  }
  return response;
};

class FakeMcpTool extends BaseTool<unknown, Record<string, unknown>, unknown> {
  constructor(private readonly calls: CallRecord[]) {
    super();
  }
  static getDescription(): string { return "Fake MCP tool"; }
  static getArgumentSchema(): ParameterSchema | null { return new ParameterSchema(); }
  protected async _execute(context: unknown, args: Record<string, unknown> = {}): Promise<unknown> {
    this.calls.push({
      agentId: typeof (context as { agentId?: unknown })?.agentId === "string"
        ? (context as { agentId: string }).agentId
        : null,
      args,
    });
    return {
      content: [{ type: "text", text: `rows for ${String(args.sql ?? "")}` }],
      structuredContent: { ok: true },
      _meta: { remoteToolName: "query" },
    };
  }
}

class BlockedLocalTool extends BaseTool {
  static getDescription(): string { return "Internal local tool"; }
  static getArgumentSchema(): ParameterSchema | null { return new ParameterSchema(); }
  protected async _execute(): Promise<unknown> {
    throw new Error("Local tool executor must not be reached by MCP gateway.");
  }
}

class FakeToolRegistry {
  private readonly definitions = new Map<string, ToolDefinition>();
  register(definition: ToolDefinition): void { this.definitions.set(definition.name, definition); }
  listTools(): ToolDefinition[] { return Array.from(this.definitions.values()); }
  getToolDefinition(name: string): ToolDefinition | undefined { return this.definitions.get(name); }
  createTool(name: string): BaseTool {
    const definition = this.definitions.get(name);
    if (!definition) {
      throw new Error(`No definition for ${name}`);
    }
    const tool = definition.customFactory!();
    tool.definition = definition;
    return tool;
  }
}

const buildMcpDefinition = (name: string, serverId: string, calls: CallRecord[]) => new ToolDefinition(
  name,
  `Description for ${name}`,
  ToolOrigin.MCP,
  "MCP",
  () => new ParameterSchema(),
  () => null,
  { customFactory: () => new FakeMcpTool(calls), metadata: { mcp_server_id: serverId } },
);

const buildLocalDefinition = (name: string) => new ToolDefinition(
  name,
  `Description for ${name}`,
  ToolOrigin.LOCAL,
  "Local",
  () => new ParameterSchema(),
  () => null,
  { customFactory: () => new BlockedLocalTool() },
);

describe("MCP gateway route", () => {
  it("delegates calls through an actual configured stdio MCP server", async () => {
    await resetDefaultMcpState();
    const fixtureDir = await fs.mkdtemp(path.join(process.cwd(), "tests", ".tmp", "gateway-stdio-mcp-"));
    const fixtureScript = path.join(fixtureDir, "server.mjs");
    await fs.writeFile(fixtureScript, `
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";

const server = new McpServer({ name: "gateway-real-stdio-fixture", version: "0.0.1" });
server.registerTool(
  "echo",
  {
    description: "Echoes through a real configured stdio MCP server.",
    inputSchema: z.object({ message: z.string() }),
  },
  async ({ message }) => ({
    content: [{ type: "text", text: \`remote:\${message}\` }],
    structuredContent: { echoed: message },
  }),
);

await server.connect(new StdioServerTransport());
`, "utf8");

    const registrar = McpToolRegistrar.getInstance();
    await registrar.registerServer(new StdioMcpServerConfig({
      server_id: "gateway-real-stdio-fixture",
      command: "node",
      args: [fixtureScript],
      cwd: process.cwd(),
      enabled: true,
      tool_name_prefix: "real",
    }));
    defaultToolRegistry.registerTool(buildLocalDefinition("send_message_to"));
    defaultToolRegistry.registerTool(buildLocalDefinition("publish_artifacts"));

    const app = fastify();
    await registerMcpGatewayRoutes(app, { accessGate: gatewayAccess() });
    await app.ready();
    await app.listen({ host: "127.0.0.1", port: 0 });
    const gatewayAddress = app.server.address();
    if (!gatewayAddress || typeof gatewayAddress === "string") {
      throw new Error("Expected gateway app to listen on a loopback TCP port.");
    }

    const sdkClient = new Client({ name: "autobyteus-mcp-gateway-real-http-probe", version: "0.0.1" });
    const gatewayTransport = new StreamableHTTPClientTransport(
      new URL(`http://127.0.0.1:${gatewayAddress.port}/mcp/gateway`),
      withToken,
    );

    try {
      await sdkClient.connect(gatewayTransport);
      const tools = await sdkClient.listTools();
      expect(tools.tools.map((tool) => tool.name)).toEqual(["real_echo"]);
      expect(JSON.stringify(tools)).not.toContain("send_message_to");
      expect(JSON.stringify(tools)).not.toContain("publish_artifacts");

      await expect(sdkClient.callTool({
        name: "real_echo",
        arguments: { message: "hello-gateway" },
      })).resolves.toMatchObject({
        content: [{ type: "text", text: "remote:hello-gateway" }],
        structuredContent: { echoed: "hello-gateway" },
      });
    } finally {
      await sdkClient.close();
      await app.close();
      await resetDefaultMcpState();
      await fs.rm(fixtureDir, { recursive: true, force: true });
    }
  }, 30000);

  it("exposes and calls only MCP-origin tools over the official Streamable HTTP client", async () => {
    const app = fastify();
    const calls: CallRecord[] = [];
    const registry = new FakeToolRegistry();
    registry.register(buildMcpDefinition("db_query", "sqlite", calls));
    registry.register(buildLocalDefinition("send_message_to"));
    const catalog = new McpGatewayToolCatalog({ registry: registry as any });
    const dispatcher = new McpGatewayMethodDispatcher({
      catalog,
      toolExecutor: new McpGatewayToolExecutor({ catalog }),
    });
    await registerMcpGatewayRoutes(app, {
      dispatcher,
      accessGate: gatewayAccess(),
    });
    await app.ready();
    await app.listen({ host: "127.0.0.1", port: 0 });
    const address = app.server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected Fastify to listen on a loopback TCP port.");
    }
    const sdkClient = new Client({ name: "autobyteus-mcp-gateway-sdk-probe", version: "0.0.1" });
    const transport = new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${address.port}/mcp/gateway`), withToken);

    try {
      await sdkClient.connect(transport);
      const tools = await sdkClient.listTools();
      expect(tools.tools).toEqual([
        expect.objectContaining({
          name: "db_query",
          description: "Description for db_query",
          inputSchema: { type: "object", properties: {}, required: [], additionalProperties: false },
        }),
      ]);

      await expect(sdkClient.callTool({
        name: "db_query",
        arguments: { sql: "select 1" },
      })).resolves.toMatchObject({
        content: [{ type: "text", text: "rows for select 1" }],
        structuredContent: { ok: true },
        _meta: { remoteToolName: "query" },
      });
      expect(calls).toEqual([{ agentId: MCP_GATEWAY_EXECUTION_SCOPE_ID, args: { sql: "select 1" } }]);

      const internalCall = await app.inject({
        method: "POST",
        url: "/mcp/gateway",
        headers: { authorization: `Bearer ${GATEWAY_TOKEN}`, "content-type": "application/json", accept: "application/json" },
        payload: JSON.stringify({
          jsonrpc: "2.0",
          id: "blocked-local",
          method: "tools/call",
          params: { name: "send_message_to", arguments: {} },
        }),
      });
      expect(internalCall.statusCode).toBe(200);
      expect(internalCall.json()).toMatchObject({ error: { code: -32602, message: "Unknown MCP tool" } });
      expect(calls).toHaveLength(1);
    } finally {
      await sdkClient.close();
      await app.close();
    }
  });

  it("serves an SDK client in auto negotiation mode, which falls back to the 2025 handshake", async () => {
    const app = fastify();
    const calls: CallRecord[] = [];
    const registry = new FakeToolRegistry();
    registry.register(buildMcpDefinition("db_query", "sqlite", calls));
    const catalog = new McpGatewayToolCatalog({ registry: registry as any });
    await registerMcpGatewayRoutes(app, {
      dispatcher: new McpGatewayMethodDispatcher({ catalog, toolExecutor: new McpGatewayToolExecutor({ catalog }) }),
      accessGate: gatewayAccess(),
    });
    await app.ready();
    await app.listen({ host: "127.0.0.1", port: 0 });
    const address = app.server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected Fastify to listen on a loopback TCP port.");
    }
    const exchanges: HttpExchange[] = [];
    const sdkClient = new Client(
      { name: "autobyteus-mcp-gateway-auto-probe", version: "0.0.1" },
      { versionNegotiation: { mode: "auto" } },
    );
    const transport = new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${address.port}/mcp/gateway`), {
      ...withToken,
      fetch: recordingFetch(exchanges),
    });

    try {
      await sdkClient.connect(transport);
      expect(sdkClient.getProtocolEra()).toBe("legacy");
      // The route answers initialize with the version of the request's mcp-protocol-version header; the
      // initialize request has none, so the route's default 2025-03-26 is negotiated, as for every client today.
      expect(sdkClient.getNegotiatedProtocolVersion()).toBe("2025-03-26");
      expect(exchanges.slice(0, 2)).toEqual([
        { rpcMethod: "server/discover", status: 400 },
        { rpcMethod: "initialize", status: 200 },
      ]);

      const tools = await sdkClient.listTools();
      expect(tools.tools.map((tool) => tool.name)).toEqual(["db_query"]);
      await expect(sdkClient.callTool({ name: "db_query", arguments: { sql: "select 2" } })).resolves.toMatchObject({
        content: [{ type: "text", text: "rows for select 2" }],
        structuredContent: { ok: true },
      });
      expect(calls).toEqual([{ agentId: MCP_GATEWAY_EXECUTION_SCOPE_ID, args: { sql: "select 2" } }]);
    } finally {
      await sdkClient.close();
      await app.close();
    }
  });

  it("NAS-25 needs its token from every client, this computer included, and refuses a network the node does not accept first", async () => {
    const app = fastify();
    const calls: CallRecord[] = [];
    const registry = new FakeToolRegistry();
    registry.register(buildMcpDefinition("db_query", "sqlite", calls));
    const catalog = new McpGatewayToolCatalog({ registry: registry as any });
    await registerMcpGatewayRoutes(app, {
      accessGate: gatewayAccess(),
      dispatcher: new McpGatewayMethodDispatcher({
        catalog,
        toolExecutor: new McpGatewayToolExecutor({ catalog }),
      }),
    });
    await app.ready();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const loopbackWithoutToken = await app.inject({
      method: "POST",
      url: "/mcp/gateway",
      remoteAddress: "127.0.0.1",
      headers: { host: "127.0.0.1:8000", "content-type": "application/json", accept: "application/json" },
      payload: JSON.stringify({ jsonrpc: "2.0", id: "local-list", method: "tools/list", params: {} }),
    });
    expect(loopbackWithoutToken.statusCode).toBe(401);
    expect(loopbackWithoutToken.json()).toMatchObject({ error: "unauthorized", code: "MCP_GATEWAY_TOKEN_REQUIRED" });
    expect(loopbackWithoutToken.body).not.toContain("db_query");

    const otherNetwork = await app.inject({
      method: "POST",
      url: "/mcp/gateway",
      remoteAddress: "198.51.100.7",
      headers: { authorization: `Bearer ${GATEWAY_TOKEN}`, "content-type": "application/json", accept: "application/json" },
      payload: JSON.stringify({ jsonrpc: "2.0", id: "remote-call", method: "tools/call", params: { name: "db_query", arguments: {} } }),
    });
    expect(otherNetwork.statusCode).toBe(403);
    expect(otherNetwork.json()).toMatchObject({ code: "NODE_NETWORK_REFUSED" });
    expect(calls).toEqual([]);
    expect(warn.mock.calls.map((call) => String(call[0])).join("\n")).not.toContain(GATEWAY_TOKEN);
    warn.mockRestore();

    await app.close();
  });

  it("rejects missing or invalid bearer auth when a gateway token is configured", async () => {
    const app = fastify();
    await registerMcpGatewayRoutes(app, {
      accessGate: gatewayAccess("gateway-secret"),
      dispatcher: new McpGatewayMethodDispatcher({ catalog: new McpGatewayToolCatalog({ registry: new FakeToolRegistry() as any }) }),
    });
    await app.ready();

    const payload = JSON.stringify({ jsonrpc: "2.0", id: "ping", method: "ping", params: {} });
    const missing = await app.inject({
      method: "POST",
      url: "/mcp/gateway",
      headers: { "content-type": "application/json", accept: "application/json" },
      payload,
    });
    expect(missing.statusCode).toBe(401);

    const wrong = await app.inject({
      method: "POST",
      url: "/mcp/gateway",
      headers: { authorization: "Bearer wrong", "content-type": "application/json", accept: "application/json" },
      payload,
    });
    expect(wrong.statusCode).toBe(401);

    const valid = await app.inject({
      method: "POST",
      url: "/mcp/gateway",
      remoteAddress: "203.0.113.10",
      headers: { authorization: "Bearer gateway-secret", host: "autobyteus.example:8000", "content-type": "application/json", accept: "application/json" },
      payload,
    });
    expect(valid.statusCode).toBe(200);
    expect(valid.json()).toMatchObject({ result: {} });
    expect(JSON.stringify(valid.json())).not.toContain("gateway-secret");

    await app.close();
  });
});

const resetDefaultMcpState = async (): Promise<void> => {
  try {
    await McpServerInstanceManager.getInstance().cleanupMcpServerInstancesForAgent(MCP_GATEWAY_EXECUTION_SCOPE_ID);
  } catch {
    // Best-effort cleanup for singleton state that may not have been initialized yet.
  }
  defaultToolRegistry.clear();
  try {
    McpConfigService.getInstance().clearConfigs();
  } catch {
    // Best-effort cleanup for singleton state that may not have been initialized yet.
  }
  (McpToolRegistrar as unknown as { instance?: McpToolRegistrar }).instance = undefined;
  (McpServerInstanceManager as unknown as { instance?: McpServerInstanceManager }).instance = undefined;
  (McpConfigService as unknown as { instance?: McpConfigService }).instance = undefined;
};
