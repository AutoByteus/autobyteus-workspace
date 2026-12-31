// Probe for the design's contract: starts one test instance as the app would. Run with the app's own program as Node.
//   host.mjs <folder> <package folder>      stays until killed; writes <folder>/host.json when ready
import { spawn, execFileSync } from "node:child_process"; import { randomBytes } from "node:crypto";
import fs from "node:fs"; import net from "node:net"; import path from "node:path"; import { startFakeModel } from "./fake-model.mjs";
const [dir, pkg] = process.argv.slice(2); const here = path.dirname(new URL(import.meta.url).pathname);
const data = path.join(dir, "server-data"); const entry = path.join(process.resourcesPath, "server/dist/app.js");
const t0 = Date.now(); const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s`, ...a);
const freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
const seen = []; const KEY = "fake-key-" + randomBytes(6).toString("hex"); const model = await startFakeModel(KEY, seen);
const port = await freePort(); fs.mkdirSync(data, { recursive: true, mode: 0o700 }); for (const d of ["db", "logs", "download"]) fs.mkdirSync(path.join(data, d));
fs.writeFileSync(path.join(data, ".env"), `APP_ENV=production\nLOG_LEVEL=INFO\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\n`);
const credential = "own_" + randomBytes(32).toString("base64url"); fs.writeFileSync(path.join(dir, "credential"), credential, { mode: 0o600 });
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(AUTOBYTEUS_|DATABASE_URL$|DB_TYPE$)/.test(k)));
const out = fs.openSync(path.join(dir, "server.log"), "a");
const child = spawn(process.execPath, [path.join(here, "entry.mjs"), "--host", "127.0.0.1", "--port", String(port), "--data-dir", data], { cwd: path.dirname(path.dirname(entry)),
  stdio: ["ignore", out, out, "ipc"], env: { ...env, ELECTRON_RUN_AS_NODE: "1", AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${port}`, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential, PROBE_APP_ENTRY: entry } });
child.on("message", (m) => say("child says", m)); child.on("exit", (c, s) => say("child exit", c, s));
for (let i = 0; i < 240; i++) { if (await fetch(`http://127.0.0.1:${port}/rest/health`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 250)); }
say("healthy, pid", child.pid);
const call = async (method, p, body, cred = credential) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method, headers: { "content-type": "application/json", ...(cred ? { authorization: `Bearer ${cred}` } : {}) }, body: body && JSON.stringify(body) }); return [r.status, await r.text()]; };
const gql = async (query, variables = {}) => { const j = JSON.parse((await call("POST", "/graphql", { query, variables }))[1]); if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 600)); return j.data; };
say("no credential ->", (await call("GET", "/rest/vault", null, null))[0], "| launch credential ->", (await call("GET", "/rest/vault"))[0]);
const add = async (ring, body) => { const [s, t] = await call("POST", `/rest/vault/keyrings/${ring}/keys`, body); say("key", ring, "->", s, s === 201 ? "in use: " + Boolean(JSON.parse(t).inUse) : t.slice(0, 200)); };
await add("provider.deepseek.api-key", { label: "From AutoByteus", value: "not-a-real-key" }); await add("provider.anthropic.api-key", { label: "From AutoByteus", value: "not-a-real-key" });
await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Fake Local", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } }).then(() => say("custom provider created"), (e) => say("custom provider FAILED", e.message));
await gql("mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){__typename}}", { i: { sourceKind: "LOCAL_PATH", source: pkg } });
say("agents", JSON.stringify((await gql("{agentDefinitions{id name toolNames}}")).agentDefinitions));
fs.writeFileSync(path.join(dir, "host.json"), JSON.stringify({ port, pid: child.pid, host: process.pid })); say("READY"); 
setInterval(() => fs.writeFileSync(path.join(dir, "seen.json"), JSON.stringify(seen, null, 1)), 500);
process.on("SIGUSR2", () => { say("stop asked"); child.send("autobyteus.embedded-server.shutdown.v1:request"); });
