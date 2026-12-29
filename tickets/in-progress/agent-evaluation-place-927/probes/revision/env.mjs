// The environment rule of the design (AR-004), with invented settings of "this node". No key, no model call.
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import net from "node:net"; import { randomBytes } from "node:crypto";
const [d, dir] = process.argv.slice(2); const data = path.join(dir, "server-data"); fs.mkdirSync(data, { recursive: true, mode: 0o700 });
const saved = { AUTOBYTEUS_SKILLS_PATHS: "/tmp", AUTOBYTEUS_MODEL_ROUTING_ENABLED: "true", ENABLE_UPDATE_CHECKS: "true", AUTO_UPDATE_AGENT_RUNTIMES: "true", OPENAI_API_KEY: "invented", DB_NAME: "mine.db",
  OLLAMA_HOSTS: "http://127.0.0.1:9", DEFAULT_IMAGE_GENERATION_MODEL: "invented-image", GEMINI_SETUP_MODE: "AI_STUDIO", CODEX_APP_SERVER_SANDBOX: "read-only", PRIVATE_NETWORK_VISIBLE: "true" };
const node = { ...process.env, ...saved, AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: "1", USERS_OWN: "kept" }; // this node: saved settings are in its environment
const pass = ["OLLAMA_HOSTS", "LMSTUDIO_HOSTS", "GEMINI_SETUP_MODE", "DEFAULT_IMAGE_GENERATION_MODEL", "CODEX_APP_SERVER_SANDBOX"];
const s = net.createServer(); await new Promise((r) => s.listen(0, "127.0.0.1", r)); const { port } = s.address(); await new Promise((r) => s.close(r));
const credential = "own_" + randomBytes(32).toString("base64url");
const env = Object.fromEntries(Object.entries(node).filter(([k]) => !k.startsWith("AUTOBYTEUS_") && !(k in saved) && !["DATABASE_URL", "DB_TYPE"].includes(k)));
for (const k of pass) if (node[k] !== undefined) env[k] = node[k];
Object.assign(env, { ENABLE_UPDATE_CHECKS: "false", AUTO_UPDATE_AGENT_PACKAGES: "false", AUTO_UPDATE_SKILL_SOURCES: "false", AUTO_UPDATE_AGENT_RUNTIMES: "false", ELECTRON_RUN_AS_NODE: "1",
  AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${port}`, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential });
fs.writeFileSync(path.join(data, ".env"), ""); const log = fs.openSync(path.join(dir, "server.log"), "a"); const t = Date.now();
const child = spawn(process.execPath, [d + "/app.js", "--host", "127.0.0.1", "--port", String(port), "--data-dir", data], { env, stdio: ["ignore", log, log, "ipc"], cwd: path.dirname(d) });
let ok = false; for (let i = 0; i < 200 && !ok && child.exitCode === null; i++) { ok = await fetch(`http://127.0.0.1:${port}/rest/health`).then((r) => r.ok, () => false); if (!ok) await new Promise((r) => setTimeout(r, 200)); }
console.log("healthy", ok, Date.now() - t, "ms, exit", child.exitCode);
if (ok) {
  const r = await fetch(`http://127.0.0.1:${port}/graphql`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + credential }, body: JSON.stringify({ query: "{getServerSettings{key value}}" }) }).then((x) => x.json());
  const got = Object.fromEntries((r.data?.getServerSettings ?? []).map((x) => [x.key, x.value])); if (r.errors) console.log(JSON.stringify(r.errors).slice(0, 300));
  for (const k of new Set([...Object.keys(saved), ...pass, "AUTO_UPDATE_AGENT_PACKAGES", "AUTO_UPDATE_SKILL_SOURCES"])) console.log(" ", k.padEnd(34), JSON.stringify(got[k]));
  console.log("settings file now holds:", fs.readFileSync(path.join(data, ".env"), "utf8").split("\n").map((l) => l.split("=")[0]).filter(Boolean).join(" ") || "nothing");
}
child.send?.("autobyteus.embedded-server.shutdown.v1:request"); const end = Date.now(); const code = await new Promise((r) => { child.on("exit", r); setTimeout(() => { child.kill("SIGKILL"); r("forced"); }, 20000).unref(); });
console.log("stopped, exit", code, Date.now() - end, "ms"); process.exit(0);
