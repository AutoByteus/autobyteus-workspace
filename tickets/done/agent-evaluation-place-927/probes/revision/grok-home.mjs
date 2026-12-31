// AR-014: a private Grok home with copied settings and linked folders: does Grok start under each sandbox profile, and is it signed in
// although the sign-in file lies outside that home?
// Uses the user's real sign-in for one short turn per profile, as a test would. GROK_AUTH_PATH at the user's file.
//   node grok-auth.mjs [profile ...]
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawn, spawnSync } from "node:child_process"; import readline from "node:readline";
const H = os.homedir(); const AUTH = `${H}/.grok/auth.json`;
const B = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "ev927-auth-"));
const COPIED = ["config.toml", "requirements.toml", "managed_config.toml", "managed_config.sig.json", "sandbox.toml", "lsp.json", "AGENTS.md", "hooks-paths", "disabled-hooks", "team_hooks.json", "team_hooks.sig.json"];
const LINKED = ["rules", "skills", "managed-skills", "plugins", "installed-plugins", "agents", "workflows", "roles", "personas"];
async function one(profile) {
  const d = `${B}/${profile}`; for (const n of ["grok", "ws"]) fs.mkdirSync(`${d}/${n}`, { recursive: true, mode: 0o700 });
  // The user's Grok home, as the design takes it: files and hooks copied, the other folders linked. Folders he does not have are invented.
  const user = `${d}/user`; fs.mkdirSync(user);
  for (const n of LINKED) { const real = `${H}/.grok/${n}`; if (fs.existsSync(real)) fs.symlinkSync(real, `${user}/${n}`); else fs.mkdirSync(`${user}/${n}`); }
  if (fs.existsSync(`${H}/.grok/hooks`)) fs.cpSync(`${H}/.grok/hooks`, `${user}/hooks`, { recursive: true, dereference: true }); else fs.mkdirSync(`${user}/hooks`);
  for (const n of COPIED) if (fs.existsSync(`${H}/.grok/${n}`)) fs.copyFileSync(`${H}/.grok/${n}`, `${user}/${n}`);
  for (const [n, text] of [["lsp.json", "{}"], ["AGENTS.md", "Be brief."], ["hooks-paths", ""], ["disabled-hooks", ""], ["sandbox.toml", ""]]) if (!fs.existsSync(`${user}/${n}`)) fs.writeFileSync(`${user}/${n}`, text);
  if (profile !== "off") fs.appendFileSync(`${user}/config.toml`, `\n[sandbox]\nprofile = "${profile}"\n`);
  for (const n of [...COPIED, "hooks"]) if (fs.existsSync(`${user}/${n}`)) fs.cpSync(`${user}/${n}`, `${d}/grok/${n}`, { recursive: true, dereference: true });
  for (const n of LINKED) fs.symlinkSync(fs.realpathSync(`${user}/${n}`), `${d}/grok/${n}`);
  const settingsBefore = fs.statSync(`${H}/.grok/config.toml`).mtimeMs;
  const before = fs.statSync(AUTH).mtimeMs;
  const p = spawn("grok", ["agent", "--no-leader", "stdio"], { cwd: `${d}/ws`, stdio: ["pipe", "pipe", "pipe"], env: { PATH: process.env.PATH, HOME: H, USER: process.env.USER, TMPDIR: os.tmpdir(), GROK_HOME: `${d}/grok`, GROK_AUTH_PATH: AUTH, GROK_FOLDER_TRUST: "0", GROK_SUBAGENTS: "0" } });
  let err = "", text = ""; p.stderr.on("data", (c) => { err += c; }); p.stdin.on("error", () => {});
  const wait = new Map(); let k = 0;
  readline.createInterface({ input: p.stdout }).on("line", (l) => { let m; try { m = JSON.parse(l); } catch { return; }
    if (m.id !== undefined && !m.method) wait.get(m.id)?.(m);
    else if (m.method === "session/update") { const u = m.params?.update; if (u?.sessionUpdate === "agent_message_chunk") text += u.content?.text ?? ""; }
    else if (m.method === "session/request_permission") p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { outcome: { outcome: "cancelled" } } }) + "\n"); });
  const call = (method, params) => new Promise((r) => { const id = ++k; wait.set(id, r); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n"); setTimeout(() => r({ timeout: method }), 60_000); p.on("exit", (c) => setTimeout(() => r({ exit: c }), 200)); });
  const init = await call("initialize", { protocolVersion: 1, clientCapabilities: {} });
  const s = init.result ? await call("session/new", { cwd: `${d}/ws`, mcpServers: [] }) : init;
  const t = s.result ? await call("session/prompt", { sessionId: s.result.sessionId, prompt: [{ type: "text", text: "Answer with the single word done." }] }) : s;
  p.kill(); await new Promise((r) => setTimeout(r, 1500));
  console.log(`${profile}: ${t.result ? "answered " + JSON.stringify(text.slice(0, 30)) : JSON.stringify(t).slice(0, 300)} | sign-in file changed: ${fs.statSync(AUTH).mtimeMs !== before}, settings changed: ${fs.statSync(`${H}/.grok/config.toml`).mtimeMs !== settingsBefore}${t.result ? "" : " | " + err.trim().split("\n").slice(-2).join(" / ").slice(0, 400)}`);
  const logs = spawnSync("grep", ["-rhaoiE", "[^\"]{0,80}auth[^\"]{0,60}(denied|not permitted|lock|read-only)[^\"]{0,80}", `${d}/grok/logs`], { encoding: "utf8" }).stdout.split("\n").filter(Boolean);
  if (logs.length) console.log("   log:", [...new Set(logs)].slice(0, 4).join(" | ").replaceAll(H, "~").slice(0, 600));
}
try { for (const profile of process.argv.slice(2).length ? process.argv.slice(2) : ["off", "workspace", "read-only", "strict"]) await one(profile); }
finally { fs.rmSync(B, { recursive: true, force: true }); }
process.exit(0);
