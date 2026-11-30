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
  child: ChildProcess | null = null; nodeId = ""; port = 0; host = "127.0.0.1"; readonly logs: string[] = [];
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
    const child = spawn(process.execPath, [appEntry, "--host", this.host, "--port", String(this.port), "--data-dir", this.dataDir],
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


/**
 * API/E2E PROBE (autobyteus-661 T-6): a long-lived stack for the packaged-desktop checks. The signed catalog (the
 * `pn-real` stand-in that runs the real AutoByteus Network program), node B (a built server of this branch, joined
 * through its program) and, optionally, C (a plain built server: a colleague's node on this computer). Writes
 * `$T6_STACK_DIR/stack.json` (mode 600: holds B's and C's owner credentials) and stays up until `$T6_STACK_DIR/stop`.
 */
import { testLaunchCredential } from "../../setup/test-launch-credential.js";
const STACK = process.env.T6_STACK_DIR ?? "";
describe.skipIf(!STACK || !NET || !BIN)("T-6 stack (probe)", () => {
  it("serves until the stop file", async () => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(STACK, "r-")));
    const catalog = await startCatalog();
    const env = { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem };
    const b = new Node("b", root, env);
    await b.start();
    await b.gql("mutation{ installExtension(id: \"pn-real\"){ id state } }");
    await until("b: the extension on and ready", async () => { const i = await extension(b); return i?.state === "installed" && i.enabled && i.ready && i; }, 90_000);
    const link = await until("b: the program's sign-in link", async () => fs.existsSync(`${b.stateDir}.login-url`) && fs.readFileSync(`${b.stateDir}.login-url`, "utf8"));
    expect(await (await fetch(`${adminUrl}/complete?url=${encodeURIComponent(link)}`)).text()).toBe("true");
    const mb = (await until("b on the network", () => machineOf(b.hostname)))!;
    await until("b joined", async () => (await found(b)).state === "joined", 90_000);
    await visible(b, true);
    // C: a plain node on loopback only (no address another computer reaches). E: a plain node on every address.
    const c = new Node("c" as never, root, {}); await c.start();
    const e = new Node("e" as never, root, {}); e.host = "0.0.0.0"; await e.start();
    const plain = (n: Node) => ({ baseUrl: n.baseUrl, port: n.port, dataDir: n.dataDir, nodeId: n.nodeId });
    const stack = { controlUrl, adminUrl, bin: BIN, owner: testLaunchCredential(), catalog: { url: catalog.url, publicKeyPem: catalog.publicKeyPem },
      b: { ...plain(b), ip: mb.ip, machine: mb.id }, c: plain(c), e: plain(e) };
    fs.writeFileSync(path.join(STACK, "stack.json"), JSON.stringify(stack, null, 1), { mode: 0o600 });
    console.log(`T6 STACK READY: b ${b.baseUrl} private http://${mb.ip}:8000`);
    while (!fs.existsSync(path.join(STACK, "stop"))) await sleep(1000);
    await Promise.all([b.stop(), c.stop(), e.stop()]); await catalog.close();
    fs.rmSync(root, { recursive: true, force: true });
  }, 6 * 3600_000);
});
