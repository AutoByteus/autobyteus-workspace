import { createPrivateKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { buildTestPackage } from "../../fixtures/extension-packages.js";
import { PeerRequestSigner } from "../../../src/remote-collaboration/channel/peer-request-signer.js";
import { thisPlatform } from "../../../src/extensions/domain/extension-description.js";

/**
 * API/E2E PROBE (autobyteus-661 T-2, not durable): two real built servers (T-4) and the REAL AutoByteus Network program
 * (autobyteus-network 290a655, built with the README command) on Tailscale's test network (testcontrol + DERP + STUN on
 * 127.0.0.1, served by a separate process). Each node's stand-in `provides: private-network` extension starts the real
 * program itself with `ctx.privateNetwork.callerSocketPath` (as T-5 will) and forwards the role actions to it over
 * JSON lines. A third program X (another machine of the same account, no node) presents A's key (NAS-47).
 *
 * Needs: ABN_NET_DIR (control-url, admin-url; a network started with ABN_E2E_ONLINE=1 ABN_E2E_SAMEUSER=1), ABN_BIN.
 */
const serverRoot = path.resolve(import.meta.dirname, "../../..");
const appEntry = path.join(serverRoot, "dist", "app.js");
const NET = process.env.ABN_NET_DIR ?? "";
const BIN = process.env.ABN_BIN ?? "";
const controlUrl = NET ? fs.readFileSync(path.join(NET, "control-url"), "utf8").trim() : "";
const adminUrl = NET ? fs.readFileSync(path.join(NET, "admin-url"), "utf8").trim() : "";

type Json = Record<string, any>;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(what: string, check: () => Promise<T | null | undefined | false>, ms = 60_000): Promise<T> => {
  const end = Date.now() + ms; let last: unknown;
  while (Date.now() < end) { try { const v = await check(); if (v) return v; } catch (e) { last = e; } await sleep(300); }
  throw new Error(`Timed out: ${what}${last ? ` (${String(last)})` : ""}`);
};
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });

/** A minimal server part of the Private Network extension: it runs the real program and forwards the role actions. */
const PROGRAM_SERVER = `import { spawn } from "node:child_process";
import fs from "node:fs";
import readline from "node:readline";
let child = null; let next = 0; const waiting = new Map();
const call = (action, input) => new Promise((resolve, reject) => {
  const id = String(++next);
  const timer = setTimeout(() => { waiting.delete(id); reject(new Error("no reply to " + action)); }, 60000);
  waiting.set(id, (m) => { clearTimeout(timer); if (m.ok) resolve(m.result); else reject(Object.assign(new Error(m.error.message), { code: m.error.code })); });
  child.stdin.write(JSON.stringify(input === undefined ? { id, action } : { id, action, input }) + "\\n");
});
export default {
  async install() {},
  async start(ctx) {
    const e = process.env; const pn = ctx.privateNetwork;
    fs.writeFileSync(e.PN_STATE_DIR + ".ctx.json", JSON.stringify(pn ?? null));
    child = spawn(e.PN_PROGRAM_BIN, ["--state-dir", e.PN_STATE_DIR, "--hostname", e.PN_HOSTNAME, "--caller-socket", pn.callerSocketPath, "--control-url", e.PN_CONTROL_URL],
      { stdio: ["pipe", "pipe", "pipe"], env: { PATH: e.PATH, HOME: e.HOME } });
    child.stderr.on("data", (c) => fs.appendFileSync(e.PN_STATE_DIR + ".stderr.log", c));
    await new Promise((resolve) => readline.createInterface({ input: child.stdout }).on("line", (line) => {
      fs.appendFileSync(e.PN_STATE_DIR + ".stdout.log", line + "\\n");
      const m = JSON.parse(line);
      if (m.event === "ready") resolve();
      if (m.event) return;
      const w = waiting.get(m.id); if (w) { waiting.delete(m.id); w(m); }
    }));
    try { const link = await call("signIn"); fs.writeFileSync(e.PN_STATE_DIR + ".login-url", link.loginUrl); } catch (error) { if (error.code !== "ALREADY_JOINED") throw error; }
  },
  async status() { return { ready: true, message: "Ready." }; },
  async stop() { if (child) { child.stdin.end(); child = null; } },
  actions: { async status() { return call("status"); }, async machines() { return call("machines"); }, async relay() { return call("relay"); } },
};`;
const description = { id: "pn-real", name: "Network (real program)", description: "API/E2E probe: the real AutoByteus Network program (autobyteus-661 T-2).",
  version: "1.0.0", contractVersion: 1, offeredOn: "every-node", platforms: [thisPlatform()], provides: "private-network" };

const startCatalog = async () => {
  const keys = generateKeyPairSync("ed25519"); const files = new Map<string, Buffer>();
  const server = http.createServer((q, s) => { const b = files.get(new URL(q.url ?? "/", "http://x").pathname.slice(1)); s.statusCode = b ? 200 : 404; s.end(b ?? ""); });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as net.AddressInfo).port}`;
  const built = await buildTestPackage({ description: description as never, serverSource: PROGRAM_SERVER });
  files.set("pn-real.tar.gz", built.bytes);
  const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${base}/pn-real.tar.gz`, sha256: built.sha256 }] }));
  files.set("extensions-catalog.json", catalog);
  files.set("extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
  return { url: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: "spki", format: "pem" }).toString(), close: () => new Promise<void>((r) => server.close(() => r())) };
};

class Node {
  child: ChildProcess | null = null; nodeId = ""; port = 0; readonly logs: string[] = [];
  readonly dataDir: string; readonly home: string; readonly stateDir: string;
  constructor(readonly name: "a" | "b", readonly root: string, readonly env: NodeJS.ProcessEnv) {
    this.dataDir = path.join(root, name, "data"); this.home = path.join(root, name, "home"); this.stateDir = path.join(root, name, "net");
  }
  get baseUrl() { return `http://127.0.0.1:${this.port}`; }
  get callerSocket() { return path.join(this.dataDir, "private-network", "caller.sock"); }
  get hostname() { return `abx-node-${this.name}`; }
  async start() {
    this.port ||= await freePort();
    for (const d of [this.dataDir, this.home]) fs.mkdirSync(d, { recursive: true });
    const envFile = path.join(this.dataDir, ".env");
    if (!fs.existsSync(envFile)) fs.writeFileSync(envFile, `AUTOBYTEUS_SERVER_HOST=${this.baseUrl}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`);
    const env = { PATH: process.env.PATH, HOME: this.home, TMPDIR: process.env.TMPDIR, APP_ENV: "test", LOG_LEVEL: "WARN", HTTP_ACCESS_LOG_MODE: "off",
      AUTOBYTEUS_SERVER_HOST: this.baseUrl, PN_PROGRAM_BIN: BIN, PN_CONTROL_URL: controlUrl, PN_STATE_DIR: this.stateDir, PN_HOSTNAME: this.hostname, ...this.env };
    const child = spawn(process.execPath, [appEntry, "--host", "127.0.0.1", "--port", String(this.port), "--data-dir", this.dataDir],
      { cwd: serverRoot, env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    const collect = (c: Buffer) => { this.logs.push(...c.toString().split(/\r?\n/).filter(Boolean)); while (this.logs.length > 400) this.logs.shift(); };
    child.stdout?.on("data", collect); child.stderr?.on("data", collect); this.child = child;
    await until(`${this.name} health`, async () => { if (child.exitCode !== null) throw new Error(`exited ${child.exitCode}: ${this.logs.slice(-20).join("\n")}`); return (await fetch(`${this.baseUrl}/rest/health`).catch(() => null))?.ok; }, 120_000);
    this.nodeId = ((await (await fetch(`${this.baseUrl}/rest/remote-access/status`)).json()) as Json).nodeId;
  }
  async stop() { const c = this.child; if (!c || c.exitCode !== null) return; const ex = new Promise((r) => c.once("exit", r)); c.kill("SIGTERM"); await Promise.race([ex, sleep(15_000)]); if (c.exitCode === null) c.kill("SIGKILL"); }
  async gqlRaw(query: string, variables?: Json): Promise<{ data?: Json; errors?: Json[] }> {
    return (await fetch(`${this.baseUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) })).json() as never;
  }
  async gql(query: string, variables?: Json) { const b = await this.gqlRaw(query, variables); if (b.errors?.length) throw new Error(`${this.name}: ${JSON.stringify(b.errors)}`); return b.data!; }
  nodeKey(): KeyObject { return createPrivateKey(fs.readFileSync(path.join(this.dataDir, "remote-collaboration", "node-key.pem"), "utf8")); }
}

/** Program X: another machine of the account, no node; driven directly over JSON lines. */
class Program {
  child!: ChildProcess; next = 0; waiting = new Map<string, (m: Json) => void>();
  constructor(readonly stateDir: string, readonly hostname: string, readonly callerSocket: string) {}
  async start() {
    this.child = spawn(BIN, ["--state-dir", this.stateDir, "--hostname", this.hostname, "--caller-socket", this.callerSocket, "--control-url", controlUrl], { stdio: ["pipe", "pipe", "pipe"], env: { PATH: process.env.PATH, HOME: process.env.HOME } });
    await new Promise<void>((resolve) => readline.createInterface({ input: this.child.stdout! }).on("line", (line) => {
      const m = JSON.parse(line); if (m.event === "ready") resolve(); if (m.event) return; const w = this.waiting.get(m.id); if (w) { this.waiting.delete(m.id); w(m); } }));
  }
  call(action: string): Promise<Json> { const id = String(++this.next); return new Promise((r) => { this.waiting.set(id, r); this.child.stdin!.write(JSON.stringify({ id, action }) + "\n"); }); }
  stop() { this.child?.stdin?.end(); }
}

const errorOf = (a: { errors?: Json[] }) => a.errors?.[0] ? { code: a.errors[0].extensions?.code, message: a.errors[0].message } : null;
const extension = async (node: Node) => ((await node.gql("query{ extensions(refreshCatalog: true){ extensions{ id state enabled ready message } } }")).extensions.extensions as Json[]).find((i) => i.id === "pn-real") ?? null;
const PEER = "nodeId name address machine account relation paired";
const peerOf = async (node: Node, other: Node) => ((await node.gql(`query{ peerNodes{ ${PEER} } }`)).peerNodes as Json[]).find((p) => p.nodeId === other.nodeId) ?? null;
const found = async (node: Node) => (await node.gql("query{ foundNodes{ privateNetwork{ state message nodes{ nodeId name address mine machine{ id name account sharedBy } } } } }")).foundNodes.privateNetwork;
const availability = async (from: Node, to: Node) => (await from.gql("query($n:String!){ peerNodeAvailability(nodeId:$n){ available refusalCode unreachableReason } }", { n: to.nodeId })).peerNodeAvailability;
const visible = (node: Node, p: boolean) => node.gql("mutation($p:Boolean){ setNodeVisibility(privateNetwork:$p){ privateNetwork localNetwork } }", { p });
const FASTIFY_404 = { message: "Route POST:/rest/remote/info not found", error: "Not Found", statusCode: 404 };
const networkNodes = async () => (await (await fetch(`${adminUrl}/nodes`)).json()) as Array<{ Name: string; StableID: string; Addresses: string[] }>;
const machineOf = async (hostname: string) => { const n = (await networkNodes()).find((x) => x.Name.startsWith(`${hostname}.`)); return n ? { id: n.StableID, ip: n.Addresses.find((a) => !a.includes(":"))!.split("/")[0]! } : null; };

/** One HTTP request through a REAL program's relay (CONNECT), as a node's connector or the desktop would send it. */
const viaRelay = (relay: { port: number; credential: string }, authority: string, request: { method: string; path: string; headers?: Json; body?: string }) =>
  new Promise<{ status: number; body: Json | string }>((resolve, reject) => {
    const connect = http.request({ host: "127.0.0.1", port: relay.port, method: "CONNECT", path: authority, headers: { "proxy-authorization": `Basic ${Buffer.from(`autobyteus:${relay.credential}`).toString("base64")}` } });
    connect.on("connect", (answer, socket) => {
      if (answer.statusCode !== 200) { socket.destroy(); reject(new Error(`CONNECT ${authority}: ${answer.statusCode}`)); return; }
      const inner = http.request({ createConnection: () => socket, host: authority.split(":")[0], method: request.method, path: request.path,
        headers: { host: authority, ...(request.body ? { "content-type": "application/json" } : {}), ...request.headers } }, (response) => {
        const parts: Buffer[] = []; response.on("data", (c) => parts.push(c));
        response.on("end", () => { const t = Buffer.concat(parts).toString(); let body: Json | string = t; try { body = JSON.parse(t); } catch { /* text */ } socket.destroy(); resolve({ status: response.statusCode ?? 0, body }); });
      });
      inner.on("error", reject); inner.end(request.body ?? undefined);
    });
    connect.on("error", reject); connect.end();
  });

describe.skipIf(!NET || !BIN || process.platform === "win32")("PROBE: two real servers over the REAL network program on Tailscale's test network (autobyteus-661 T-2)", () => {
  let root = ""; let a!: Node; let b!: Node; let x!: Program; let xSock!: net.Server;
  let catalog!: Awaited<ReturnType<typeof startCatalog>>;
  const M: Record<"a" | "b" | "x", { id: string; ip: string }> = {} as never;
  let ACCOUNT = "";
  const relayOf = async (node: Node) => (await (await fetch(`${node.baseUrl}/rest/private-network/relay`)).json()) as { port: number; credential: string };

  beforeAll(async () => {
    if (!fs.existsSync(appEntry)) throw new Error(`Build the server first: ${appEntry}`);
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "pnr-")));
    catalog = await startCatalog();
    const env = { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem };
    a = new Node("a", root, env); b = new Node("b", root, env);
    await Promise.all([a.start(), b.start()]);
    for (const node of [a, b]) {
      await node.gql("mutation{ installExtension(id: \"pn-real\"){ id state } }");
      await until(`${node.name}: the extension on and ready`, async () => { const i = await extension(node); return i?.state === "installed" && i.enabled && i.ready && i; }, 90_000);
      const link = await until(`${node.name}: the program's sign-in link`, async () => fs.existsSync(`${node.stateDir}.login-url`) && fs.readFileSync(`${node.stateDir}.login-url`, "utf8"));
      expect(await (await fetch(`${adminUrl}/complete?url=${encodeURIComponent(link)}`)).text()).toBe("true");
    }
    // Program X: a third machine of the account, its caller socket a node that never answers (nothing is sent to X).
    xSock = net.createServer((c) => c.destroy()); const xPath = path.join(root, "x.sock"); await new Promise<void>((r) => xSock.listen(xPath, r));
    x = new Program(path.join(root, "x-net"), "abx-machine-x", xPath); await x.start();
    const xLink = (await x.call("signIn")).result.loginUrl; expect(await (await fetch(`${adminUrl}/complete?url=${encodeURIComponent(xLink)}`)).text()).toBe("true");
    M.a = (await until("a on the network", () => machineOf(a.hostname)))!; M.b = (await until("b on the network", () => machineOf(b.hostname)))!; M.x = (await until("x on the network", () => machineOf("abx-machine-x")))!;
    await until("both nodes joined (FoundNodes state)", async () => (await found(a)).state === "joined" && (await found(b)).state === "joined", 90_000);
    await until("x joined", async () => (await x.call("status")).result.state === "joined");
  }, 400_000);

  afterAll(async () => {
    x?.stop(); xSock?.close();
    await Promise.all([a?.stop(), b?.stop()]); await catalog?.close();
    for (const n of [a, b]) if (n) { for (const f of [".stderr.log", ".stdout.log"]) try { fs.copyFileSync(`${n.stateDir}${f}`, `/tmp/661-api/t2/node-${n.name}-program${f}`); } catch { /* none */ } }
    if (root) fs.rmSync(root, { recursive: true, force: true });
  }, 120_000);

  it("R-01 the extension starts the real program on this node's caller socket; the relay route gives the program's own relay", async () => {
    for (const node of [a, b]) {
      expect(JSON.parse(fs.readFileSync(`${node.stateDir}.ctx.json`, "utf8"))).toEqual({ callerSocketPath: node.callerSocket, nodePort: node.port });
      const relay = await relayOf(node);
      expect(relay.port).toBeGreaterThan(0); expect(relay.credential).toMatch(/^[A-Za-z0-9_-]{43}$/);
      // The relay route's answer is the program's live relay: 407 without, CONNECT with it.
      const no = await new Promise<number>((r) => { const q = http.request({ host: "127.0.0.1", port: relay.port, method: "CONNECT", path: `${M.b.ip}:8000` }); q.on("connect", (ans, s) => { s.destroy(); r(ans.statusCode ?? 0); }); q.on("response", (ans) => r(ans.statusCode ?? 0)); q.end(); });
      expect(no).toBe(407);
    }
    expect((await found(a)).state).toBe("joined");
  }, 120_000);

  it("R-02 Found and info over the real network: not visible → Fastify 404 through A's relay; Visible → A finds B (mine, the machine the program names); info only on the network; off → gone", async () => {
    const relayA = await relayOf(a);
    const infoOverNetwork = () => viaRelay(relayA, `${M.b.ip}:8000`, { method: "POST", path: "/rest/remote/info", body: "{}" });
    expect(await until("info over the network answers (404 while not visible)", async () => { const r = await infoOverNetwork(); return r.status === 404 && r; })).toEqual({ status: 404, body: FASTIFY_404 });
    await visible(b, true); await visible(a, true);
    const info = (await infoOverNetwork()).body as Json;
    expect(info).toEqual({ nodeId: b.nodeId, name: expect.any(String) });
    const tcp = await fetch(`${b.baseUrl}/rest/remote/info`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    expect({ status: tcp.status, body: await tcp.json() }).toEqual({ status: 404, body: FASTIFY_404 });
    const onA = await until("A finds B", async () => { const f = await found(a); return f.nodes.length > 0 && f; });
    ACCOUNT = onA.nodes[0].machine.account;
    expect(ACCOUNT).toMatch(/@/);
    expect(onA.nodes).toEqual([{ nodeId: b.nodeId, name: info.name, address: `http://${M.b.ip}:8000`, mine: true, machine: { id: M.b.id, name: b.hostname, account: ACCOUNT, sharedBy: null } }]);
    const onB = await until("B finds A", async () => { const f = await found(b); return f.nodes.length > 0 && f; });
    expect(onB.nodes).toEqual([expect.objectContaining({ nodeId: a.nodeId, address: `http://${M.a.ip}:8000`, mine: true, machine: expect.objectContaining({ id: M.a.id, account: ACCOUNT }) })]);
    // X has no node: asked and left out.
    expect(onA.nodes.some((n: Json) => n.machine.id === M.x.id)).toBe(false);
    await visible(b, false);
    expect((await found(a)).nodes).toEqual([]);
    expect(await infoOverNetwork()).toEqual({ status: 404, body: FASTIFY_404 });
    await visible(b, true);
  }, 180_000);

  it("R-03 one click over the real network: grant for A's node and machine; both records keep the machine the hand-over named and the private address; signed requests both ways", async () => {
    const grant = (await b.gql("mutation($n:String!,$m:String){ createPairingGrant(relation:\"own\", forNodeId:$n, forMachine:$m){ grant } }", { n: a.nodeId, m: M.a.id })).createPairingGrant.grant;
    const paired = (await a.gql(`mutation($address:String!,$grant:String,$nodeId:String,$machine:String){ pairWithNode(address:$address, grant:$grant, nodeId:$nodeId, machine:$machine){ state peer{ ${PEER} } } }`,
      { address: `http://${M.b.ip}:8000`, grant, nodeId: b.nodeId, machine: M.b.id })).pairWithNode;
    expect(paired).toMatchObject({ state: "paired", peer: { nodeId: b.nodeId, address: `http://${M.b.ip}:8000`, machine: M.b.id, account: ACCOUNT, relation: "own", paired: true } });
    expect(await peerOf(b, a)).toMatchObject({ nodeId: a.nodeId, address: `http://${M.a.ip}:8000`, machine: M.a.id, account: ACCOUNT, relation: "own", paired: true });
    expect(await availability(a, b)).toEqual({ available: true, refusalCode: null, unreachableReason: null });
    expect(await availability(b, a)).toEqual({ available: true, refusalCode: null, unreachableReason: null });
  }, 180_000);

  it("R-04 a grant made for machine X is refused (B: PAIRING_GRANT_INVALID, asker: PEER_PAIRING_REFUSED) when the real hand-over names A's machine", async () => {
    // (Uses a node-bound grant whose machine is X's: A's arrival is named machine A by the real program.)
    await a.gql("mutation($n:String!){ unpairPeerNode(nodeId:$n) }", { n: b.nodeId });
    await until("b's record of a removed", async () => (await peerOf(b, a)) === null);
    const grant = (await b.gql("mutation($n:String!,$m:String){ createPairingGrant(relation:\"own\", forNodeId:$n, forMachine:$m){ grant } }", { n: a.nodeId, m: M.x.id })).createPairingGrant.grant;
    const answer = await a.gqlRaw(`mutation($address:String!,$grant:String,$nodeId:String,$machine:String){ pairWithNode(address:$address, grant:$grant, nodeId:$nodeId, machine:$machine){ state } }`,
      { address: `http://${M.b.ip}:8000`, grant, nodeId: b.nodeId, machine: M.b.id });
    expect({ error: errorOf(answer), data: answer.data?.pairWithNode ?? null }).toEqual({ error: { code: "PEER_PAIRING_REFUSED", message: "This pairing grant is not valid here. Pair again." }, data: null });
    expect(await peerOf(b, a)).toBeNull();
  }, 120_000);

  it("R-05 Pair → Accept over the real network: B's owner sees A's machine and account as the hand-over named them; Accept stores both", async () => {
    const asked = (await a.gql("mutation($address:String!,$machine:String){ pairWithNode(address:$address, machine:$machine){ state requestId } }", { address: `http://${M.b.ip}:8000`, machine: M.b.id })).pairWithNode;
    expect(asked.state).toBe("waiting");
    const waiting = (await b.gql("query{ pendingPairRequests{ id nodeId name address machine account } }")).pendingPairRequests as Json[];
    expect(waiting).toEqual([expect.objectContaining({ nodeId: a.nodeId, address: `http://${M.a.ip}:8000`, machine: M.a.id, account: ACCOUNT })]);
    const accepted = (await b.gql(`mutation($id:String!){ acceptPairRequest(id:$id){ ${PEER} } }`, { id: waiting[0]!.id })).acceptPairRequest;
    expect(accepted).toMatchObject({ nodeId: a.nodeId, machine: M.a.id, account: ACCOUNT, paired: true });
    expect(await until("a's record of b", () => peerOf(a, b))).toMatchObject({ nodeId: b.nodeId, address: `http://${M.b.ip}:8000`, machine: M.b.id, paired: true });
    expect(await availability(a, b)).toMatchObject({ available: true });
    expect(await availability(b, a)).toMatchObject({ available: true });
  }, 180_000);

  it("R-06 NAS-47 with the real caller identity: A's key through X's relay (machine X) is refused; through A's relay taken; over B's own port refused", async () => {
    const request = async (key: KeyObject) => {
      const body = JSON.stringify({ fromNodeId: a.nodeId, toNodeId: b.nodeId });
      const headers = await new PeerRequestSigner({ key: { sign: async (data: string) => sign(null, Buffer.from(data, "utf8"), key).toString("base64url") } })
        .headers({ method: "POST", pathWithQuery: "/rest/remote/availability", fromNodeId: a.nodeId, toNodeId: b.nodeId, body });
      return { method: "POST", path: "/rest/remote/availability", headers, body };
    };
    const INVALID = { status: 401, body: { error: "NODE_CREDENTIAL_INVALID", code: "NODE_CREDENTIAL_INVALID", message: "This node does not accept this credential." } };
    const relayX = (await x.call("relay")).result as { port: number; credential: string };
    expect(await viaRelay(relayX, `${M.b.ip}:8000`, await request(a.nodeKey()))).toEqual(INVALID);
    expect((await viaRelay(await relayOf(a), `${M.b.ip}:8000`, await request(a.nodeKey()))).status).toBe(200);
    const plain = await request(a.nodeKey());
    const direct = await fetch(`${b.baseUrl}/rest/remote/availability`, { method: "POST", headers: { "content-type": "application/json", ...plain.headers }, body: plain.body });
    expect({ status: direct.status, body: await direct.json() }).toEqual(INVALID);
  }, 120_000);

  it("R-07 the extension Off stops the program (the relay closes); On starts it again, joined by itself, with a new credential; signed requests work again", async () => {
    const before = await relayOf(a);
    await a.gql("mutation{ setExtensionEnabled(id: \"pn-real\", enabled: false){ id } }");
    await until("A's old relay closed", async () => new Promise<boolean>((r) => { const s = net.connect(before.port, "127.0.0.1"); s.on("connect", () => { s.destroy(); r(false); }); s.on("error", () => r(true)); }), 30_000);
    expect(await availability(a, b)).toMatchObject({ available: false, refusalCode: "PEER_UNREACHABLE" });
    await a.gql("mutation{ setExtensionEnabled(id: \"pn-real\", enabled: true){ id } }");
    await until("A's provider back and joined", async () => (await found(a)).state === "joined", 90_000);
    const after = await relayOf(a);
    expect(after.credential).not.toBe(before.credential);
    expect(await until("A reaches B again", async () => { const v = await availability(a, b); return v.available && v; }, 90_000)).toMatchObject({ available: true });
    expect(await until("B reaches A again", async () => { const v = await availability(b, a); return v.available && v; }, 90_000)).toMatchObject({ available: true });
  }, 240_000);
  it("R-08 IR-006: B shared in from another tailnet (its DNS name outside this tailnet's suffix): A's Found shows B sharedBy its owner and not mine; back under the suffix: mine again", async () => {
    // Found lists only nodes not paired yet: unpair the pair R-05 made.
    await a.gql("mutation($n:String!){ unpairPeerNode(nodeId:$n) }", { n: b.nodeId });
    await until("b's record of a removed", async () => (await peerOf(b, a)) === null);
    await visible(b, true);
    expect((await found(a)).nodes).toEqual([expect.objectContaining({ nodeId: b.nodeId, mine: true })]);
    const rename = async (name: string) => expect(await (await fetch(`${adminUrl}/rename?id=${M.b.id}&name=${encodeURIComponent(name)}`, { method: "POST" })).text()).toBe("ok");
    await rename(`${b.hostname}.other-tailnet.ts.net.`);
    const shared = await until("A sees B shared", async () => { const f = await found(a); const n = f.nodes.find((x: Json) => x.nodeId === b.nodeId); return n?.machine.sharedBy && n; }, 60_000);
    expect(shared).toEqual({ nodeId: b.nodeId, name: expect.any(String), address: `http://${M.b.ip}:8000`, mine: false, machine: { id: M.b.id, name: b.hostname, account: ACCOUNT, sharedBy: ACCOUNT } });
    await rename(`${b.hostname}.tail-scale.ts.net.`);
    const mine = await until("A sees B as mine again", async () => { const f = await found(a); const n = f.nodes.find((x: Json) => x.nodeId === b.nodeId); return n && !n.machine.sharedBy && n; }, 60_000);
    expect(mine).toMatchObject({ mine: true, machine: { id: M.b.id, account: ACCOUNT, sharedBy: null } });
  }, 180_000);
});
