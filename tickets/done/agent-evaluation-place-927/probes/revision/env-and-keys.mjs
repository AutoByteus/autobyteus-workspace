// Round 2 (AR-011, AR-012): settings are kept unless a rule removes them; ordinary keys first, then Qwen and custom providers together. Invented values only.
//   env-and-keys.mjs <server dist folder> <new empty folder>
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import net from "node:net"; import http from "node:http"; import { randomBytes } from "node:crypto";
const [d, dir] = process.argv.slice(2); const data = path.join(dir, "server-data"); fs.mkdirSync(data, { recursive: true, mode: 0o700 });
const saved = { AUTOBYTEUS_SKILLS_PATHS: "/tmp", AUTOBYTEUS_COMPACTION_TRIGGER_RATIO: "0.6", AUTO_UPDATE_AGENT_RUNTIMES: "true", OPENAI_API_KEY: "invented", DB_NAME: "mine.db", OLLAMA_HOSTS: "http://127.0.0.1:9",
  CODEX_APP_SERVER_APPROVAL_POLICY: "never", MEDIA_OPERATION_TIMEOUT_MS: "400000", PRIVATE_NETWORK_VISIBLE: "true", HTTPS_PROXY: "http://127.0.0.1:9", NODE_EXTRA_CA_CERTS: "/invented.pem", GEMINI_SETUP_MODE: "AI_STUDIO" };
const node = { ...process.env, ...saved, USERS_OWN: "kept" };
const keep = ["AUTOBYTEUS_COMPACTION_TRIGGER_RATIO", "AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE"]; const secret = /(API[_-]?KEY|TOKEN|PASSWORD|SECRET|PRIVATE[_-]?KEY|CREDENTIAL)/i;
const env = Object.fromEntries(Object.entries(node).filter(([k]) => keep.includes(k) || !(k.startsWith("AUTOBYTEUS_") || ["DATABASE_URL", "DB_TYPE"].includes(k) || (k in saved && secret.test(k)))));
const freePort = async () => { const s = net.createServer(); await new Promise((r) => s.listen(0, "127.0.0.1", r)); const { port } = s.address(); await new Promise((r) => s.close(r)); return port; };
const port = await freePort(); const credential = "own_" + randomBytes(32).toString("base64url");
Object.assign(env, { ENABLE_UPDATE_CHECKS: "false", AUTO_UPDATE_AGENT_PACKAGES: "false", AUTO_UPDATE_SKILL_SOURCES: "false", AUTO_UPDATE_AGENT_RUNTIMES: "false", PRIVATE_NETWORK_VISIBLE: "false", OWNER_RUN_NETWORK_VISIBLE: "false",
  LOCAL_NETWORK_VISIBLE: "false", ELECTRON_RUN_AS_NODE: "1", AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${port}`, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential });
const silent = http.createServer(() => {}); await new Promise((r) => silent.listen(0, "127.0.0.1", r));
const works = http.createServer((q, s) => { s.setHeader("content-type", "application/json"); s.end(JSON.stringify({ object: "list", data: [{ id: "fake-model", object: "model" }] })); }); await new Promise((r) => works.listen(0, "127.0.0.1", r));
fs.writeFileSync(path.join(data, ".env"), ""); const log = fs.openSync(path.join(dir, "server.log"), "a"); const t = Date.now(); const at = () => ((Date.now() - t) / 1000).toFixed(1) + "s";
const child = spawn(process.execPath, [d + "/app.js", "--host", "127.0.0.1", "--port", String(port), "--data-dir", data], { env, stdio: ["ignore", log, log, "ipc"], cwd: path.dirname(d) });
let ok = false; for (let i = 0; i < 200 && !ok && child.exitCode === null; i++) { ok = await fetch(`http://127.0.0.1:${port}/rest/health`).then((r) => r.ok, () => false); if (!ok) await new Promise((r) => setTimeout(r, 200)); }
console.log(at(), "healthy", ok, "exit", child.exitCode);
const call = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${port}${p}`, { method, headers: { "content-type": "application/json", authorization: `Bearer ${credential}` }, body: body && JSON.stringify(body) }); return [r.status, await r.text()]; };
const gql = async (query, variables = {}) => { const j = JSON.parse((await call("POST", "/graphql", { query, variables }))[1]); if (j.errors) throw new Error(j.errors[0].message.slice(0, 200)); return j.data; };
if (ok) {
  const got = Object.fromEntries((await gql("{getServerSettings{key value}}")).getServerSettings.map((x) => [x.key, x.value]));
  for (const k of [...new Set([...Object.keys(saved), "OWNER_RUN_NETWORK_VISIBLE", "LOCAL_NETWORK_VISIBLE", "ENABLE_UPDATE_CHECKS"])]) console.log("  setting", k.padEnd(36), JSON.stringify(got[k]), " env", k in env);
  const add = async (ring, body) => { const [s, text] = await call("POST", `/rest/vault/keyrings/${ring}/keys`, { label: "x", value: "invented", ...body }); console.log(at(), "key", ring, s, s === 201 ? "" : text.slice(0, 160)); };
  const provider = (name, p) => gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name, baseUrl: `http://127.0.0.1:${p}/v1`, apiKey: "invented" } }).then(() => console.log(at(), "provider", name, "stored"), (e) => console.log(at(), "provider", name, "FAILED", e.message));
  for (const ring of ["provider.openai.api-key", "provider.anthropic.api-key", "provider.google.gemini-ai-studio-api-key"]) await add(ring, {});
  await Promise.all([add("provider.qwen.api-key", { baseUrl: `http://127.0.0.1:${silent.address().port}/v1` }), provider("Silent", silent.address().port), ...["A", "B", "C"].map((n) => provider("Works " + n, works.address().port))]);
  const rings = JSON.parse((await call("GET", "/rest/vault"))[1]).keyrings.filter((r) => r.keys.length); console.log(at(), "in the vault:", rings.map((r) => r.id).join(" "));
  console.log("custom providers:", JSON.parse(fs.readFileSync(path.join(data, "llm/custom-llm-providers.json"), "utf8")).providers.map((p) => p.name).join(", ")); console.log("db folder:", fs.readdirSync(path.join(data, "db")).join(" "));
}
child.send?.("autobyteus.embedded-server.shutdown.v1:request"); const code = await new Promise((r) => { child.on("exit", r); setTimeout(() => { child.kill("SIGKILL"); r("forced"); }, 20000).unref(); });
console.log(at(), "stopped, exit", code); process.exit(0);
