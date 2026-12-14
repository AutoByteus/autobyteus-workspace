// My own journey over ONE built server (dist/app.js of the clone), the way the owner's app drives it: GraphQL over loopback with the launch owner credential.
// Covers UC-002 (read) and UC-003 (set / refuse) through the real composition, the real settings service and the real <data>/.env.
// usage: node journey.mjs <serverRoot> <workDir>   (a synthetic random launch credential; nothing is printed of it)
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const [serverRoot, work] = process.argv.slice(2);
const appEntry = path.join(serverRoot, "dist", "app.js");
const credential = `own_${randomBytes(32).toString("base64url")}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (file) => (fs.existsSync(file) ? createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16) : "(absent)");
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
let failures = 0;
const check = (id, what, ok, observed) => { if (!ok) failures += 1; console.log(`${ok ? "OK  " : "FAIL"} ${id} ${what}${observed === undefined ? "" : ` | observed: ${JSON.stringify(observed)}`}`); };
const obs = (line) => console.log(`OBS  ${line}`);

class Node {
  constructor(name, dataDir, port, initialEnv) {
    this.name = name; this.dataDir = dataDir; this.port = port; this.home = path.join(work, name, "home"); this.logs = [];
    fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(this.home, { recursive: true });
    this.envFile = path.join(dataDir, ".env");
    if (initialEnv !== undefined) fs.writeFileSync(this.envFile, initialEnv);
  }
  get baseUrl() { return `http://127.0.0.1:${this.port}`; }
  async start() {
    const env = { PATH: process.env.PATH, HOME: this.home, TMPDIR: process.env.TMPDIR, APP_ENV: "test", LOG_LEVEL: "WARN", HTTP_ACCESS_LOG_MODE: "off",
      AUTOBYTEUS_SERVER_HOST: this.baseUrl, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential };
    this.child = spawn(process.execPath, [appEntry, "--host", "127.0.0.1", "--port", String(this.port), "--data-dir", this.dataDir], { cwd: serverRoot, env, stdio: ["ignore", "pipe", "pipe"] });
    const collect = (chunk) => { this.logs.push(...chunk.toString("utf8").split(/\r?\n/).filter(Boolean)); while (this.logs.length > 200) this.logs.shift(); };
    this.child.stdout.on("data", collect); this.child.stderr.on("data", collect);
    const end = Date.now() + 120_000;
    while (Date.now() < end) {
      if (this.child.exitCode !== null) throw new Error(`${this.name} exited ${this.child.exitCode}: ${this.logs.slice(-15).join(" | ").replaceAll(credential, "own_***")}`);
      if ((await fetch(`${this.baseUrl}/rest/health`).catch(() => null))?.ok) return;
      await sleep(300);
    }
    throw new Error(`${this.name} did not become healthy`);
  }
  async stop() {
    const child = this.child; if (!child || child.exitCode !== null) return;
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill("SIGTERM"); await Promise.race([exited, sleep(15_000)]);
    if (child.exitCode === null) { child.kill("SIGKILL"); await sleep(500); }
    obs(`${this.name} stopped (exit code ${child.exitCode}, signal ${child.signalCode})`);
  }
  async gql(query, variables) {
    const res = await fetch(`${this.baseUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: JSON.stringify({ query, variables }) });
    return res.json();
  }
  visibility() { return this.gql("query { nodeVisibility { privateNetwork localNetwork } }").then((a) => a.data?.nodeVisibility ?? { error: a.errors?.[0]?.message }); }
  set(variables) { return this.gql("mutation($p: Boolean, $l: Boolean) { setNodeVisibility(privateNetwork: $p, localNetwork: $l) { privateNetwork localNetwork } }", variables); }
  setOmitted() { return this.gql("mutation { setNodeVisibility { privateNetwork localNetwork } }"); }
  keyLines() { return fs.existsSync(this.envFile) ? fs.readFileSync(this.envFile, "utf8").split(/\r?\n/).filter((l) => /^(PRIVATE_NETWORK_VISIBLE|LOCAL_NETWORK_VISIBLE)\s*=/.test(l)) : []; }
  envSha() { return sha(this.envFile); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const code = (a) => a.errors?.[0]?.extensions?.code ?? null;
const baseEnv = (port) => `AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\nAPP_ENV=test\nLOG_LEVEL=WARN\nHTTP_ACCESS_LOG_MODE=off\n`;

const nodes = [];
try {
  console.log(`# journey: server ${path.relative(process.cwd(), appEntry)} (sha256 of node-visibility.js: ${sha(path.join(serverRoot, "dist/private-network/node-visibility.js"))}); label ${process.env.JOURNEY_LABEL ?? "HEAD"}`);
  // ---- Journey 1: a fresh node, the owner reads and changes the two switches (UC-002, UC-003)
  const port1 = await freePort();
  const n = new Node("fresh", path.join(work, "fresh", "data"), port1, baseEnv(port1)); nodes.push(n);
  await n.start(); obs(`fresh node up on 127.0.0.1:${port1} (not 8000/8001)`);
  check("J1", "a fresh node: both switches off, nothing stored under either key", eq(await n.visibility(), { privateNetwork: false, localNetwork: false }) && n.keyLines().length === 0, { state: await n.visibility(), stored: n.keyLines() });
  const on = await n.set({ p: true });
  check("J2", "Visible on my private network on: the answer and the next read say private on, local off; the setting is stored as PRIVATE_NETWORK_VISIBLE=true and the local key is not written", eq(on.data?.setNodeVisibility, { privateNetwork: true, localNetwork: false }) && eq(await n.visibility(), { privateNetwork: true, localNetwork: false }) && eq(n.keyLines(), ["PRIVATE_NETWORK_VISIBLE=true"]), { answer: on.data?.setNodeVisibility ?? on.errors, stored: n.keyLines() });
  const shaAfterOn = n.envSha();
  const nulls = await n.set({ p: null, l: null }); const omitted = await n.setOmitted();
  check("J3", "null arguments and no arguments write nothing (the stored file is byte-identical) and answer the unchanged state", eq(nulls.data?.setNodeVisibility, { privateNetwork: true, localNetwork: false }) && eq(omitted.data?.setNodeVisibility, { privateNetwork: true, localNetwork: false }) && n.envSha() === shaAfterOn, { nulls: nulls.data?.setNodeVisibility ?? nulls.errors, omitted: omitted.data?.setNodeVisibility ?? omitted.errors, envShaBefore: shaAfterOn, envShaAfter: n.envSha() });
  const refused = await n.set({ l: true });
  check("J4", "Visible on my local network while this node does not accept its local network: refused with LOCAL_NETWORK_NOT_ALLOWED; the local switch stays off and nothing is written", code(refused) === "LOCAL_NETWORK_NOT_ALLOWED" && eq(await n.visibility(), { privateNetwork: true, localNetwork: false }) && n.envSha() === shaAfterOn && !n.keyLines().some((l) => l.startsWith("LOCAL_")), { code: code(refused), message: refused.errors?.[0]?.message, state: await n.visibility() });
  const refusedWithPrivate = await n.set({ p: false, l: true });
  check("J5", "a refused local switch given together with a private switch writes nothing at all (the private switch stays on, the file is byte-identical)", code(refusedWithPrivate) === "LOCAL_NETWORK_NOT_ALLOWED" && eq(await n.visibility(), { privateNetwork: true, localNetwork: false }) && n.envSha() === shaAfterOn && eq(n.keyLines(), ["PRIVATE_NETWORK_VISIBLE=true"]), { code: code(refusedWithPrivate), state: await n.visibility(), stored: n.keyLines() });
  const localOff = await n.set({ l: false });
  check("J6", "turning the local switch off is always allowed and is stored: LOCAL_NETWORK_VISIBLE=false", eq(localOff.data?.setNodeVisibility, { privateNetwork: true, localNetwork: false }) && eq(n.keyLines().sort(), ["LOCAL_NETWORK_VISIBLE=false", "PRIVATE_NETWORK_VISIBLE=true"]), { answer: localOff.data?.setNodeVisibility ?? localOff.errors, stored: n.keyLines() });
  await n.stop(); await n.start(); obs("fresh node restarted on the same data folder");
  check("J7", "after a restart the stored switches read the same: private on, local off", eq(await n.visibility(), { privateNetwork: true, localNetwork: false }) && eq(n.keyLines().sort(), ["LOCAL_NETWORK_VISIBLE=false", "PRIVATE_NETWORK_VISIBLE=true"]), { state: await n.visibility(), stored: n.keyLines() });
  const off = await n.set({ p: false });
  check("J8", "Visible off: the answer and the next read say off, stored as PRIVATE_NETWORK_VISIBLE=false", eq(off.data?.setNodeVisibility, { privateNetwork: false, localNetwork: false }) && eq(await n.visibility(), { privateNetwork: false, localNetwork: false }) && n.keyLines().includes("PRIVATE_NETWORK_VISIBLE=false"), { answer: off.data?.setNodeVisibility ?? off.errors, stored: n.keyLines() });
  await n.stop();

  // ---- Journey 2: data written before this change (the stored keys and values are untouched): readings through the real settings service
  for (const [label, stored, expected] of [
    ["J9", "PRIVATE_NETWORK_VISIBLE=true\nLOCAL_NETWORK_VISIBLE=true\n", { privateNetwork: true, localNetwork: true }],
    ["J10", "PRIVATE_NETWORK_VISIBLE=TRUE\nLOCAL_NETWORK_VISIBLE=yes\n", { privateNetwork: true, localNetwork: false }],
    ["J11", "PRIVATE_NETWORK_VISIBLE=\nLOCAL_NETWORK_VISIBLE=false\n", { privateNetwork: false, localNetwork: false }],
  ]) {
    const port = await freePort();
    const d = new Node(label.toLowerCase(), path.join(work, label.toLowerCase(), "data"), port, baseEnv(port) + stored); nodes.push(d);
    await d.start();
    const state = await d.visibility();
    check(label, `an existing data folder with ${JSON.stringify(stored.trim().split("\n"))} reads as the stored state through the real settings service`, eq(state, expected), { state, expected });
    await d.stop();
  }
} catch (error) {
  failures += 1; console.log(`FAIL journey aborted: ${String(error.message ?? error).replaceAll(credential, "own_***")}`);
} finally {
  for (const n of nodes) await n.stop().catch(() => {});
}
console.log(`# journey result: ${failures === 0 ? "ALL OK" : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
