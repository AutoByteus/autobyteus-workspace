// The MCP gateway over the node's own TLS (autobyteus-916): the same admission and token rules as over http, reached by
// the MCP client of another node with an address that names the node's certificate. Real TLS on the node's https port,
// on loopback; network admission is stubbed, because a loopback client is always this computer.
import fs from "node:fs/promises";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { withCertificateFingerprint } from "autobyteus-ts/node-certificate/certificate-fingerprint.js";
import { HttpManagedMcpServer } from "autobyteus-ts/tools/mcp/server/http-managed-mcp-server.js";
import { StreamableHttpMcpServerConfig } from "autobyteus-ts/tools/mcp/types.js";
import fastify from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { registerMcpGatewayRoutes } from "../../../src/api/mcp/mcp-gateway-routes.js";
import { McpGatewayAccessGate } from "../../../src/mcp-gateway/mcp-gateway-access.js";
import { NodeCertificate } from "../../../src/node-https/node-certificate.js";
import { installNodeHttpsPort } from "../../../src/node-https/node-https-port.js";

const TOKEN = "test-dummy-token";

describe("MCP gateway over node TLS", () => {
  const cleanups: (() => Promise<unknown>)[] = [];
  afterEach(async () => {
    while (cleanups.length > 0) await cleanups.pop()!();
  });

  /** A node with its own certificate, serving the gateway behind its access gate on its https port. */
  const startNode = async () => {
    const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "mcp-gateway-node-tls-"));
    cleanups.push(() => fs.rm(dataDir, { recursive: true, force: true }));
    const certificate = new NodeCertificate(dataDir);
    const fingerprint = certificate.ensure();
    const access = { admitted: true, checked: 0 };
    const app = fastify();
    await registerMcpGatewayRoutes(app, {
      accessGate: new McpGatewayAccessGate(
        { admits: async () => { access.checked += 1; return access.admitted; } },
        { getToken: async () => ({ token: TOKEN, source: "node" as const }) },
      ),
    });
    installNodeHttpsPort(app, certificate);
    await app.listen({ host: "127.0.0.1", port: 0 });
    cleanups.push(() => app.close());
    const url = `https://127.0.0.1:${(app.server.address() as AddressInfo).port}/mcp/gateway`;
    return { url, fingerprint, address: withCertificateFingerprint(url, fingerprint), access };
  };

  const otherNode = (url: string, token: string | null = TOKEN) => {
    const client = new HttpManagedMcpServer(
      new StreamableHttpMcpServerConfig({ server_id: "gateway", url, token: token ?? undefined }));
    cleanups.push(() => client.close());
    return client;
  };

  it("NAS-90 another node on an accepted network uses the gateway over node TLS with the token", async () => {
    const node = await startNode();

    await expect(otherNode(node.address).listRemoteTools()).resolves.toEqual([]);
    expect(node.access.checked).toBeGreaterThan(0);
  });

  it("NAS-91 refuses a network the node does not accept 403: node TLS opens nothing for the gateway", async () => {
    const node = await startNode();
    node.access.admitted = false;

    await expect(otherNode(node.address).connect()).rejects.toThrow(/HTTP 403[\s\S]*NODE_NETWORK_REFUSED/);
  });

  it("NAS-92 refuses no token and a wrong token 401 over node TLS", async () => {
    const node = await startNode();

    for (const token of [null, "test-wrong-token"]) {
      await expect(otherNode(node.address, token).connect()).rejects.toThrow(/HTTP 401[\s\S]*MCP_GATEWAY_TOKEN_REQUIRED/);
    }
  });

  it("NAS-93 sends another node, answering at a copied address, no request and no token", async () => {
    const copied = await startNode();
    const answering = await startNode();

    await expect(otherNode(withCertificateFingerprint(answering.url, copied.fingerprint)).connect())
      .rejects.toThrow("Another computer answered at this address.");
    expect(answering.access.checked).toBe(0);
  });
});
