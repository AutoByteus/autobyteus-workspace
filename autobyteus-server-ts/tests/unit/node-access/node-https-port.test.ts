import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";
import { once } from "node:events";
import fastify, { type FastifyRequest } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { requestSharedVault } from "autobyteus-ts/secrets/shared-vault-https.js";
import { installClientConnectionClose } from "../../../src/shutdown/client-connection-close.js";
import { NodeCertificate } from "../../../src/node-https/node-certificate.js";
import { installNodeHttpsPort } from "../../../src/node-https/node-https-port.js";
import { NodeAccessGate } from "../../../src/api/security/node-access-gate.js";
import { OpenSocketRegistry } from "../../../src/api/security/open-socket-registry.js";
import { NodeCredentialResolver } from "../../../src/node-access/services/node-credential-resolver.js";

const cleanup: Array<() => unknown> = [];
afterEach(async () => { for (const close of cleanup.splice(0).reverse()) await close(); });
const host = "127.0.0.1";
const bearer = SecretValue.fromString("vak_" + "b".repeat(43));
const marker = "throwaway-value-for-transport";
const portOf = (server: net.Server) => (server.address() as net.AddressInfo).port;
const scope = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "node-tls-"));
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const serve = async (server: net.Server) => {
  server.listen(0, host);
  await once(server, "listening");
  cleanup.push(() => new Promise(resolve => server.close(resolve)));
  return "https://" + host + ":" + portOf(server);
};
const gateFor = (admitted: boolean) => {
  const resolver = new NodeCredentialResolver([{
    prefix: "vak_", verify: () => ({ ok: true, identity: { kind: "vault_client", credentialId: "test" } }),
  }], { isSigned: () => false, verify: vi.fn() }, { passes: { readPhonePass: () => null }, devices: { verifyDevice: vi.fn() } });
  return new NodeAccessGate({ admits: async () => admitted }, resolver, new OpenSocketRegistry(), []);
};

const start = async () => {
  const dir = scope();
  const certificate = new NodeCertificate(dir);
  const app = fastify();
  const gate = gateFor(false);
  let requests = 0;
  app.get("/plain", async () => ({ ok: true }));
  app.get("/rest/vault/shared/keyrings", async req => {
    requests++;
    return { admitted: (await gate.decide(req)).ok, value: marker };
  });
  installClientConnectionClose(app);
  installNodeHttpsPort(app, certificate);
  const base = await app.listen({ host, port: 0 });
  cleanup.push(() => app.close());
  return { app, dir, base, certificate, requests: () => requests, port: portOf(app.server) };
};

describe("node HTTPS handover and vault admission", () => {
  it("NAS-89 uses the checked socket, never sends a request or credential to another node, and keeps HTTP on the same port", async () => {
    const { base, certificate, dir, requests, port } = await start();
    expect((await fetch(base + "/plain", { headers: { connection: "close" } })).ok).toBe(true);
    expect(certificate.tls).toBeNull();
    const fingerprint = certificate.ensure();
    expect(new NodeCertificate(dir).ensure()).toBe(fingerprint);
    if (process.platform !== "win32") expect(fs.statSync(path.join(dir, "node-certificate/node.pem")).mode & 0o777).toBe(0o600);
    const bytes: Buffer[] = [];
    const address = await serve(net.createServer(client => {
      const node = net.connect(port, host);
      cleanup.push(() => { node.destroy(); client.destroy(); });
      for (const socket of [node, client]) {
        socket.on("data", chunk => bytes.push(Buffer.from(chunk)));
        socket.on("error", () => { node.destroy(); client.destroy(); });
      }
      client.pipe(node).pipe(client);
    }));
    const call = (pin: string) => requestSharedVault({ address, name: "Test", fingerprintOnly: false, access: { bearer, fingerprint: pin } });
    await expect(call("z".repeat(43))).rejects.toMatchObject({ reason: "WRONG_NODE" });
    expect(requests()).toBe(0);
    expect(Buffer.concat(bytes).includes("vak_")).toBe(false);
    const result = await call(fingerprint) as { admitted: boolean; value: string };
    expect(result.admitted).toBe(true);
    expect(result.value === marker).toBe(true);
    expect(requests()).toBe(1);
    expect(Buffer.concat(bytes).includes(bearer.revealToTrustedConsumer())).toBe(false);
    expect(Buffer.concat(bytes).includes(marker)).toBe(false);
    expect((await fetch(base + "/plain", { headers: { connection: "close" } })).ok).toBe(true);
  });

  it("NAS-88 does not bypass network admission for a proxy header, and admits only the two reads on an admitted gateway", async () => {
    const decide = (admitted: boolean, route: string, method: string, forwarded = true) => gateFor(admitted).decide({
      raw: { socket: {} }, headers: { authorization: "Bearer vak_test", ...(forwarded ? { "x-forwarded-proto": "https" } : {}) },
      routeOptions: { url: route }, method, url: route,
    } as unknown as FastifyRequest);
    const route = "/rest/vault/shared/keyrings";
    expect(await decide(false, route, "GET")).toMatchObject({ ok: false, refusal: { code: "NODE_NETWORK_REFUSED" } });
    expect((await decide(true, route, "GET", false)).ok).toBe(false);
    expect((await decide(true, route, "GET")).ok).toBe(true);
    expect((await decide(true, "/rest/vault/shared/read", "POST")).ok).toBe(true);
    for (const path of ["/rest/vault", "/rest/vault/sharing", "/rest/vault/shared/extra", "/graphql"]) {
      expect((await decide(true, path, "GET")).ok).toBe(false);
    }
    expect((await decide(true, route, "DELETE")).ok).toBe(false);
  });

  it("times out even if TCP accepts but the handshake stalls", async () => {
    const address = await serve(net.createServer(s => s.resume()));
    const startTime = Date.now();
    await expect(requestSharedVault({ address, name: "Test", fingerprintOnly: false, access: { bearer, fingerprint: "unused" } }))
      .rejects.toMatchObject({ reason: "UNREACHABLE" });
    expect(Date.now() - startTime).toBeLessThan(6_000);
  }, 8_000);

  it("closes silent, handshaking and established TLS connections at shutdown", async () => {
    const { app, certificate, port } = await start();
    certificate.ensure();
    const silent = net.connect(port, host);
    const stalled = net.connect(port, host);
    const secure = tls.connect({ host, port, rejectUnauthorized: false });
    for (const socket of [silent, stalled, secure]) {
      socket.on("error", () => undefined);
      cleanup.push(() => socket.destroy());
    }
    stalled.write(Buffer.from([0x16]));
    await once(secure, "secureConnect");
    await app.close();
    await vi.waitFor(() => expect([silent, stalled, secure].every(socket => socket.destroyed)).toBe(true));
  }, 3_000);
});
