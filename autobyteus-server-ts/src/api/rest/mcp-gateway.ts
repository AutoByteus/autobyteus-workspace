import type { FastifyInstance } from "fastify";
import type { McpGatewayAddressList } from "../../mcp-gateway/mcp-gateway-addresses.js";
import {
  McpGatewayTokenFromEnvironmentError,
  type McpGatewayTokenService,
} from "../../mcp-gateway/mcp-gateway-token-service.js";

/**
 * The owner's MCP gateway panel: the gateway token (NA-12, design M-5) and the https addresses other nodes can use
 * (autobyteus-916). Owner routes only (NA-7).
 */
export async function registerMcpGatewayOwnerRoutes(
  app: FastifyInstance,
  tokens: McpGatewayTokenService,
  addresses: (windowAddress: string) => Promise<McpGatewayAddressList>,
): Promise<void> {
  // `address` is the node address of the asking window, as Key Vault's Sharing sends it.
  app.get<{ Querystring: { address?: unknown } }>("/mcp-gateway/addresses", async (request) =>
    addresses(typeof request.query.address === "string" ? request.query.address : ""));

  app.get("/mcp-gateway/token", async () => tokens.getToken());

  app.post("/mcp-gateway/token/regenerate", async (_request, reply) => {
    try {
      return await tokens.regenerate();
    } catch (error) {
      if (error instanceof McpGatewayTokenFromEnvironmentError) {
        return reply.code(409).send({ code: error.code, message: error.message });
      }
      throw error;
    }
  });
}
