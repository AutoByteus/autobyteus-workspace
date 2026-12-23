// The MCP gateway panel's owner routes (autobyteus-916 REQ-001): the addresses route passes the asking window's node
// address on and answers with the list. Who may call it: the owner, as these are not on the phone list (node-route-permissions test).
import fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registerMcpGatewayOwnerRoutes } from "../../../src/api/rest/mcp-gateway.js";
import type { McpGatewayTokenService } from "../../../src/mcp-gateway/mcp-gateway-token-service.js";

const LIST = {
  addresses: [{ reach: "local-network" as const, url: `https://192.168.2.158:29695/mcp/gateway#cert-sha256=${"f".repeat(43)}` }],
  localNetworkRefused: false,
};

describe("MCP gateway owner routes", () => {
  it.each([
    ["?address=http%3A%2F%2F127.0.0.1%3A29695", "http://127.0.0.1:29695"],
    ["", ""],
    ["?address=a&address=b", ""],
  ])("GET /mcp-gateway/addresses%s asks for the window address '%s'", async (query, windowAddress) => {
    const addresses = vi.fn(async () => LIST);
    const app = fastify();
    await registerMcpGatewayOwnerRoutes(app, {} as McpGatewayTokenService, addresses);

    const response = await app.inject({ method: "GET", url: `/mcp-gateway/addresses${query}` });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(LIST);
    expect(addresses).toHaveBeenCalledExactlyOnceWith(windowAddress);
    await app.close();
  });
});
