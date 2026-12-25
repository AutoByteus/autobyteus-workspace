// The node access model (autobyteus-437, contract docs/design/node_access_model.md) on the real studio server: one
// test per server-checkable scenario of the contract's table, named by its ID. The server is composed in this process
// on a loopback port with its own data folder; the test is its owner desktop (it holds the launch credential).
// Requests from other networks use `fastify.inject` with the client address; WebSocket refusals are read from a raw
// upgrade over TCP, so no credential is attached that the case does not name.
// Networks: this computer (127.0.0.1) and 198.51.100.0/24 (listed in AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS, the owner's
// allowed network) are admitted; 203.0.113.9 (a café Wi-Fi) is not.
// Peers: two paired peers (their public node keys) and one paired before node keys (no key) are in the node's
// peers.json before it starts; the test signs as them with their keys (autobyteus-661 contract §5).
// The node's Key Vault is open, so its owner can share keys with a vault client (autobyteus-779; NAS-83 to NAS-85).
// Run (clean environment, TESTING.md):
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/node-access/node-access-model.e2e.test.ts --no-watch
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { requestSharedVault } from "autobyteus-ts/secrets/shared-vault-https.js";
import { readVaultAccessKey } from "autobyteus-ts/secrets/vault-access-key.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { configureMemorySyncCapability } from "../../../src/memory-sync/shared/memory-sync-capability.js";
import { requestAccessCodeParts } from "../../../src/node-access/services/local-control-socket.js";
import { NetworkAdmission } from "../../../src/node-access/services/network-admission.js";
import type { PairingExchangeResult } from "../../../src/remote-access/domain/models.js";
import { configureNodeIdentityCapability } from "../../../src/remote-access/services/node-identity-service.js";
import { PeerClient } from "../../../src/remote-collaboration/channel/peer-client.js";
import { PeerRequestSigner } from "../../../src/remote-collaboration/channel/peer-request-signer.js";
import { testConnector, testNodeKey, testSigner, type TestNodeKey } from "../../helpers/peer-node-keys.js";
import {
  startStudioE2eRuntimeServer,
  type StartedStudioE2eRuntimeServer,
} from "../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../helpers/test-keyrings.js";

// The node under test is a node on a computer, not in a container, wherever the suite runs: NA-3's network admission is
// what this suite checks. In a container a node admits every arrival (NA-4), which `tests/unit/node-access/
// network-admission.test.ts` ("NA-4 …") and the container branch of `studio-server-http-contract.integration.test.ts`
// cover; reading the real `/.dockerenv` here made NAS-07, NAS-11 and NAS-29 fail on every container host (autobyteus-142).
vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }));

const THIS_COMPUTER = "127.0.0.1";
const ALLOWED_NETWORK_CLIENT = "198.51.100.7";
const CAFE_CLIENT = "203.0.113.9";
const MADE_UP_OWNER_CREDENTIAL = `own_${randomBytes(32).toString("base64url")}`;
const SHARED_RING = "provider.anthropic.api-key";
const SHARED_VALUE = `nas-shared-${randomBytes(12).toString("hex")}`;

const PEER_A = { nodeId: "srv_nas_peer_alpha_00000000000000000000", key: testNodeKey() };
const PEER_B = { nodeId: "srv_nas_peer_bravo_00000000000000000000", key: testNodeKey() };
const PEER_BEFORE_MODEL = { nodeId: "srv_nas_peer_legacy_0000000000000000000" };

type Answer = { statusCode: number; body: Record<string, any> };
type UpgradeOutcome =
  | { kind: "refused"; status: number }
  | { kind: "closed"; code: number; reason: string }
  | { kind: "open" };

describe("Node access model (NA-1…NA-15): every request needs a key", () => {
  let dataDir: string;
  let outsideDir: string;
  let started: StartedStudioE2eRuntimeServer;
  let closeKeyrings: (() => Promise<void>) | undefined;
  let ownNodeId: string;
  /** Every credential, code and secret the suite saw: none may appear in any output line (NAS-29). */
  const secrets: string[] = [MADE_UP_OWNER_CREDENTIAL];
  const output: string[] = [];

  const inject = async (options: {
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    url: string;
    from?: string;
    credential?: string;
    headers?: Record<string, string>;
    payload?: unknown;
  }): Promise<Answer> => {
    const response = await started.fastify.inject({
      method: options.method,
      url: options.url,
      remoteAddress: options.from ?? THIS_COMPUTER,
      headers: {
        ...(options.payload === undefined ? {} : { "content-type": "application/json" }),
        ...(options.credential ? { authorization: `Bearer ${options.credential}` } : {}),
        ...options.headers,
      },
      ...(options.payload === undefined ? {} : { payload: typeof options.payload === "string" ? options.payload : JSON.stringify(options.payload) }),
    } as never);
    let body: Record<string, any> = {};
    try { body = response.json() as Record<string, any>; } catch { body = { text: response.body }; }
    return { statusCode: response.statusCode, body };
  };

  const graphql = (query: string, variables: Record<string, unknown> = {}, options: { from?: string; credential?: string } = {}) =>
    inject({ method: "POST", url: "/graphql", payload: { query, variables }, ...options });

  const asOwner = (options: Parameters<typeof inject>[0]) => inject({ credential: started.ownerCredential, ...options });

  /** A WebSocket upgrade over plain TCP: the status of a refused upgrade, or the close frame of an accepted one. */
  const rawUpgrade = (pathname: string, headers: Record<string, string> = {}): Promise<UpgradeOutcome> =>
    new Promise((resolve) => {
      const port = Number(started.mainUrl.port);
      const socket = net.connect(port, THIS_COMPUTER, () => {
        socket.write([
          `GET ${pathname} HTTP/1.1`,
          `Host: 127.0.0.1:${port}`,
          "Upgrade: websocket",
          "Connection: Upgrade",
          "Sec-WebSocket-Version: 13",
          `Sec-WebSocket-Key: ${randomBytes(16).toString("base64")}`,
          ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
          "",
          "",
        ].join("\r\n"));
      });
      let buffer = Buffer.alloc(0);
      const finish = (outcome: UpgradeOutcome) => { clearTimeout(timer); socket.destroy(); resolve(outcome); };
      const timer = setTimeout(() => finish({ kind: "open" }), 1_500);
      socket.on("error", () => undefined);
      socket.on("data", (chunk: Buffer) => {
        buffer = Buffer.concat([buffer, chunk]);
        const end = buffer.indexOf("\r\n\r\n");
        if (end < 0) return;
        const status = Number(buffer.subarray(0, buffer.indexOf("\r\n")).toString("latin1").split(" ")[1]);
        if (status !== 101) { finish({ kind: "refused", status }); return; }
        const frame = buffer.subarray(end + 4);
        if (frame.length < 2) return;
        const length = frame[1]! & 0x7f;
        if ((frame[0]! & 0x0f) !== 0x8 || frame.length < 2 + length) return;
        const payload = frame.subarray(2, 2 + length);
        finish({ kind: "closed", code: payload.readUInt16BE(0), reason: payload.subarray(2).toString("utf8") });
      });
    });

  /** A real WebSocket held open with the given headers; resolves its close. */
  const holdSocket = async (pathname: string, headers: Record<string, string>) => {
    const url = new URL(pathname, started.mainUrl);
    url.protocol = "ws:";
    const socket = new WebSocket(url, { headers });
    socket.on("error", () => undefined);
    const closed = new Promise<{ code: number; reason: string; at: number }>((resolve) => {
      socket.once("close", (code, reason) => resolve({ code, reason: reason.toString(), at: Date.now() }));
    });
    await new Promise<void>((resolve, reject) => {
      socket.once("open", () => resolve());
      socket.once("unexpected-response", (_request, response) => reject(new Error(`upgrade refused ${response.statusCode}`)));
    });
    return { socket, closed };
  };

  const issueOwnerCredential = async (setupCode: string, desktopName: string) => {
    secrets.push(setupCode);
    const exchange = await inject({ method: "POST", url: "/rest/node-access/setup-exchanges", payload: { setupCode, desktopName } });
    expect(exchange.statusCode, JSON.stringify(exchange.body)).toBe(201);
    const issued = exchange.body as { credentialId: string; credential: string };
    expect(issued.credential).toMatch(/^own_/);
    secrets.push(issued.credential);
    return issued;
  };

  const setupCodeFromLocalSocket = async () => (await requestAccessCodeParts(appConfigProvider.config.getAppDataDir())).setupCode;

  const pairPhone = async (deviceName: string): Promise<PairingExchangeResult> => {
    const session = await asOwner({
      method: "POST",
      url: "/rest/remote-access/pairing-sessions",
      payload: { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "NAS Node" },
    });
    expect(session.statusCode, JSON.stringify(session.body)).toBe(201);
    secrets.push(session.body.payload.pairingCode);
    const exchange = await inject({
      method: "POST",
      url: "/rest/remote-access/pairing-exchanges",
      payload: { pairingCode: session.body.payload.pairingCode, serverBaseUrl: String(session.body.mobileUrl).split("?", 1)[0], deviceName },
    });
    expect(exchange.statusCode, JSON.stringify(exchange.body)).toBe(201);
    const phone = exchange.body as unknown as PairingExchangeResult;
    secrets.push(phone.credential);
    return phone;
  };

  const signedHeaders = (peer: { nodeId: string; key: TestNodeKey }, method: string, pathWithQuery: string, body: string | null,
    overrides: { toNodeId?: string; now?: Date } = {}) => new PeerRequestSigner({ key: peer.key, now: () => (overrides.now ?? new Date()).getTime() }).headers({
    method,
    pathWithQuery,
    fromNodeId: peer.nodeId,
    toNodeId: overrides.toNodeId ?? ownNodeId,
    body,
  });

  const peerMessage = (fromNodeId: string, messageId: string) => JSON.stringify({
    fromNodeId, toNodeId: ownNodeId, kind: "message", messageId,
    targetRoot: { kind: "agent", runId: "agent_nas_target" }, sender: { agentRunId: "agent_nas_sender", address: "/nas_sender" }, // 565: sender.address
    target: { agentRunId: "agent_nas_target" }, content: "x", messageType: "agent_message", createdAt: new Date().toISOString(),
    files: [], // autobyteus-587: every message names its files (none here)
  });

  const sharedKeyring = async () => ((await asOwner({ method: "GET", url: "/rest/vault" })).body.keyrings as
    Array<{ id: string; inUse: string; keys: Array<{ id: string }> }>).find((ring) => ring.id === SHARED_RING);

  /** The owner's steps: a key in the vault, sharing on, and a new access key for one vault client. */
  const vaultGrant = async (name: string) => {
    if (!await sharedKeyring()) {
      const added = await asOwner({ method: "POST", url: `/rest/vault/keyrings/${SHARED_RING}/keys`, payload: { label: "Shared", value: SHARED_VALUE } });
      expect(added.statusCode, JSON.stringify(added.body)).toBe(201);
    }
    expect((await asOwner({ method: "PUT", url: "/rest/vault/sharing", payload: { sharing: true } })).statusCode).toBe(200);
    const made = await asOwner({ method: "POST", url: "/rest/vault/sharing/access-keys", payload: { name } });
    expect(made.statusCode, JSON.stringify(made.body)).toBe(201);
    const access = readVaultAccessKey(made.body.accessKey)!;
    const bearer = access.bearer.revealToTrustedConsumer();
    secrets.push(made.body.accessKey, bearer, SHARED_VALUE);
    return { access, bearer, recordId: made.body.record.id as string };
  };

  /** One request over the node's own TLS with exactly the headers named: nothing attaches a credential to it. */
  const overNodeTls = (method: "GET" | "POST", pathname: string, headers: Record<string, string> = {}, payload?: unknown): Promise<Answer> =>
    new Promise((resolve, reject) => {
      const request = https.request({
        host: THIS_COMPUTER, port: Number(started.mainUrl.port), method, path: pathname, rejectUnauthorized: false,
        headers: { ...(payload === undefined ? {} : { "content-type": "application/json" }), ...headers, connection: "close" },
      }, (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let body: Record<string, any> = {};
          try { body = JSON.parse(text) as Record<string, any>; } catch { body = { text }; }
          resolve({ statusCode: response.statusCode ?? 0, body });
        });
      });
      request.on("error", reject);
      request.end(payload === undefined ? undefined : JSON.stringify(payload));
    });

  const capture = (...args: unknown[]) => { output.push(args.map(String).join(" ")); };

  beforeAll(async () => {
    for (const method of ["log", "info", "warn", "error", "debug"] as const) vi.spyOn(console, method).mockImplementation(capture);
    dataDir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "nas-")));
    outsideDir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "nas-outside-")));
    await fs.writeFile(path.join(outsideDir, "secret.txt"), "NAS-NOT-A-SECRET\n");
    await fs.writeFile(path.join(dataDir, ".env"), [
      "AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000",
      "APP_ENV=test",
      "AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS=198.51.100.0/24",
      "",
    ].join("\n"), "utf-8");
    const addedAt = new Date().toISOString();
    await fs.mkdir(path.join(dataDir, "remote-collaboration"), { recursive: true });
    await fs.writeFile(path.join(dataDir, "remote-collaboration", "peers.json"), JSON.stringify({ peers: [
      { nodeId: PEER_A.nodeId, name: "peer-alpha", publicKey: PEER_A.key.publicKeyText, address: "http://127.0.0.1:9", machine: null, account: null, provider: null, relation: "own", addedAt },
      { nodeId: PEER_B.nodeId, name: "peer-bravo", publicKey: PEER_B.key.publicKeyText, address: "http://127.0.0.1:9", machine: null, account: null, provider: null, relation: "teammate", addedAt },
      { nodeId: PEER_BEFORE_MODEL.nodeId, name: "peer-legacy", address: "http://127.0.0.1:9", addedAt },
    ] }), { mode: 0o600 });
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    // A fresh data folder has nothing to migrate: startup marks both ready (as the other route E2Es do).
    configureNodeIdentityCapability(true);
    configureMemorySyncCapability(true);
    closeKeyrings = await openFixtureKeyrings();
    started = await startStudioE2eRuntimeServer(THIS_COMPUTER);
    secrets.push(started.ownerCredential);
    ownNodeId = (await inject({ method: "GET", url: "/rest/remote-access/status" })).body.nodeId;
    expect(ownNodeId).toMatch(/^srv_/);
    expect((await asOwner({ method: "PUT", url: "/rest/remote-access/settings", payload: { phoneAccessEnabled: true } })).statusCode).toBe(200);
  }, 90_000);

  afterAll(async () => {
    vi.restoreAllMocks();
    await started?.fastify.close();
    await closeKeyrings?.();
    await fs.rm(dataDir, { recursive: true, force: true });
    await fs.rm(outsideDir, { recursive: true, force: true });
  });

  it("NAS-01 the launch owner credential opens GraphQL, REST and a WebSocket route", async () => {
    expect((await graphql("{ __typename }", {}, { credential: started.ownerCredential })).statusCode).toBe(200);
    const owners = await asOwner({ method: "GET", url: "/rest/node-access/owner-credentials" });
    expect(owners.statusCode).toBe(200);
    expect(await rawUpgrade("/ws/projects", { Authorization: `Bearer ${started.ownerCredential}` })).toEqual({ kind: "open" });
  });

  it("NAS-02 NAS-14 NAS-16 without a credential, a program or browser page on this computer gets 401 NODE_CREDENTIAL_REQUIRED on every non-exempt route", async () => {
    const graphqlAnswer = await graphql("{ __typename }");
    expect(graphqlAnswer).toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_REQUIRED" } });
    expect(await inject({ method: "GET", url: "/rest/workspaces/ws_any/content?path=a.txt" }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_REQUIRED" } });
    expect(await inject({ method: "GET", url: "/rest/node-access/owner-credentials" }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_REQUIRED" } });
    // GraphQL subscriptions get an HTTP refusal; /ws/* routes close with 4401 and the code.
    expect(await rawUpgrade("/graphql")).toEqual({ kind: "refused", status: 401 });
    expect(await rawUpgrade("/ws/terminal/session_any")).toEqual({ kind: "closed", code: 4401, reason: "NODE_CREDENTIAL_REQUIRED" });
    expect(await rawUpgrade("/ws/projects", { Authorization: `Bearer ${MADE_UP_OWNER_CREDENTIAL}` }))
      .toEqual({ kind: "closed", code: 4401, reason: "NODE_CREDENTIAL_INVALID" });
    // The exempt endpoints answer without one.
    expect((await inject({ method: "GET", url: "/rest/health" })).statusCode).toBe(200);
    expect((await inject({ method: "GET", url: "/rest/remote-access/status" })).statusCode).toBe(200);
  });

  it("NAS-03 NAS-32 a setup code from the node's local control socket gets a desktop an owner credential, once; the node keeps its owners from before", async () => {
    const before = (await asOwner({ method: "GET", url: "/rest/node-access/owner-credentials" })).body.credentials as Array<{ credentialId: string }>;
    const setupCode = await setupCodeFromLocalSocket();
    const issued = await issueOwnerCredential(setupCode, "Reinstalled Desktop");
    expect((await graphql("{ __typename }", {}, { credential: issued.credential })).statusCode).toBe(200);
    const again = await inject({ method: "POST", url: "/rest/node-access/setup-exchanges", payload: { setupCode, desktopName: "Replay" } });
    expect(again).toMatchObject({ statusCode: 401, body: { code: "NODE_SETUP_CODE_INVALID" } });
    const after = (await asOwner({ method: "GET", url: "/rest/node-access/owner-credentials" })).body.credentials as Array<{ credentialId: string }>;
    expect(after.map((row) => row.credentialId)).toEqual(expect.arrayContaining([...before.map((row) => row.credentialId), issued.credentialId]));
  });

  it("NAS-04 an owner desktop creates a setup code for a second desktop, which gets its own owner credential", async () => {
    const created = await asOwner({ method: "POST", url: "/rest/node-access/setup-codes" });
    expect(created.statusCode).toBe(201);
    const second = await issueOwnerCredential(created.body.setupCode, "Second Desktop");
    expect((await graphql("{ __typename }", {}, { credential: second.credential })).statusCode).toBe(200);
    const listed = (await asOwner({ method: "GET", url: "/rest/node-access/owner-credentials" })).body.credentials as Array<Record<string, unknown>>;
    expect(listed.find((row) => row.credentialId === second.credentialId)).toMatchObject({ current: false });
    expect(JSON.stringify(listed)).not.toContain(second.credential);
    // autobyteus-661 REQ-022 (Controlled by): the launch credential's holder is listed first and current; the second desktop
    // sees its own entry current. The launch entry cannot be revoked.
    expect(listed[0]).toMatchObject({ credentialId: "launch", current: true });
    const asSecond = await inject({ method: "GET", url: "/rest/node-access/owner-credentials", credential: second.credential });
    const seen = asSecond.body.credentials as Array<Record<string, unknown>>;
    expect(seen.find((row) => row.credentialId === "launch")).toBeUndefined();
    expect(seen.find((row) => row.credentialId === second.credentialId)).toMatchObject({ current: true });
    expect((await asOwner({ method: "DELETE", url: "/rest/node-access/owner-credentials/launch" })).statusCode).toBe(404);
  });

  it("NAS-33 NAS-37 a desktop that disconnects is refused at once, its open sockets close with 4403 NODE_CREDENTIAL_REVOKED, and a new setup code connects it again", async () => {
    const issued = await issueOwnerCredential(await setupCodeFromLocalSocket(), "Only Owner Desktop");
    const held = await holdSocket("/ws/projects", { authorization: `Bearer ${issued.credential}` });
    const launchHeld = await holdSocket("/ws/projects", { authorization: `Bearer ${started.ownerCredential}` });
    const revokedAt = Date.now();
    const disconnect = await inject({ method: "DELETE", url: `/rest/node-access/owner-credentials/${issued.credentialId}`, credential: issued.credential });
    expect(disconnect.statusCode).toBe(204);
    const closed = await held.closed;
    expect({ code: closed.code, reason: closed.reason }).toEqual({ code: 4403, reason: "NODE_CREDENTIAL_REVOKED" });
    expect(closed.at - revokedAt).toBeLessThanOrEqual(2_000);
    expect(launchHeld.socket.readyState).toBe(WebSocket.OPEN);
    launchHeld.socket.close();
    expect(await graphql("{ __typename }", {}, { credential: issued.credential })).toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_INVALID" } });
    const reconnected = await issueOwnerCredential(await setupCodeFromLocalSocket(), "Only Owner Desktop");
    expect((await graphql("{ __typename }", {}, { credential: reconnected.credential })).statusCode).toBe(200);
  });

  it("NAS-05 NAS-06 NAS-28 a phone credential works from this computer and from a network listed in AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS", async () => {
    const phone = await pairPhone("Allowed Network Phone");
    for (const from of [THIS_COMPUTER, ALLOWED_NETWORK_CLIENT]) {
      expect((await graphql("{ __typename }", {}, { from, credential: phone.credential })).statusCode, from).toBe(200);
    }
  });

  it("NAS-07 NAS-11 from a network the node does not admit, every request is refused 403 NODE_NETWORK_REFUSED before any credential is checked, exempt endpoints included", async () => {
    const phone = await pairPhone("Cafe Phone");
    const refused = { statusCode: 403, body: { code: "NODE_NETWORK_REFUSED" } };
    expect(await graphql("{ __typename }", {}, { from: CAFE_CLIENT, credential: phone.credential })).toMatchObject(refused);
    expect(await graphql("{ __typename }", {}, { from: CAFE_CLIENT, credential: started.ownerCredential })).toMatchObject(refused);
    expect(await graphql("{ __typename }", {}, { from: CAFE_CLIENT, credential: MADE_UP_OWNER_CREDENTIAL })).toMatchObject(refused);
    expect(await graphql("{ __typename }", {}, { from: CAFE_CLIENT })).toMatchObject(refused);
    expect(await inject({ method: "GET", url: "/rest/health", from: CAFE_CLIENT })).toMatchObject(refused);
    expect(await inject({ method: "GET", url: "/rest/remote-access/status", from: CAFE_CLIENT })).toMatchObject(refused);
    expect(await inject({ method: "POST", url: "/rest/node-access/setup-exchanges", from: CAFE_CLIENT, payload: { setupCode: "x" } })).toMatchObject(refused);
    expect(await inject({ method: "POST", url: "/rest/remote-access/pairing-exchanges", from: CAFE_CLIENT, payload: { pairingCode: "x" } })).toMatchObject(refused);
    expect(await inject({ method: "POST", url: "/rest/remote/pair", from: CAFE_CLIENT, payload: {} })).toMatchObject(refused);
  });

  it("NAS-08 a phone credential is refused the owner's actions with 403 NODE_ROUTE_NOT_PERMITTED", async () => {
    const phone = await pairPhone("Curious Phone");
    const notPermitted = { statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } };
    expect(await inject({ method: "PUT", url: "/rest/remote-access/settings", credential: phone.credential, payload: { phoneAccessEnabled: false } })).toMatchObject(notPermitted);
    expect(await inject({ method: "POST", url: "/rest/remote-access/pairing-sessions", credential: phone.credential, payload: {} })).toMatchObject(notPermitted);
    expect(await inject({ method: "POST", url: "/rest/node-access/setup-codes", credential: phone.credential })).toMatchObject(notPermitted);
    expect(await inject({ method: "GET", url: "/rest/node-access/owner-credentials", credential: phone.credential })).toMatchObject(notPermitted);
    expect(await inject({ method: "GET", url: "/rest/mcp-gateway/token", credential: phone.credential })).toMatchObject(notPermitted);
    // autobyteus-661: pairing is an owner action (a grant, Pair, Accept); a phone is refused.
    const grant = await graphql("mutation { createPairingGrant(relation: \"own\", forNodeId: \"srv_nas_phone_target_00000000000000000\") { grant } }", {}, { credential: phone.credential });
    expect(grant.body.errors?.[0]?.extensions?.code).toBe("NODE_ROUTE_NOT_PERMITTED");
    const pair = await graphql("mutation { pairWithNode(address: \"http://198.51.100.8:8000\") { state } }", {}, { credential: phone.credential });
    expect(pair.body.errors?.[0]?.extensions?.code).toBe("NODE_ROUTE_NOT_PERMITTED");
  });

  it("NAS-10 a revoked phone is refused 403 REMOTE_ACCESS_DEVICE_REVOKED", async () => {
    const phone = await pairPhone("Lost Phone");
    expect((await asOwner({ method: "DELETE", url: `/rest/remote-access/devices/${encodeURIComponent(phone.device.deviceId)}` })).statusCode).toBe(200);
    expect(await graphql("{ __typename }", {}, { credential: phone.credential }))
      .toMatchObject({ statusCode: 403, body: { code: "REMOTE_ACCESS_DEVICE_REVOKED" } });
  });

  it("NAS-12 a stranger on the owner's allowed network, without or with a made-up credential, gets 401 and nothing runs (autobyteus-436 PROBE-01 P3)", async () => {
    const createWorkspace = "mutation($input: CreateWorkspaceInput!) { createWorkspace(input: $input) { workspaceId } }";
    for (const credential of [undefined, MADE_UP_OWNER_CREDENTIAL]) {
      const expected = credential ? "NODE_CREDENTIAL_INVALID" : "NODE_CREDENTIAL_REQUIRED";
      expect(await graphql("{ __typename }", {}, { from: ALLOWED_NETWORK_CLIENT, credential }))
        .toMatchObject({ statusCode: 401, body: { code: expected } });
      expect(await graphql(createWorkspace, { input: { rootPath: outsideDir } }, { from: ALLOWED_NETWORK_CLIENT, credential }))
        .toMatchObject({ statusCode: 401, body: { code: expected } });
      expect(await inject({ method: "GET", url: "/rest/workspaces/ws_any/content?path=secret.txt", from: ALLOWED_NETWORK_CLIENT, credential }))
        .toMatchObject({ statusCode: 401, body: { code: expected } });
    }
    const workspaces = await graphql("{ workspaces { workspaceRootPath } }", {}, { credential: started.ownerCredential });
    expect(JSON.stringify(workspaces.body)).not.toContain(outsideDir);
  });

  it("NAS-13 NAS-48 guessed setup and phone pairing codes are refused 401, and a guessed pairing grant 403", async () => {
    const guess = randomBytes(18).toString("base64url");
    expect(await inject({ method: "POST", url: "/rest/node-access/setup-exchanges", from: ALLOWED_NETWORK_CLIENT, payload: { setupCode: guess, desktopName: "x" } }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_SETUP_CODE_INVALID" } });
    const phoneGuess = await inject({ method: "POST", url: "/rest/remote-access/pairing-exchanges", from: ALLOWED_NETWORK_CLIENT,
      payload: { pairingCode: guess, serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", deviceName: "Guess" } });
    expect(phoneGuess.statusCode, JSON.stringify(phoneGuess.body)).toBe(401);
    expect(await inject({ method: "POST", url: "/rest/remote/pair", from: ALLOWED_NETWORK_CLIENT,
      payload: { nodeId: "srv_guesser_000000000000000000000000", name: "guesser", publicKey: testNodeKey().publicKeyText, addresses: ["http://198.51.100.8:8000"], grant: guess } }))
      .toMatchObject({ statusCode: 403, body: { code: "PAIRING_GRANT_INVALID" } });
    const peers = await graphql("{ peerNodes { nodeId } }", {}, { credential: started.ownerCredential });
    expect(peers.body.data.peerNodes.map((peer: { nodeId: string }) => peer.nodeId)).not.toContain("srv_guesser_000000000000000000000000");
  });

  it("NAS-20 a paired peer's signed request passes the gate to the peer gateway", async () => {
    const body = peerMessage(PEER_A.nodeId, "collabmsg_nas_20");
    const answer = await inject({ method: "POST", url: "/rest/remote/messages", payload: body, headers: await signedHeaders(PEER_A, "POST", "/rest/remote/messages", body) });
    expect(answer.statusCode, JSON.stringify(answer.body)).toBe(200);
    expect(answer.body).toMatchObject({ nodeId: ownNodeId });
  });

  it("NAS-20 a peer behind a gateway at a base path (company address): the signature covers the route the node receives", async () => {
    // A gateway that serves the node at /autobyteus and strips that base path, as a company reverse proxy does.
    const port = Number(started.mainUrl.port);
    const gateway = http.createServer((request, response) => {
      if (!request.url?.startsWith("/autobyteus/")) { response.writeHead(404).end(); return; }
      const upstream = http.request({ host: THIS_COMPUTER, port, method: request.method, path: request.url.slice("/autobyteus".length),
        headers: { ...request.headers, host: `127.0.0.1:${port}` } }, (answer) => {
        response.writeHead(answer.statusCode ?? 502, answer.headers);
        answer.pipe(response);
      });
      request.pipe(upstream);
    });
    await new Promise<void>((resolve) => gateway.listen(0, THIS_COMPUTER, () => resolve()));
    try {
      const gatewayUrl = `http://127.0.0.1:${(gateway.address() as { port: number }).port}/autobyteus`;
      // This test acts as PEER_A's node: its client signs with PEER_A's node key, whose public half the node holds.
      const thisNodeSeenFromPeerA = { nodeId: ownNodeId, name: "via-gateway", address: gatewayUrl, addedAt: new Date().toISOString(), paired: true, machine: null, account: null, provider: null, relation: "own" as const, computer: false };
      const client = new PeerClient({
        peers: { findByName: async () => thisNodeSeenFromPeerA, findByNodeId: async () => thisNodeSeenFromPeerA },
        signer: testSigner(PEER_A.key), connector: testConnector(),
        ownNodeId: async () => PEER_A.nodeId,
      });
      await expect(client.checkAvailability(ownNodeId)).resolves.toEqual({ accepted: true });
    } finally {
      await new Promise<void>((resolve) => gateway.close(() => resolve()));
    }
  });

  it("NAS-21 a request claiming a peer's node ID without its signature, or signed with another node's key, gets 401", async () => {
    const body = peerMessage(PEER_A.nodeId, "collabmsg_nas_21");
    expect(await inject({ method: "POST", url: "/rest/remote/messages", payload: body }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_REQUIRED" } });
    const forged = await signedHeaders({ nodeId: PEER_A.nodeId, key: testNodeKey() }, "POST", "/rest/remote/messages", body);
    expect(await inject({ method: "POST", url: "/rest/remote/messages", payload: body, headers: forged }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_INVALID" } });
  });

  it("NAS-22 a replayed peer request, or one signed more than 300 s ago, gets 401", async () => {
    const body = peerMessage(PEER_A.nodeId, "collabmsg_nas_22");
    const headers = await signedHeaders(PEER_A, "POST", "/rest/remote/messages", body);
    expect((await inject({ method: "POST", url: "/rest/remote/messages", payload: body, headers })).statusCode).toBe(200);
    expect(await inject({ method: "POST", url: "/rest/remote/messages", payload: body, headers }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_INVALID" } });
    const stale = await signedHeaders(PEER_A, "POST", "/rest/remote/messages", body, { now: new Date(Date.now() - 301_000) });
    expect(await inject({ method: "POST", url: "/rest/remote/messages", payload: body, headers: stale }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_INVALID" } });
  });

  it("NAS-23 a peer paired before node keys (no key) gets 401 until it pairs again", async () => {
    const body = peerMessage(PEER_BEFORE_MODEL.nodeId, "collabmsg_nas_23");
    const headers = await signedHeaders({ nodeId: PEER_BEFORE_MODEL.nodeId, key: testNodeKey() }, "POST", "/rest/remote/messages", body);
    expect(await inject({ method: "POST", url: "/rest/remote/messages", payload: body, headers }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_INVALID" } });
    const peers = await graphql("{ peerNodes { nodeId paired } }", {}, { credential: started.ownerCredential });
    expect(peers.body.data.peerNodes).toEqual(expect.arrayContaining([{ nodeId: PEER_BEFORE_MODEL.nodeId, paired: false }, { nodeId: PEER_A.nodeId, paired: true }]));
  });

  it("NAS-99 NAS-100 NAS-101 (autobyteus-834) only an own node's signed request reaches an extension here, by message or stream", async () => {
    const message = (fromNodeId: string) => JSON.stringify({ fromNodeId, toNodeId: ownNodeId, extensionId: "shared-file-system", input: { kind: "share" } });
    const stream = (fromNodeId: string) => "/rest/remote/extension-streams?" + new URLSearchParams({
      fromNodeId, toNodeId: ownNodeId, extensionId: "shared-file-system", certificate: "c".repeat(43),
    }).toString();
    const asPeer = async (peer: { nodeId: string; key: TestNodeKey }) => ({
      message: await inject({ method: "POST", url: "/rest/remote/extension-messages", payload: message(peer.nodeId),
        headers: await signedHeaders(peer, "POST", "/rest/remote/extension-messages", message(peer.nodeId)) }),
      stream: await inject({ method: "GET", url: stream(peer.nodeId), headers: await signedHeaders(peer, "GET", stream(peer.nodeId), null) }),
    });
    // NAS-99: an own node passes the gate and the own-node check; this node has no extension to give it.
    const own = await asPeer(PEER_A);
    expect(own.message).toMatchObject({ statusCode: 200, body: { accepted: false, code: "EXTENSION_NOT_INSTALLED" } });
    expect(own.stream).toMatchObject({ statusCode: 403, body: { accepted: false, code: "EXTENSION_NOT_INSTALLED" } });
    // NAS-100: a teammate's node is refused before any extension is asked.
    const teammate = await asPeer(PEER_B);
    expect(teammate.message).toMatchObject({ statusCode: 200, body: { accepted: false, code: "NOT_AN_OWN_NODE" } });
    expect(teammate.stream).toMatchObject({ statusCode: 403, body: { accepted: false, code: "NOT_AN_OWN_NODE" } });
    // NAS-101: no credential, a phone and the owner are refused as for every peer route, also as a real upgrade.
    const phone = await pairPhone("NAS-101 phone");
    for (const [credential, statusCode, code] of [
      [undefined, 401, "NODE_CREDENTIAL_REQUIRED"], [phone.credential, 403, "NODE_ROUTE_NOT_PERMITTED"], [started.ownerCredential, 403, "NODE_ROUTE_NOT_PERMITTED"],
    ] as const) {
      expect(await inject({ method: "POST", url: "/rest/remote/extension-messages", payload: message(PEER_A.nodeId), credential }))
        .toMatchObject({ statusCode, body: { code } });
      expect(await inject({ method: "GET", url: stream(PEER_A.nodeId), credential })).toMatchObject({ statusCode, body: { code } });
      expect(await rawUpgrade(stream(PEER_A.nodeId), credential ? { authorization: `Bearer ${credential}` } : {}))
        .toEqual({ kind: "refused", status: statusCode });
    }
  });

  it("NAS-24 a peer's signature opens only /rest/remote/*: elsewhere 403 NODE_ROUTE_NOT_PERMITTED", async () => {
    const query = JSON.stringify({ query: "{ __typename }" });
    expect(await inject({ method: "POST", url: "/graphql", payload: query, headers: await signedHeaders(PEER_A, "POST", "/graphql", query) }))
      .toMatchObject({ statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    expect(await inject({ method: "GET", url: "/rest/node-access/owner-credentials", headers: await signedHeaders(PEER_A, "GET", "/rest/node-access/owner-credentials", null) }))
      .toMatchObject({ statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    // autobyteus-950 QR-001: a teammate's node cannot make itself one of the owner's.
    const mark = JSON.stringify({ query: `mutation { markPeerNodeOwn(nodeId: "${PEER_B.nodeId}") { relation } }` });
    expect(await inject({ method: "POST", url: "/graphql", payload: mark, headers: await signedHeaders(PEER_B, "POST", "/graphql", mark) }))
      .toMatchObject({ statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    const peers = await graphql("{ peerNodes { nodeId relation } }", {}, { credential: started.ownerCredential });
    expect(peers.body.data.peerNodes).toEqual(expect.arrayContaining([{ nodeId: PEER_B.nodeId, relation: "teammate" }]));
  });

  it("NAS-36 a request signed for another node, presented to this node, gets 401", async () => {
    const body = peerMessage(PEER_A.nodeId, "collabmsg_nas_36");
    const headers = await signedHeaders(PEER_A, "POST", "/rest/remote/messages", body, { toNodeId: "srv_someone_else_000000000000000000000" });
    expect(await inject({ method: "POST", url: "/rest/remote/messages", payload: body, headers }))
      .toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_INVALID" } });
  });

  it("NAS-38 a peer request whose body changed in transit gets 401 before any handler runs", async () => {
    const signedBody = peerMessage(PEER_A.nodeId, "collabmsg_nas_38");
    const changedBody = signedBody.replace('"content":"x"', '"content":"changed in transit"');
    expect(changedBody).not.toBe(signedBody);
    const answer = await inject({ method: "POST", url: "/rest/remote/messages", payload: changedBody, headers: await signedHeaders(PEER_A, "POST", "/rest/remote/messages", signedBody) });
    expect(answer).toMatchObject({ statusCode: 401, body: { code: "NODE_CREDENTIAL_INVALID" } });
    expect(answer.body.nodeId, "the peer gateway did not answer").toBeUndefined();
  });

  it("NAS-37 removing a peer closes its open run-observation socket at once with 4403 PEER_UNPAIRED", async () => {
    const held = await holdSocket("/rest/remote/run-observations", await signedHeaders(PEER_B, "GET", "/rest/remote/run-observations", null));
    const removedAt = Date.now();
    const removed = await graphql("mutation($id: String!) { unpairPeerNode(nodeId: $id) }", { id: PEER_B.nodeId }, { credential: started.ownerCredential });
    expect(removed.body.data?.unpairPeerNode, JSON.stringify(removed.body)).toBe(true);
    const closed = await held.closed;
    expect({ code: closed.code, reason: closed.reason }).toEqual({ code: 4403, reason: "PEER_UNPAIRED" });
    expect(closed.at - removedAt).toBeLessThanOrEqual(2_000);
  });

  it("NAS-26 a memory sync source credential opens the memory sync hub routes and nothing else", async () => {
    const hub = await graphql(
      "mutation($input: UpdateMemoryHubConfigInput!) { updateMemoryHubConfig(input: $input) { oneTimePlaintextToken } }",
      { input: { enabled: true, advertisedHubBaseUrl: "http://127.0.0.1:8000" } },
      { credential: started.ownerCredential },
    );
    expect(hub.body.errors, JSON.stringify(hub.body)).toBeUndefined();
    const token = String(hub.body.data?.updateMemoryHubConfig?.oneTimePlaintextToken);
    expect(token).toMatch(/^mhub_/);
    secrets.push(token);
    const health = await inject({ method: "GET", url: "/rest/memory-sync/v1/health?memorySyncSourceId=nas-source", credential: token });
    expect([401, 403], JSON.stringify(health.body)).not.toContain(health.statusCode);
    expect(await graphql("{ __typename }", {}, { credential: token })).toMatchObject({ statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    expect(await inject({ method: "GET", url: "/rest/node-access/owner-credentials", credential: token }))
      .toMatchObject({ statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
  });

  it("NAS-83 a vault client the node's network admission refuses lists and reads the shared keys over the node's own TLS, and is admitted to nothing else", async () => {
    const grant = await vaultGrant("NAS-83 client");
    // One computer has no address its own node refuses, so admission itself says no, as for a client outside the
    // admitted networks. Only the gate's rule for the two shared reads over node TLS can then let a request through.
    const admits = vi.spyOn(NetworkAdmission.prototype, "admits").mockResolvedValue(false);
    try {
      const target = {
        address: `https://${THIS_COMPUTER}:${started.mainUrl.port}`, access: grant.access, name: "Follower", fingerprintOnly: true,
      };
      const list = await requestSharedVault(target) as { keyrings: Array<{ id: string; inUse: string }> };
      const ring = list.keyrings.find((item) => item.id === SHARED_RING)!;
      const read = await requestSharedVault({ ...target, read: { keyring: SHARED_RING, keyId: ring.inUse } }) as { value: string };
      expect(read.value === SHARED_VALUE).toBe(true);
      // The same client, grant and TLS get nowhere else, and without the node's TLS the two reads are refused too.
      const refused = { statusCode: 403, body: { code: "NODE_NETWORK_REFUSED" } };
      const headers = { authorization: `Bearer ${grant.bearer}` };
      expect(await overNodeTls("GET", "/rest/health", headers)).toMatchObject(refused);
      expect(await overNodeTls("GET", "/rest/vault", headers)).toMatchObject(refused);
      expect(await overNodeTls("POST", "/graphql", headers, { query: "{ __typename }" })).toMatchObject(refused);
      expect(await inject({ method: "GET", url: "/rest/vault/shared/keyrings", credential: grant.bearer })).toMatchObject(refused);
    } finally {
      admits.mockRestore();
    }
  });

  it("NAS-84 without a valid vault grant the same two reads give no list and no key", async () => {
    const grant = await vaultGrant("NAS-84 client");
    const revoked = await vaultGrant("NAS-84 revoked client");
    expect((await asOwner({ method: "DELETE", url: `/rest/vault/sharing/access-keys/${revoked.recordId}` })).statusCode).toBe(200);
    const phone = await pairPhone("NAS-84 Phone");
    const keyId = (await sharedKeyring())!.inUse;
    const reads = (headers: Record<string, string>) => Promise.all([
      overNodeTls("GET", "/rest/vault/shared/keyrings", headers),
      overNodeTls("POST", "/rest/vault/shared/read", headers, { keyring: SHARED_RING, keyId }),
    ]);
    const bearer = (credential: string) => ({ authorization: `Bearer ${credential}` });
    for (const [client, headers, status] of [
      ["no credential", {}, 401],
      ["a made-up access key", bearer(`vak_${randomBytes(32).toString("base64url")}`), 401],
      ["a revoked access key", bearer(revoked.bearer), 401],
      ["a made-up owner credential", bearer(MADE_UP_OWNER_CREDENTIAL), 401],
      ["the owner's credential", bearer(started.ownerCredential), 403],
      ["a phone credential", bearer(phone.credential), 403],
    ] as const) {
      for (const answer of await reads(headers)) {
        expect(answer.statusCode, client).toBe(status);
        expect(answer.body.keyrings, client).toBeUndefined();
        expect(answer.body.value, client).toBeUndefined();
        expect(JSON.stringify(answer.body).includes(SHARED_VALUE), client).toBe(false);
      }
    }
    // Only the grant opens them.
    expect((await reads(bearer(grant.bearer))).map((answer) => answer.statusCode)).toEqual([200, 200]);
  });

  it("NAS-85 a vault client with a valid grant is refused Key Vault management, every other route and every socket", async () => {
    const grant = await vaultGrant("NAS-85 client");
    const before = await sharedKeyring();
    for (const [method, url, payload] of [
      ["GET", "/rest/vault"],
      ["GET", "/rest/vault/others"],
      ["GET", "/rest/vault/sharing"],
      ["POST", `/rest/vault/keyrings/${SHARED_RING}/keys`, { label: "Planted", value: "planted" }],
      ["DELETE", `/rest/vault/keyrings/${SHARED_RING}/keys/${before!.inUse}`],
      ["PUT", "/rest/vault/sharing", { sharing: false }],
      ["POST", "/rest/vault/sharing/access-keys", { name: "Another" }],
      ["DELETE", `/rest/vault/sharing/access-keys/${grant.recordId}`],
      ["DELETE", "/rest/vault/connection"],
      ["POST", "/graphql", { query: "{ __typename }" }],
      ["GET", "/rest/node-access/owner-credentials"],
      ["GET", "/rest/mcp-gateway/token"],
      ["POST", "/rest/remote/messages", {}],
      ["GET", "/rest/memory-sync/v1/health?memorySyncSourceId=nas-source"],
      ["GET", "/rest/computers"],
    ] as const) {
      expect(await inject({ method, url, credential: grant.bearer, ...(payload ? { payload } : {}) }), `${method} ${url}`)
        .toMatchObject({ statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    }
    const headers = { Authorization: `Bearer ${grant.bearer}` };
    expect(await rawUpgrade("/graphql", headers)).toEqual({ kind: "refused", status: 403 });
    for (const pathname of ["/ws/terminal/session_any", "/ws/projects", "/rest/vault/shared/keyrings"]) {
      expect((await rawUpgrade(pathname, headers)).kind, pathname).not.toBe("open");
    }
    expect(await rawUpgrade("/ws/projects", headers)).toEqual({ kind: "closed", code: 4403, reason: "NODE_ROUTE_NOT_PERMITTED" });
    expect(await sharedKeyring()).toEqual(before);
    expect((await asOwner({ method: "GET", url: "/rest/vault/sharing" })).body.sharing).toBe(true);
  });

  it("NAS-86 a phone credential is refused every Key Vault view and write at /rest/vault, and the vault stays as it was", async () => {
    const grant = await vaultGrant("Phone case client");
    const phone = await pairPhone("Vault Phone");
    const state = async () => ({ keyring: await sharedKeyring(), sharing: (await asOwner({ method: "GET", url: "/rest/vault/sharing" })).body });
    const before = await state();
    const keys = `/rest/vault/keyrings/${SHARED_RING}/keys`;
    const accessKeys = "/rest/vault/sharing/access-keys";
    for (const [method, url, payload] of [
      ["GET", "/rest/vault"],
      ["GET", "/rest/vault/others"],
      ["GET", "/rest/vault/sharing"],
      ["POST", keys, { label: "Planted", value: "planted" }],
      ["PATCH", `${keys}/${before.keyring!.inUse}`, { label: "Renamed" }],
      ["DELETE", `${keys}/${before.keyring!.inUse}`],
      ["PUT", `/rest/vault/keyrings/${SHARED_RING}/in-use`, { keyId: before.keyring!.inUse }],
      ["PUT", "/rest/vault/others", {}],
      ["PUT", "/rest/vault/sharing", { sharing: false }],
      ["POST", accessKeys, { name: "Another" }],
      ["PATCH", `${accessKeys}/${grant.recordId}`, { name: "Renamed" }],
      ["DELETE", `${accessKeys}/${grant.recordId}`],
      ["PUT", "/rest/vault/connection", {}],
      ["DELETE", "/rest/vault/connection"],
      ["POST", "/rest/vault/connection/check"],
    ] as const) {
      expect(await inject({ method, url, credential: phone.credential, ...(payload ? { payload } : {}) }), `${method} ${url}`)
        .toMatchObject({ statusCode: 403, body: { code: "NODE_ROUTE_NOT_PERMITTED" } });
    }
    expect(await state()).toEqual(before);
  });

  it("NAS-31 the node keeps no credential in its environment: a process it spawns sees none", () => {
    expect(process.env.AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL).toBeUndefined();
    const child = spawnSync(process.execPath, ["-e", "process.stdout.write(JSON.stringify(process.env))"], { env: process.env, encoding: "utf8" });
    expect(child.status).toBe(0);
    expect(child.stdout).not.toContain("AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL");
    for (const secret of secrets) expect(child.stdout.includes(secret)).toBe(false);
  });

  it("NAS-29 every refusal was logged as one line with its code, redacted route and client address, and no credential, code or secret is in any output line", () => {
    const refusals = output.filter((line) => line.startsWith("Node request refused "));
    expect(refusals.length).toBeGreaterThan(10);
    for (const line of refusals) expect(line).toMatch(/^Node request refused [A-Z_]+ \S+ from \S+/);
    expect(refusals.some((line) => line.includes(`NODE_NETWORK_REFUSED /graphql from ${CAFE_CLIENT}`))).toBe(true);
    expect(refusals.some((line) => line.includes(`NODE_CREDENTIAL_REQUIRED /graphql from ${ALLOWED_NETWORK_CLIENT}`))).toBe(true);
    const leaked = secrets.filter((secret) => output.some((line) => line.includes(secret)));
    expect(leaked.length, "secrets found in output").toBe(0);
  });
});
