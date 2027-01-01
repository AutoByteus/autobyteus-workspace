// Talks ACP to the real Grok CLI without AutoByteus. Records every message's time, method and, for tool calls, its fields.
import { spawn } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const [mode, promptText, approveAfter = "0"] = process.argv.slice(2);
const home = fs.mkdtempSync(path.join(os.tmpdir(), "grokhome-")); const ws = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "grokws-")));
fs.symlinkSync(path.join(os.homedir(), ".grok/auth.json"), path.join(home, "auth.json"));
const env = { HOME: home, PATH: process.env.PATH, TMPDIR: os.tmpdir(), GROK_HOME: home, GROK_SUBAGENTS: "0", GROK_WORKFLOWS: "0", GROK_ASK_USER_QUESTION: "0", GROK_FOLDER_TRUST: "0", GROK_DISABLE_AUTOUPDATER: "1" };
const child = spawn(path.join(os.homedir(), ".grok/bin/grok"), ["agent", "stdio"], { cwd: ws, env, stdio: ["pipe", "pipe", "ignore"] });
let id = 0; const waiting = new Map(); let t0 = null; const rows = [];
const send = (m) => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
const call = (method, params) => new Promise((ok, no) => { const n = ++id; waiting.set(n, { ok, no }); send({ id: n, method, params }); });
const short = (v) => { const s = JSON.stringify(v); return s && s.length > 260 ? s.slice(0, 260) + "…" : s; };
const log = (text) => { if (t0) rows.push(`${((Date.now() - t0) / 1000).toFixed(2).padStart(7)} s  ${text}`); };
let rest = "", last = "", same = 0;
child.stdout.on("data", (c) => { rest += c; const ls = rest.split("\n"); rest = ls.pop(); for (const l of ls) if (l.trim()) on(JSON.parse(l)); });
function on(m) {
  if (m.id !== undefined && !m.method) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w?.no(new Error(JSON.stringify(m.error))) : w?.ok(m.result); return; }
  const u = m.params?.update; const kind = u?.sessionUpdate;
  const name = `${m.method}${kind ? " " + kind : ""}`;
  if (/chunk$/.test(kind ?? "")) { if (name === last) { same++; return; } }
  last = name;
  const detail = kind && /tool_call|interaction|hook|task|terminal|exec/.test(kind) ? short({ ...u, sessionUpdate: undefined }) : m.method === "session/request_permission" ? short(m.params.toolCall) : "";
  log(`${name} ${detail}`);
  if (m.method === "session/request_permission") setTimeout(() => {
    const option = m.params.options.find((o) => o.kind === "allow_once"); log(`>>> we approve (${option.optionId})`);
    send({ id: m.id, result: { outcome: { outcome: "selected", optionId: option.optionId } } }); }, Number(approveAfter) * 1000);
  else if (m.id !== undefined) send({ id: m.id, error: { code: -32601, message: "not supported" } });
}
// the command's own start and end, seen in the workspace
const files = new Set(); const watch = setInterval(() => { for (const f of fs.readdirSync(ws)) if (/^(start|end)/.test(f) && !files.has(f)) { files.add(f); log(`*** the command itself wrote ${f}`); } }, 50);
const stop = setTimeout(() => child.kill(), 240000);
try {
  const init = await call("initialize", { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false }, clientInfo: { name: "probe", version: "1" } });
  console.log("agent version", init._meta?.agentVersion ?? init.agentInfo?.version ?? "?");
  const s = await call("session/new", { cwd: ws, mcpServers: [], _meta: { yoloMode: mode === "yolo" } });
  await call("session/set_config_option", { sessionId: s.sessionId, configId: "model", value: "grok-4.5" }).catch((e) => console.log("model", e.message));
  t0 = Date.now();
  const r = await call("session/prompt", { sessionId: s.sessionId, prompt: [{ type: "text", text: promptText }] });
  log(`prompt answered ${r.stopReason}`);
} catch (e) { log("error " + e.message); }
clearInterval(watch); clearTimeout(stop); console.log(rows.join("\n")); child.kill();
setTimeout(() => { fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(ws, { recursive: true, force: true }); process.exit(0); }, 800);
