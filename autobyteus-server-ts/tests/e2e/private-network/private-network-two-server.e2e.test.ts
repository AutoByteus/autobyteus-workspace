import { createPrivateKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { buildE2eClientCommandIds } from "../helpers/websocket-command-helpers.js";
import { buildTestPackage } from "../../fixtures/extension-packages.js";
import { startFakeNetworkRelay, type FakeNetworkRelay } from "../../helpers/fake-network-relay.js";
import { PeerRequestSigner } from "../../../src/remote-collaboration/channel/peer-request-signer.js";
import { thisPlatform } from "../../../src/extensions/domain/extension-description.js";

/**
 * Private Network between two real servers (autobyteus-661 T-4; design DS-2, DS-3, DS-6; contract §1, §2, §4, §5;
 * node access model NAS-47, NAS-54). The AutoByteus Network program does not exist yet (T-2), so each node plays it with
 * what the node itself would run: a stand-in **extension** that `provides: "private-network"` (installed through each
 * node's real Extension Manager from a catalog this test signs and serves), whose `status`, `machines` and `relay`
 * actions answer from a file the test writes, and a stand-in **network relay** per node (`fake-network-relay.ts`): an
 * HTTP CONNECT proxy that opens each tunnel into the other node's real caller socket and first writes the caller line
 * that node's program would write (the asking machine). Everything else is the product: the caller socket listener, the
 * gate, admission, the verifier's machine rule, the role, FoundNodes, the connector, pairing and every sender.
 *
 * Machines of the test network: a = node A at 100.64.0.1 (machine-a), b = node B at 100.64.0.2 (machine-b), both on the
 * owner's account; t = an online machine with no AutoByteus (100.64.0.9; its tunnel fails); x = a machine that is not
 * A, used to present A's key from another machine (NAS-47). The cases run in order on the same two nodes:
 *
 * - PN-01 the role: each node's provider is On and gets `ctx.privateNetwork` (its own caller socket, its port); a second
 *   `provides: private-network` extension installs Off and is refused On (`EXTENSION_ROLE_TAKEN`).
 * - PN-02 `GET /rest/private-network/relay` (NAS-54): owner 200 `{port, credential}` with `no-store`; a phone 403; a
 *   credential the node never issued 401; 502 while the extension cannot answer; 409 without a provider.
 * - PN-03 `POST /rest/remote/info` and FoundNodes (AC-003): not visible → B is not found and its info is Fastify's exact
 *   404 over the private network; Visible on → found by A (mine) and A by B (someone else's), the machine without a node
 *   left out; info answers only on the network the node is visible on (not on its own port); "Visible on my local
 *   network" is refused while the node does not accept its local network; Visible off → gone at the next look. Nothing
 *   here announces on the real local network (the local switch is never turned on; see the gated mDNS integration test).
 * - PN-04 one click over the private network (contract §3 case 1, DS-3): a grant for A's node and machine; both records
 *   keep the other's machine and the address the network gives; signed requests both ways through each relay.
 * - PN-05 NAS-47: A's own key presented from another machine is refused; from machine-a it is taken.
 * - PN-06 a machine record without a relay is unavailable with the reason, never reached directly.
 * - PN-07 Pair → Accept over the private network (contract §3 case 2): after Unpair (signed `unpaired` through the relay),
 *   B's owner sees "added by" the network's account and the machine; Accept stores both with their machines.
 * - PN-08 (scripted AGY runtime; `RUN_AGY_FAILURE_E2E=1` and `ANTIGRAVITY_CLI_COMMAND`, as the two-server suite): a
 *   delegation from A to B, messages both ways, and A's run view of B's run (`/ws/peer-run`), all through the relays.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build`. macOS or Linux (Unix caller socket; the Windows pipe has its own
 * runner job). Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" [RUN_AGY_FAILURE_E2E=1 \
 *     ANTIGRAVITY_CLI_COMMAND="$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs"] \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/private-network/private-network-two-server.e2e.test.ts --no-watch
 */

const serverRoot = path.resolve(import.meta.dirname, "../../..");
const appEntry = path.join(serverRoot, "dist", "app.js");
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const agy = process.env.RUN_AGY_FAILURE_E2E === "1" && Boolean(cli) && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const MODEL = "gemini-3.8-flash-low";
const ACCOUNT = "owner@example.com";
const TEAMMATE = "bob@example.com";
const IP = { a: "100.64.0.1", b: "100.64.0.2", t: "100.64.0.9" } as const;
const PRIVATE = { a: `http://${IP.a}:8000`, b: `http://${IP.b}:8000` } as const;

type Json = Record<string, any>;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(what: string, check: () => Promise<T | null | undefined | false>, ms = 30_000): Promise<T> => {
  const end = Date.now() + ms;
  let last: unknown;
  while (Date.now() < end) {
    try { const value = await check(); if (value) return value; } catch (error) { last = error; }
    await sleep(300);
  }
  throw new Error(`Timed out: ${what}${last ? ` (${String(last)})` : ""}`);
};
const freePort = () => new Promise<number>((resolve) => {
  const server = net.createServer();
  server.listen(0, "127.0.0.1", () => { const { port } = server.address() as net.AddressInfo; server.close(() => resolve(port)); });
});

/** The stand-in network program's server part: its role actions answer from the file the test writes for its node. */
const STANDIN_SERVER = `import fs from "node:fs/promises";
const read = async () => JSON.parse(await fs.readFile(process.env.PN_STANDIN_FILE, "utf8"));
export default {
  async install() {},
  async start(ctx) { await fs.writeFile(process.env.PN_STANDIN_FILE + ".ctx.json", JSON.stringify(ctx.privateNetwork ?? null)); },
  async status() { return { ready: true, message: "Ready." }; },
  async stop() {},
  actions: {
    async status() { return (await read()).status; },
    async machines() { return (await read()).machines; },
    async relay() { const file = await read(); if (file.relayFails) throw new Error("the relay is not running"); return file.relay; },
  },
};`;
const describeStandin = (id: string) => ({ id, name: id === "pn-standin" ? "Network Stand-in" : "Second Network Stand-in",
  description: "API/E2E stand-in for the AutoByteus Network program (autobyteus-661).", version: "1.0.0", contractVersion: 1,
  offeredOn: "every-node", platforms: [thisPlatform()], provides: "private-network" });

/** The catalog of this test: both stand-ins, signed with a throwaway key, on loopback. */
const startCatalog = async () => {
  const keys = generateKeyPairSync("ed25519");
  const files = new Map<string, Buffer>();
  const server = http.createServer((request, response) => {
    const body = files.get(new URL(request.url ?? "/", "http://x").pathname.slice(1));
    response.statusCode = body ? 200 : 404;
    response.end(body ?? "");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as net.AddressInfo).port}`;
  const entries = [];
  for (const id of ["pn-standin", "pn-standin-two"]) {
    const description = describeStandin(id);
    const built = await buildTestPackage({ description: description as never, serverSource: STANDIN_SERVER });
    files.set(`${id}.tar.gz`, built.bytes);
    entries.push({ ...description, packageUrl: `${base}/${id}.tar.gz`, sha256: built.sha256 });
  }
  const catalog = Buffer.from(JSON.stringify({ extensions: entries }));
  files.set("extensions-catalog.json", catalog);
  files.set("extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
  return { url: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
};

class Node {
  child: ChildProcess | null = null;
  nodeId = "";
  port = 0;
  readonly logs: string[] = [];
  readonly dataDir: string; readonly home: string; readonly workspace: string; readonly standinFile: string;
  constructor(readonly name: "a" | "b", readonly root: string, readonly env: NodeJS.ProcessEnv) {
    this.dataDir = path.join(root, name, "data");
    this.home = path.join(root, name, "home");
    this.workspace = path.join(root, name, "ws");
    this.standinFile = path.join(root, name, "standin.json");
  }
  get baseUrl() { return `http://127.0.0.1:${this.port}`; }
  get callerSocket() { return path.join(this.dataDir, "private-network", "caller.sock"); }
  async start(): Promise<void> {
    this.port ||= await freePort();
    for (const dir of [this.dataDir, this.home, this.workspace]) fs.mkdirSync(dir, { recursive: true });
    const envFile = path.join(this.dataDir, ".env");
    if (!fs.existsSync(envFile)) fs.writeFileSync(envFile, `AUTOBYTEUS_SERVER_HOST=${this.baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
    const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: this.home, TMPDIR: process.env.TMPDIR, APP_ENV: "test", LOG_LEVEL: "WARN",
      HTTP_ACCESS_LOG_MODE: "off", AUTOBYTEUS_SERVER_HOST: this.baseUrl, PN_STANDIN_FILE: this.standinFile,
      ...(agy ? { ANTIGRAVITY_CLI_COMMAND: cli, AGY_FAKE_CASE: "linked_skills" } : {}), ...this.env };
    const child = spawn(process.execPath, [appEntry, "--host", "127.0.0.1", "--port", String(this.port), "--data-dir", this.dataDir],
      { cwd: serverRoot, env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    const collect = (chunk: Buffer) => { this.logs.push(...chunk.toString("utf8").split(/\r?\n/).filter(Boolean)); while (this.logs.length > 400) this.logs.shift(); };
    child.stdout?.on("data", collect);
    child.stderr?.on("data", collect);
    this.child = child;
    await until(`${this.name} health`, async () => {
      if (child.exitCode !== null) throw new Error(`${this.name} exited ${child.exitCode}: ${this.logs.slice(-30).join("\n")}`);
      return (await fetch(`${this.baseUrl}/rest/health`).catch(() => null))?.ok;
    }, 120_000);
    this.nodeId = ((await (await fetch(`${this.baseUrl}/rest/remote-access/status`)).json()) as Json).nodeId;
  }
  async stop(): Promise<void> {
    const child = this.child;
    if (!child || child.exitCode !== null) return;
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill("SIGTERM");
    await Promise.race([exited, sleep(15_000)]);
    if (child.exitCode === null) child.kill("SIGKILL");
  }
  async gqlRaw(query: string, variables?: Json): Promise<{ data?: Json; errors?: Json[] }> {
    return (await fetch(`${this.baseUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) })).json() as never;
  }
  async gql(query: string, variables?: Json): Promise<Json> {
    const body = await this.gqlRaw(query, variables);
    if (body.errors?.length) throw new Error(`${this.name}: ${JSON.stringify(body.errors)}`);
    return body.data!;
  }
  writeStandin(value: Json) { fs.mkdirSync(path.dirname(this.standinFile), { recursive: true }); fs.writeFileSync(this.standinFile, JSON.stringify(value)); }
  nodeKey(): KeyObject { return createPrivateKey(fs.readFileSync(path.join(this.dataDir, "remote-collaboration", "node-key.pem"), "utf8")); }
}

const errorOf = (answer: { errors?: Json[] }) => answer.errors?.[0] ? { code: answer.errors[0].extensions?.code, message: answer.errors[0].message } : null;
const EXT_FIELDS = "id state enabled ready message";
const extension = async (node: Node, id: string) => ((await node.gql(`query{ extensions(refreshCatalog: true){ catalog extensions{ ${EXT_FIELDS} } } }`))
  .extensions.extensions as Json[]).find((item) => item.id === id) ?? null;
const PEER = "nodeId name address machine account relation paired";
const peerOf = async (node: Node, other: Node) => ((await node.gql(`query{ peerNodes{ ${PEER} } }`)).peerNodes as Json[]).find((p) => p.nodeId === other.nodeId) ?? null;
const found = async (node: Node) => (await node.gql("query{ foundNodes{ privateNetwork{ state message nodes{ nodeId name address mine machine{ id name account sharedBy } } } } }"))
  .foundNodes.privateNetwork;
const signedBothWays = async (a: Node, b: Node) => {
  const read = async (from: Node, to: Node) => (await from.gql("query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } peerNodeOffer(nodeId:$n){ refusalCode } }", { n: to.nodeId }));
  return { aToB: await read(a, b), bToA: await read(b, a) };
};
const visible = (node: Node, change: Json) => node.gql("mutation($p:Boolean,$l:Boolean){ setNodeVisibility(privateNetwork:$p, localNetwork:$l){ privateNetwork localNetwork } }",
  { p: change.privateNetwork ?? null, l: change.localNetwork ?? null });
const FASTIFY_404 = { message: "Route POST:/rest/remote/info not found", error: "Not Found", statusCode: 404 };

/** One HTTP request through a relay's CONNECT tunnel to `authority`, as the network program carries it. */
const viaRelay = (relay: FakeNetworkRelay, authority: string, request: { method: string; path: string; headers?: Json; body?: string }) =>
  new Promise<{ status: number; body: Json | string }>((resolve, reject) => {
    const connect = http.request({ host: "127.0.0.1", port: relay.port, method: "CONNECT", path: authority,
      headers: { "proxy-authorization": `Basic ${Buffer.from(`autobyteus:${relay.credential}`).toString("base64")}` } });
    connect.on("connect", (answer, socket) => {
      if (answer.statusCode !== 200) { socket.destroy(); reject(new Error(`CONNECT ${authority}: ${answer.statusCode}`)); return; }
      const inner = http.request({ createConnection: () => socket, host: authority.split(":")[0], method: request.method, path: request.path,
        headers: { host: authority, ...(request.body ? { "content-type": "application/json" } : {}), ...request.headers } }, (response) => {
        const parts: Buffer[] = [];
        response.on("data", (chunk) => parts.push(chunk));
        response.on("end", () => { const text = Buffer.concat(parts).toString("utf8"); let body: Json | string = text; try { body = JSON.parse(text); } catch { /* text */ }
          socket.destroy(); resolve({ status: response.statusCode ?? 0, body }); });
      });
      inner.on("error", reject);
      inner.end(request.body ?? undefined);
    });
    connect.on("error", reject);
    connect.end();
  });

describe.skipIf(process.platform === "win32")("Private Network between two real servers (stand-in program; autobyteus-661 T-4)", () => {
  let root = "";
  let a!: Node, b!: Node;
  let relayA!: FakeNetworkRelay, relayB!: FakeNetworkRelay, relayX!: FakeNetworkRelay;
  let catalog!: Awaited<ReturnType<typeof startCatalog>>;
  const sockets: WebSocket[] = [];
  const caller = (machine: string, ip: string) => Object.freeze({ machine, account: ACCOUNT, ip });
  const machines = (asSeenBy: "a" | "b") => [
    { name: "alpha-machine", ip: IP.a, id: "machine-a", account: asSeenBy === "b" ? TEAMMATE : ACCOUNT, online: true },
    { name: "beta-machine", ip: IP.b, id: "machine-b", account: ACCOUNT, online: true },
    { name: "plain-machine", ip: IP.t, id: "machine-t", account: ACCOUNT, online: true },
    { name: "sleeping-machine", ip: "100.64.0.8", id: "machine-s", account: ACCOUNT, online: false },
  ];
  const joined = (self: "a" | "b", relay: FakeNetworkRelay) => ({
    status: { state: "joined", machine: { name: `${self === "a" ? "alpha" : "beta"}-machine`, ip: IP[self], id: `machine-${self}`, account: ACCOUNT }, message: "On." },
    machines: machines(self), relay: { port: relay.port, credential: relay.credential } });

  beforeAll(async () => {
    if (!fs.existsSync(appEntry)) throw new Error(`Build the server first: ${appEntry} is missing`);
    // A short root: the caller socket path must stay under the Unix socket limit (104 bytes on macOS).
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "pn2s-")));
    catalog = await startCatalog();
    const env = { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem };
    a = new Node("a", root, env);
    b = new Node("b", root, env);
    // Each node's program: its relay reaches the other machine's node through that node's caller socket, as that machine's
    // program hands it over (the caller is the asking machine). relayX is a machine that is not A.
    relayA = await startFakeNetworkRelay({ credential: "relay-a", route: (authority) => authority === `${IP.b}:8000` ? { callerSocket: b.callerSocket, caller: caller("machine-a", IP.a) } : null });
    relayB = await startFakeNetworkRelay({ credential: "relay-b", route: (authority) => authority === `${IP.a}:8000` ? { callerSocket: a.callerSocket, caller: caller("machine-b", IP.b) } : null });
    relayX = await startFakeNetworkRelay({ credential: "relay-x", route: (authority) => authority === `${IP.b}:8000` ? { callerSocket: b.callerSocket, caller: caller("machine-x", "100.64.0.7") } : null });
    a.writeStandin(joined("a", relayA));
    b.writeStandin(joined("b", relayB));
    await Promise.all([a.start(), b.start()]);
    for (const node of [a, b]) {
      expect(node.callerSocket.length, "caller socket path under the Unix limit").toBeLessThan(104);
      await node.gql("mutation{ installExtension(id: \"pn-standin\"){ id state } }");
      await until(`${node.name}: the stand-in on and ready`, async () => { const item = await extension(node, "pn-standin"); return item?.state === "installed" && item.enabled && item.ready && item; }, 60_000);
    }
  }, 300_000);

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    await Promise.all([a?.stop(), b?.stop()]);
    await Promise.all([relayA?.close(), relayB?.close(), relayX?.close(), catalog?.close()]);
    if (root) fs.rmSync(root, { recursive: true, force: true });
  }, 120_000);

  it("PN-01 contract §1 provides / ctx.privateNetwork: the provider gets this node's caller socket and port; a second provider installs Off and is refused On (EXTENSION_ROLE_TAKEN)", async () => {
    for (const node of [a, b]) {
      const ctx = JSON.parse(fs.readFileSync(`${node.standinFile}.ctx.json`, "utf8"));
      expect(ctx).toEqual({ callerSocketPath: node.callerSocket, nodePort: node.port });
      expect(fs.statSync(node.callerSocket).isSocket()).toBe(true);
    }
    await a.gql("mutation{ installExtension(id: \"pn-standin-two\"){ id } }");
    const second = await until("the second provider installed", async () => { const item = await extension(a, "pn-standin-two"); return item?.state === "installed" && item; }, 60_000);
    expect(second.enabled).toBe(false);
    const refused = await a.gqlRaw("mutation{ setExtensionEnabled(id: \"pn-standin-two\", enabled: true){ id enabled } }");
    expect(errorOf(refused)?.code).toBe("EXTENSION_ROLE_TAKEN");
    expect((await extension(a, "pn-standin-two"))?.enabled).toBe(false);
    expect((await extension(a, "pn-standin"))?.enabled).toBe(true);
    await a.gql("mutation{ removeExtension(id: \"pn-standin-two\"){ id } }");
  }, 120_000);

  it("PN-02 NAS-54: the relay route gives the owner {port, credential} with no-store; a phone 403, an unknown credential 401; 502 while the extension cannot answer; 409 without a provider", async () => {
    const owner = await fetch(`${a.baseUrl}/rest/private-network/relay`);
    expect(owner.status).toBe(200);
    expect(owner.headers.get("cache-control")).toContain("no-store");
    expect(await owner.json()).toEqual({ port: relayA.port, credential: relayA.credential });
    // A phone of this node: the owner turns Phone Access on and makes a pairing session; the phone exchanges it.
    await fetch(`${a.baseUrl}/rest/remote-access/settings`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ phoneAccessEnabled: true }) });
    const sessionAnswer = await fetch(`${a.baseUrl}/rest/remote-access/pairing-sessions`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net" }) });
    const session = await sessionAnswer.json() as Json;
    expect(sessionAnswer.status, JSON.stringify(session)).toBe(201);
    const exchange = await fetch(`${a.baseUrl}/rest/remote-access/pairing-exchanges`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ pairingCode: session.payload.pairingCode, serverBaseUrl: String(session.mobileUrl).split("?", 1)[0], deviceName: "Phone" }) });
    const phone = (await exchange.json() as Json).credential as string;
    expect(exchange.status, "phone credential issued").toBe(201);
    expect((await fetch(`${a.baseUrl}/rest/private-network/relay`, { headers: { authorization: `Bearer ${phone}` } })).status).toBe(403);
    // A credential the node never issued (this process attaches the launch credential to every loopback request
    // without its own Authorization, so the refusal of a bad one stands for "no valid credential").
    expect((await fetch(`${a.baseUrl}/rest/private-network/relay`, { headers: { authorization: `Bearer own_${"A".repeat(43)}` } })).status).toBe(401);
    a.writeStandin({ ...joined("a", relayA), relayFails: true });
    const failing = await fetch(`${a.baseUrl}/rest/private-network/relay`);
    expect(failing.status).toBe(502);
    a.writeStandin(joined("a", relayA));
    await a.gql("mutation{ setExtensionEnabled(id: \"pn-standin\", enabled: false){ id } }");
    const none = await fetch(`${a.baseUrl}/rest/private-network/relay`);
    expect({ status: none.status, body: await none.json() }).toMatchObject({ status: 409, body: { code: "PRIVATE_NETWORK_NOT_SET_UP" } });
    await a.gql("mutation{ setExtensionEnabled(id: \"pn-standin\", enabled: true){ id } }");
    await until("a's provider on again", async () => (await fetch(`${a.baseUrl}/rest/private-network/relay`)).status === 200);
  }, 120_000);

  it("PN-03 AC-003, REQ-005, contract §2/§4: Found lists a node only while it is Visible (mine, or someone else's by its account); info answers only on the network the node is visible on, otherwise Fastify's exact 404", async () => {
    const infoOverNetwork = () => viaRelay(relayA, `${IP.b}:8000`, { method: "POST", path: "/rest/remote/info", body: "{}" });
    const infoOverTcp = async () => { const r = await fetch(`${b.baseUrl}/rest/remote/info`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }); return { status: r.status, body: await r.json() }; };
    expect(await infoOverNetwork()).toEqual({ status: 404, body: FASTIFY_404 });
    expect((await found(a))).toMatchObject({ state: "joined", nodes: [] });

    await visible(b, { privateNetwork: true });
    await visible(a, { privateNetwork: true });
    const bName = (await infoOverNetwork()).body as Json;
    expect(bName).toEqual({ nodeId: b.nodeId, name: expect.any(String) });
    // Visible on the private network only: the same route on the node's own port is Fastify's 404.
    expect(await infoOverTcp()).toEqual({ status: 404, body: FASTIFY_404 });
    const onA = await found(a);
    expect(onA.state).toBe("joined");
    expect(onA.nodes).toEqual([{ nodeId: b.nodeId, name: bName.name, address: PRIVATE.b, mine: true,
      machine: { id: "machine-b", name: "beta-machine", account: ACCOUNT, sharedBy: null } }]);
    const onB = await found(b);
    expect(onB.nodes).toEqual([expect.objectContaining({ nodeId: a.nodeId, address: PRIVATE.a, mine: false, machine: expect.objectContaining({ id: "machine-a", account: TEAMMATE }) })]);
    // The machine without AutoByteus was asked and left out; the sleeping one was not asked; this node never asks itself.
    expect(relayA.asked).toContain(`${IP.t}:8000`);
    expect(relayA.asked).not.toContain("100.64.0.8:8000");
    expect(relayA.asked).not.toContain(`${IP.a}:8000`);

    // "Visible on my local network" needs the node to accept its local network first (contract §4b): refused before that,
    // and nothing is announced. The switch is not turned on here: B's real announcer would publish the production type
    // `_autobyteus._tcp` on the real local network of whatever computer runs the suite, where any AutoByteus node browsing
    // would list it. Info's local answer is covered in-process (node-info.test.ts), real announcing with a test-only type
    // by the gated local-network-mdns.integration.test.ts.
    expect(errorOf(await b.gqlRaw("mutation{ setNodeVisibility(localNetwork: true){ localNetwork } }"))?.code).toBe("LOCAL_NETWORK_NOT_ALLOWED");
    expect((await b.gql("query{ nodeVisibility{ privateNetwork localNetwork } }")).nodeVisibility).toEqual({ privateNetwork: true, localNetwork: false });
    // Visible off: gone from Found at the next look, and info over the private network is Fastify's 404 again.
    await visible(b, { privateNetwork: false });
    expect((await found(a)).nodes).toEqual([]);
    expect(await infoOverNetwork()).toEqual({ status: 404, body: FASTIFY_404 });
    expect(await infoOverTcp()).toEqual({ status: 404, body: FASTIFY_404 });
  }, 120_000);

  it("PN-04 contract §3 case 1, DS-3, DS-6: one click over the private network; both records keep the other's machine and private address; signed requests both ways only through each node's relay", async () => {
    const grant = (await b.gql("mutation($n:String!,$m:String){ createPairingGrant(relation:\"own\", forNodeId:$n, forMachine:$m){ grant } }",
      { n: a.nodeId, m: "machine-a" })).createPairingGrant.grant;
    // Tunnels are kept open and reused (the connector's dispatcher keeps its connections): close them, so each step below
    // must open its own through the relay it belongs to.
    relayA.closeTunnels(); relayB.closeTunnels();
    const askedBefore = { a: relayA.asked.length, b: relayB.asked.length };
    const paired = (await a.gql(`mutation($address:String!,$grant:String,$nodeId:String,$machine:String){ pairWithNode(address:$address, grant:$grant, nodeId:$nodeId, machine:$machine){ state peer{ ${PEER} } } }`,
      { address: PRIVATE.b, grant, nodeId: b.nodeId, machine: "machine-b" })).pairWithNode;
    expect(paired).toMatchObject({ state: "paired", peer: { nodeId: b.nodeId, address: PRIVATE.b, machine: "machine-b", account: ACCOUNT, relation: "own", paired: true } });
    expect(await peerOf(b, a)).toMatchObject({ nodeId: a.nodeId, address: PRIVATE.a, machine: "machine-a", account: ACCOUNT, relation: "own", paired: true });
    // B checked A's offered address back through its own relay (the pair arrived with A's machine).
    expect(relayB.asked.slice(askedBefore.b)).toContain(`${IP.a}:8000`);
    relayA.closeTunnels(); relayB.closeTunnels();
    const beforeSigned = { a: relayA.asked.length, b: relayB.asked.length };
    const signed = await signedBothWays(a, b);
    expect(relayA.asked.length, "A's signed requests opened a tunnel through A's relay").toBeGreaterThan(beforeSigned.a);
    expect(relayB.asked.length, "B's signed requests opened a tunnel through B's relay").toBeGreaterThan(beforeSigned.b);
    expect(signed.aToB.peerNodeAvailability).toEqual({ available: true, refusalCode: null, unreachableReason: null });
    expect(signed.bToA.peerNodeAvailability).toEqual({ available: true, refusalCode: null, unreachableReason: null });
    expect(signed.aToB.peerNodeOffer.refusalCode).toBeNull();
    expect(signed.bToA.peerNodeOffer.refusalCode).toBeNull();
    expect(relayA.asked.slice(askedBefore.a)).toContain(`${IP.b}:8000`);
    expect(relayA.refusedCredentials() + relayB.refusedCredentials()).toBe(0);
  }, 120_000);

  it("PN-05 NAS-47: A's own key presented from another machine is refused; the same request from machine-a is taken", async () => {
    const request = (key: KeyObject) => async () => {
      const body = JSON.stringify({ fromNodeId: a.nodeId, toNodeId: b.nodeId });
      const headers = await new PeerRequestSigner({ key: { sign: async (data: string) => sign(null, Buffer.from(data, "utf8"), key).toString("base64url") } })
        .headers({ method: "POST", pathWithQuery: "/rest/remote/availability", fromNodeId: a.nodeId, toNodeId: b.nodeId, body });
      return { method: "POST", path: "/rest/remote/availability", headers, body };
    };
    const INVALID = { status: 401, body: { error: "NODE_CREDENTIAL_INVALID", code: "NODE_CREDENTIAL_INVALID", message: "This node does not accept this credential." } };
    const fromOther = await viaRelay(relayX, `${IP.b}:8000`, await request(a.nodeKey())());
    expect(fromOther).toEqual(INVALID);
    const fromA = await viaRelay(relayA, `${IP.b}:8000`, await request(a.nodeKey())());
    expect(fromA.status).toBe(200);
    // Over the node's own port (no caller at all), a record paired over the private network is not taken either.
    const plain = await request(a.nodeKey())();
    const direct = await fetch(`${b.baseUrl}/rest/remote/availability`, { method: "POST", headers: { "content-type": "application/json", ...plain.headers }, body: plain.body });
    expect({ status: direct.status, body: await direct.json() }).toEqual(INVALID);
  }, 120_000);

  it("PN-06 DS-6: a machine record is unavailable with the reason while this node has no relay, and is never reached directly", async () => {
    const before = relayA.asked.length;
    a.writeStandin({ ...joined("a", relayA), relayFails: true });
    const without = (await a.gql("query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }", { n: b.nodeId })).peerNodeAvailability;
    // The Nodes API words the code itself (one-nodes-tab REQ-707); the connector's reason reaches agents' tool answers.
    expect(without).toEqual({ available: false, refusalCode: "PEER_UNREACHABLE", unreachableReason: null });
    expect(relayA.asked.length).toBe(before);
    await a.gql("mutation{ setExtensionEnabled(id: \"pn-standin\", enabled: false){ id } }");
    const off = (await a.gql("query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }", { n: b.nodeId })).peerNodeAvailability;
    expect(off).toEqual({ available: false, refusalCode: "PEER_UNREACHABLE", unreachableReason: null });
    expect(relayA.asked.length).toBe(before);
    a.writeStandin(joined("a", relayA));
    await a.gql("mutation{ setExtensionEnabled(id: \"pn-standin\", enabled: true){ id } }");
    await until("a reaches b again", async () => (await a.gql("query($n:String!){ peerNodeAvailability(nodeId:$n){ available } }", { n: b.nodeId })).peerNodeAvailability.available === true);
  }, 120_000);

  it("PN-07 contract §3 case 2 over the private network: Unpair tells the other node through the relay; Pair → B's owner sees the machine and its account → Accept stores both with their machines", async () => {
    await a.gql("mutation($n:String!){ unpairPeerNode(nodeId:$n) }", { n: b.nodeId });
    await until("b's record of a removed by the signed unpaired", async () => (await peerOf(b, a)) === null);
    expect(await peerOf(a, b)).toBeNull();
    const asked = (await a.gql("mutation($address:String!,$machine:String){ pairWithNode(address:$address, machine:$machine){ state requestId } }",
      { address: PRIVATE.b, machine: "machine-b" })).pairWithNode;
    expect(asked.state).toBe("waiting");
    const waiting = (await b.gql("query{ pendingPairRequests{ id nodeId name address machine account } }")).pendingPairRequests as Json[];
    expect(waiting).toEqual([expect.objectContaining({ nodeId: a.nodeId, address: PRIVATE.a, machine: "machine-a", account: ACCOUNT })]);
    const accepted = (await b.gql(`mutation($id:String!){ acceptPairRequest(id:$id){ ${PEER} } }`, { id: waiting[0]!.id })).acceptPairRequest;
    expect(accepted).toMatchObject({ nodeId: a.nodeId, machine: "machine-a", account: ACCOUNT, relation: "teammate", paired: true });
    expect(await peerOf(a, b)).toMatchObject({ nodeId: b.nodeId, address: PRIVATE.b, machine: "machine-b", relation: "teammate", paired: true });
    const signed = await signedBothWays(a, b);
    expect([signed.aToB.peerNodeAvailability.available, signed.bToA.peerNodeAvailability.available]).toEqual([true, true]);
  }, 120_000);

  it.skipIf(!agy)("PN-08 DS-6 every sender: a delegation from A to B, messages both ways and A's run view of B's run, all through the relays (scripted AGY)", async () => {
    const definition = async (node: Node, name: string, launch: boolean) => (await node.gql("mutation($input:CreateAgentDefinitionInput!){ createAgentDefinition(input:$input){ id } }",
      { input: { name, role: "assistant", description: `${name} (private network E2E)`, instructions: "Follow the user's request.", toolNames: [],
        ...(launch ? { defaultLaunchConfig: { runtimeKind: "antigravity_cli", llmModelIdentifier: MODEL, llmConfig: null } } : {}) } })).createAgentDefinition.id as string;
    await definition(b, "Publisher", true);
    const delegatorId = await definition(a, "Delegator", false);
    const created = (await a.gql("mutation($input:CreateAgentRunInput!){ createAgentRun(input:$input){ success message runId } }",
      { input: { agentDefinitionId: delegatorId, workspaceRootPath: a.workspace, llmModelIdentifier: MODEL, llmConfig: null, autoExecuteTools: true, runtimeKind: "antigravity_cli" } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const bName = (await peerOf(a, b))!.name as string;
    const aName = (await peerOf(b, a))!.name as string;
    const conversation = async (node: Node, runId: string) => (await node.gql("query($id:String!){ getRunProjection(runId:$id){ conversation } }", { id: runId })).getRunProjection?.conversation ?? [];
    const say = async (node: Node, runId: string, content: string) => {
      const socket = new WebSocket(`ws://127.0.0.1:${node.port}/ws/agent/${runId}`);
      sockets.push(socket);
      await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
      socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { ...buildE2eClientCommandIds(), context_file_paths: [], image_urls: [], agent_run_id: runId, content } }));
    };
    const called = async (node: Node, runId: string, name: string, args: Json) => {
      const before = JSON.stringify(await conversation(node, runId)).split("CALLED:").length;
      await say(node, runId, `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`);
      return until(`${name} result`, async () => { const text = JSON.stringify(await conversation(node, runId)); return text.split("CALLED:").length > before && text; }, 120_000);
    };
    relayA.closeTunnels(); relayB.closeTunnels();
    const asked = { a: relayA.asked.length, b: relayB.asked.length };
    const delegated = await called(a, created.runId, "delegate_task", { node: bName, recipient_address: "/publisher", description: "Publish the draft. Marker PN-PACKET." });
    const remoteRunId = /target_agent_run_id[\\"\s:]+([A-Za-z0-9_-]+)/.exec(delegated)?.[1];
    expect(remoteRunId, delegated.slice(-800)).toBeTruthy();
    await until("the packet on B", async () => JSON.stringify(await conversation(b, remoteRunId!)).includes("PN-PACKET"), 60_000);
    expect(relayA.asked.length, "the delegation went through A's relay").toBeGreaterThan(asked.a);
    relayA.closeTunnels(); relayB.closeTunnels();
    const beforeReply = { a: relayA.asked.length, b: relayB.asked.length };
    await called(b, remoteRunId!, "send_message_to", { node: aName, target_agent_run_id: created.runId, content: "PN-REPLY-FROM-B" });
    await until("B's reply on A", async () => JSON.stringify(await conversation(a, created.runId)).includes("PN-REPLY-FROM-B"), 60_000);
    expect(relayB.asked.length, "B's message went through B's relay").toBeGreaterThan(beforeReply.b);
    relayA.closeTunnels(); relayB.closeTunnels();
    const beforeView = relayA.asked.length;
    // A's run view of B's run (the peer run observation, a WebSocket upgrade through A's relay).
    const view = new WebSocket(`ws://127.0.0.1:${a.port}/ws/peer-run/${encodeURIComponent(b.nodeId)}/agent/${encodeURIComponent(remoteRunId!)}/${encodeURIComponent(remoteRunId!)}`);
    sockets.push(view);
    const frames: Json[] = [];
    view.on("message", (raw) => frames.push(JSON.parse(String(raw))));
    await until("the peer run snapshot", async () => frames.some((frame) => frame.type === "AGENT_STREAM_SNAPSHOT"), 30_000);
    expect(relayA.asked.length, "the run view's upgrade went through A's relay").toBeGreaterThan(beforeView);
    expect(relayA.asked.slice(asked.a).every((authority) => authority === `${IP.b}:8000`)).toBe(true);
    expect(relayB.asked.slice(asked.b).every((authority) => authority === `${IP.a}:8000`)).toBe(true);
  }, 300_000);
});
