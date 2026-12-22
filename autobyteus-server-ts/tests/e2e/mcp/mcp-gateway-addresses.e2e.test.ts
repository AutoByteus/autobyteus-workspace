// The https addresses the built server lists for other nodes (autobyteus-916 REQ-001, REQ-006, UC-003): each names the
// certificate the node's own https port answers with, at the server's own port and the gateway's path, so another node's
// MCP client that is given such an address uses the gateway with the token. The unit tests of the list stub the
// certificate and the TLS tests make their own; only the composed server shows that both are the same one.
// The server here listens on loopback, so only macOS lists a row (Docker on this computer). Its name resolves only in a
// container, so the client reaches the same port on loopback. Elsewhere a loopback-only node lists nothing.
// Needs a built server (`pnpm -C autobyteus-server-ts build`). Run (clean environment, TESTING.md):
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/mcp/mcp-gateway-addresses.e2e.test.ts --no-watch
import path from "node:path";
import { HttpManagedMcpServer } from "autobyteus-ts/tools/mcp/server/http-managed-mcp-server.js";
import { StreamableHttpMcpServerConfig } from "autobyteus-ts/tools/mcp/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";

type AddressList = { addresses: Array<{ reach: string; url: string }>; localNetworkRefused: boolean };

describe("MCP gateway addresses of the built server", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `mcp-gateway-addresses-${process.pid}-${Date.now()}`);
  let server: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let listed: AddressList;
  let token: string;

  const ownerGet = async <T>(route: string): Promise<T> => {
    // The start helper attaches the owner credential to this process's requests to the node.
    const response = await fetch(`http://127.0.0.1:${server.port}/rest${route}`);
    expect(response.status, route).toBe(200);
    return (await response.json()) as T;
  };

  beforeAll(async () => {
    server = await startBuiltTestServer({ runtimeRoot });
    // The window's port is not the server's: a node outside a container names its own port.
    listed = await ownerGet<AddressList>(`/mcp-gateway/addresses?address=${encodeURIComponent("http://127.0.0.1:1")}`);
    ({ token } = await ownerGet<{ token: string }>("/mcp-gateway/token"));
  }, 180_000);

  afterAll(async () => {
    await server?.stop().catch(() => undefined);
    await removeOwnedTestRuntime(runtimeRoot);
  }, 60_000);

  it.runIf(process.platform !== "darwin")("lists nothing for a node that listens on loopback only", () => {
    expect(listed).toEqual({ addresses: [], localNetworkRefused: false });
  });

  it.runIf(process.platform === "darwin")("lists an address that names the certificate the node's https port answers with", async () => {
    expect(listed.localNetworkRefused).toBe(false);
    expect(listed.addresses.map(({ reach }) => reach)).toEqual(["docker-same-computer"]);
    const { url } = listed.addresses[0]!;
    expect(url).toMatch(new RegExp(`^https://host\\.docker\\.internal:${server.port}/mcp/gateway#cert-sha256=[A-Za-z0-9_-]{43}$`));

    const clientFor = (bearer: string | undefined) => new HttpManagedMcpServer(new StreamableHttpMcpServerConfig({
      server_id: "listed", url: url.replace("host.docker.internal", "127.0.0.1"), token: bearer,
    }));
    const other = clientFor(token);
    const unnamed = clientFor(undefined);
    try {
      await expect(other.listRemoteTools()).resolves.toEqual([]);
      await expect(unnamed.connect()).rejects.toThrow(/HTTP 401[\s\S]*MCP_GATEWAY_TOKEN_REQUIRED/);
    } finally {
      await other.close();
      await unnamed.close();
    }
  });
});
