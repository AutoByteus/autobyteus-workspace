import { createPrivateKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { builtServerLaunchEnvironment } from "./built-server-launch-credential.js";
import { buildTestPackage } from "../../fixtures/extension-packages.js";
import { startFakeNetworkRelay, type FakeNetworkRelay } from "../../helpers/fake-network-relay.js";
import { thisPlatform } from "../../../src/extensions/domain/extension-description.js";

/**
 * A private test network of two real built servers (autobyteus-661; used by the server's
 * `private-network-two-server.e2e.test.ts` and the web's one-click pairing test). Each node plays a network
 * provider's program with what the node itself would run: a stand-in **extension** that `provides: "private-network"` (installed
 * through the node's real Extension Manager from a catalog signed and served here), whose `status`, `machines` and
 * `relay` actions answer from a file written here, and a stand-in **network relay** (`fake-network-relay.ts`) that opens
 * each tunnel into the other node's real caller socket and first writes the caller line that node's program would write
 * (the asking machine). Everything else is the product.
 *
 * Machines: a = node A at 100.64.0.1 (machine-a), b = node B at 100.64.0.2 (machine-b), both on the owner's account
 * (B sees A's machine as added by a teammate); t = an online machine with no AutoByteus (100.64.0.9; its tunnel fails);
 * x = a machine that is not A (relayX presents itself as machine-x to B). Prerequisite: `pnpm -C autobyteus-server-ts
 * build`; macOS or Linux (Unix caller socket).
 *
 * The nodes listen on loopback only, unless a test asks for `host` (autobyteus-944: `0.0.0.0`, to address a node at this
 * computer's own local network address).
 *
 * To run the nodes from a packaged desktop app instead of this checkout's build (autobyteus-834 N-8), set both
 * `AUTOBYTEUS_E2E_NODE_BINARY` (the app's executable, run as Node) and `AUTOBYTEUS_E2E_SERVER_ROOT` (its bundled
 * `resources/server` folder).
 */

const packagedBinary = process.env.AUTOBYTEUS_E2E_NODE_BINARY || null;
export const nodeBinary = packagedBinary ?? process.execPath;
export const serverRoot = packagedBinary && process.env.AUTOBYTEUS_E2E_SERVER_ROOT
  ? process.env.AUTOBYTEUS_E2E_SERVER_ROOT : path.resolve(import.meta.dirname, "../../..");
export const appEntry = path.join(serverRoot, "dist", "app.js");
export const ACCOUNT = "owner@example.com";
export const TEAMMATE = "bob@example.com";
export const IP = { a: "100.64.0.1", b: "100.64.0.2", t: "100.64.0.9" } as const;
export const PRIVATE = { a: `http://${IP.a}:8000`, b: `http://${IP.b}:8000` } as const;

export type Json = Record<string, any>;
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const until = async <T>(what: string, check: () => Promise<T | null | undefined | false>, ms = 30_000): Promise<T> => {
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

/** The stand-in network program's server part: its role actions answer from the file written for its node. */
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
  description: "API/E2E stand-in for a network provider's program (autobyteus-661).", version: "1.0.0", contractVersion: 1,
  offeredOn: "every-node", platforms: [thisPlatform()], provides: "private-network" });

/** Another stand-in extension a test wants in the catalog: its description and its server part's source. */
export type StandinExtension = Readonly<{ description: Json; serverSource: string }>;

/** The catalog: both network stand-ins and the test's own, signed with a throwaway key, on loopback. */
export const startCatalog = async (others: readonly StandinExtension[] = []) => {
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
  const network = ["pn-standin", "pn-standin-two"].map((id) => ({ description: describeStandin(id) as Json, serverSource: STANDIN_SERVER }));
  for (const { description, serverSource } of [...network, ...others]) {
    const built = await buildTestPackage({ description: description as never, serverSource });
    files.set(`${description.id}.tar.gz`, built.bytes);
    entries.push({ ...description, packageUrl: `${base}/${description.id}.tar.gz`, sha256: built.sha256 });
  }
  const catalog = Buffer.from(JSON.stringify({ extensions: entries }));
  files.set("extensions-catalog.json", catalog);
  files.set("extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
  return { url: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
};

export class Node {
  child: ChildProcess | null = null;
  nodeId = "";
  port = 0;
  readonly logs: string[] = [];
  readonly dataDir: string; readonly home: string; readonly workspace: string; readonly standinFile: string;
  constructor(readonly name: "a" | "b", readonly root: string, readonly env: NodeJS.ProcessEnv, readonly host = "127.0.0.1") {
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
      HTTP_ACCESS_LOG_MODE: "off", AUTOBYTEUS_SERVER_HOST: this.baseUrl, PN_STANDIN_FILE: this.standinFile, ...this.env,
      ...(packagedBinary ? { ELECTRON_RUN_AS_NODE: "1" } : {}) };
    const child = spawn(nodeBinary, [appEntry, "--host", this.host, "--port", String(this.port), "--data-dir", this.dataDir],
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

export const errorOf = (answer: { errors?: Json[] }) => answer.errors?.[0] ? { code: answer.errors[0].extensions?.code, message: answer.errors[0].message } : null;
const EXT_FIELDS = "id state enabled ready message";
export const extension = async (node: Node, id: string) => ((await node.gql(`query{ extensions(refreshCatalog: true){ catalog extensions{ ${EXT_FIELDS} } } }`))
  .extensions.extensions as Json[]).find((item) => item.id === id) ?? null;
export const PEER = "nodeId name address machine account relation paired";
export const peerOf = async (node: Node, other: Node) => ((await node.gql(`query{ peerNodes{ ${PEER} } }`)).peerNodes as Json[]).find((p) => p.nodeId === other.nodeId) ?? null;
export const found = async (node: Node) => (await node.gql("query{ foundOnPrivateNetwork{ state message nodes{ nodeId name address mine machine{ id name account sharedBy } } } }"))
  .foundOnPrivateNetwork;

export const caller = (machine: string, ip: string) => Object.freeze({ machine, account: ACCOUNT, ip });
export const machines = (asSeenBy: "a" | "b") => [
  { name: "alpha-machine", ip: IP.a, id: "machine-a", account: asSeenBy === "b" ? TEAMMATE : ACCOUNT, online: true },
  { name: "beta-machine", ip: IP.b, id: "machine-b", account: ACCOUNT, online: true },
  { name: "plain-machine", ip: IP.t, id: "machine-t", account: ACCOUNT, online: true },
  { name: "sleeping-machine", ip: "100.64.0.8", id: "machine-s", account: ACCOUNT, online: false },
];
/** What node `self`'s stand-in program answers while joined. */
export const joined = (self: "a" | "b", relay: FakeNetworkRelay) => ({
  status: { state: "joined", machine: { name: `${self === "a" ? "alpha" : "beta"}-machine`, ip: IP[self], id: `machine-${self}`, account: ACCOUNT }, message: "On." },
  machines: machines(self), relay: { port: relay.port, credential: relay.credential } });

export type PrivateTestNetwork = Readonly<{
  root: string; a: Node; b: Node; relayA: FakeNetworkRelay; relayB: FakeNetworkRelay; relayX: FakeNetworkRelay;
  close(): Promise<void>;
}>;

/** Starts both nodes joined to the test network, each with the stand-in program installed, On and ready. */
export const startPrivateTestNetwork = async (input: Readonly<{
  nodeEnv?: NodeJS.ProcessEnv; rootPrefix?: string; host?: string; extensions?: readonly StandinExtension[];
}> = {}): Promise<PrivateTestNetwork> => {
  if (!fs.existsSync(appEntry)) throw new Error(`Build the server first: ${appEntry} is missing`);
  // A short root: the caller socket path must stay under the Unix socket limit (104 bytes on macOS).
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), input.rootPrefix ?? "pn2s-")));
  const catalog = await startCatalog(input.extensions);
  const env = { AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem, ...input.nodeEnv };
  const a = new Node("a", root, env, input.host);
  const b = new Node("b", root, env, input.host);
  // Each node's program: its relay reaches the other machine's node through that node's caller socket, as that machine's
  // program hands it over (the caller is the asking machine). relayX is a machine that is not A.
  const relayA = await startFakeNetworkRelay({ credential: "relay-a", route: (authority) => authority === `${IP.b}:8000` ? { callerSocket: b.callerSocket, caller: caller("machine-a", IP.a) } : null });
  const relayB = await startFakeNetworkRelay({ credential: "relay-b", route: (authority) => authority === `${IP.a}:8000` ? { callerSocket: a.callerSocket, caller: caller("machine-b", IP.b) } : null });
  const relayX = await startFakeNetworkRelay({ credential: "relay-x", route: (authority) => authority === `${IP.b}:8000` ? { callerSocket: b.callerSocket, caller: caller("machine-x", "100.64.0.7") } : null });
  a.writeStandin(joined("a", relayA));
  b.writeStandin(joined("b", relayB));
  const close = async () => {
    await Promise.all([a.stop(), b.stop()]);
    await Promise.all([relayA.close(), relayB.close(), relayX.close(), catalog.close()]);
    fs.rmSync(root, { recursive: true, force: true });
  };
  try {
    await Promise.all([a.start(), b.start()]);
    for (const node of [a, b]) {
      if (node.callerSocket.length >= 104) throw new Error(`the caller socket path is over the Unix limit: ${node.callerSocket}`);
      await node.gql("mutation{ installExtension(id: \"pn-standin\"){ id state } }");
      await until(`${node.name}: the stand-in on and ready`, async () => { const item = await extension(node, "pn-standin"); return item?.state === "installed" && item.enabled && item.ready && item; }, 60_000);
    }
  } catch (error) {
    await close().catch(() => undefined);
    throw error;
  }
  return Object.freeze({ root, a, b, relayA, relayB, relayX, close });
};
