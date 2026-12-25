// Ticket autobyteus-925. Grok edge cases of `_x.ai/interject`. Usage: node grok-edge.mjs <shape|idle|late|cancel|image|parallel>
import { spawn } from "node:child_process"; import readline from "node:readline"; import { randomUUID } from "node:crypto";
const which = process.argv[2]; const cwd = "/tmp/ab925-probe/ws"; const t0 = Date.now(); const ts = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6); const log = (...a) => console.log(ts(), ...a.map((x) => typeof x === "string" ? x : JSON.stringify(x)?.slice(0, 700))); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const p = spawn(process.env.GROK_BIN ?? "grok", ["agent", "--no-leader", "stdio"], { cwd, env: { ...process.env, GROK_SUBAGENTS: "0", GROK_WORKFLOWS: "0", GROK_ASK_USER_QUESTION: "0", GROK_FOLDER_TRUST: "0" }, stdio: ["pipe", "pipe", "ignore"] });
let id = 0; const pending = new Map(); let text = ""; let onText, onCall; const firstText = new Promise((r) => (onText = r)); const firstCall = new Promise((r) => (onCall = r)); const calls = [];
const flush = () => { if (text) log("TEXT", JSON.stringify(text).slice(0, 900)); text = ""; };
const req = (method, params) => new Promise((res) => { const i = ++id; pending.set(i, res); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: i, method, params }) + "\n"); });
readline.createInterface({ input: p.stdout }).on("line", (l) => { let m; try { m = JSON.parse(l); } catch { return; }
  if (m.id !== undefined && !m.method) return pending.get(m.id)?.(m.error ? { ERROR: m.error } : m.result);
  if (m.id !== undefined) return p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "no" } }) + "\n");
  const u = m.params?.update ?? {}; const k = u.sessionUpdate;
  if (k === "agent_message_chunk") { text += u.content?.text ?? ""; onText(); return; } if (k === "agent_thought_chunk") return;
  if (/hook|summary|response_completed|session_info/.test(k ?? "") || /sessions\/changed|models|commands|mcp|announce|settings|usage|config|git|fs/i.test(m.method)) return; flush();
  if (k === "tool_call") { calls.push(u.toolCallId); log(k, u.title, u.rawInput); onCall(); return; } if (k === "tool_call_update") { if (u.status === "completed" || u.status === "failed") log(k, u.status, u.toolCallId.slice(0, 14), u.content ?? u.rawOutput); return; }
  log(m.method, k ?? "", m.params); });
await req("initialize", { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } });
const s = await req("session/new", { cwd, mcpServers: [], _meta: { yoloMode: true } }); const sessionId = s.sessionId;
const say = (t) => { const r = req("session/prompt", { sessionId, prompt: [{ type: "text", text: t }] }); r.then((x) => { flush(); log("PROMPT returned", x.stopReason ?? x); }); return r; };
const interject = (extra) => { log(">>> interject"); return req("_x.ai/interject", { sessionId, interjectionId: randomUUID(), ...extra }).then((r) => log("interject ->", r)); };
if (which === "shape") { await interject({}); await interject({ text: 5 }); await interject({ text: "a", content: 5 }); await interject({ content: [{ type: "text", text: "x" }] }); }
if (which === "idle") { await interject({ text: "Say hello." }); await sleep(15000); }
if (which === "late") { say("Write a 250-word story about a lighthouse. No tools."); await firstText; await interject({ text: "Also: what is 17 + 25?" }); await sleep(45000); }
if (which === "cancel") { say("Run in the foreground with block limit 120000 ms: sleep 40"); await firstCall; await sleep(4000); await interject({ text: "What is 17 + 25?" }); await sleep(1500); log(">>> cancel"); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "session/cancel", params: { sessionId } }) + "\n"); await sleep(20000); }
if (which === "image") { const png = "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAUElEQVR42u3PQQ0AAAjEMMC/50MFj4ZWwLZ9NgYCAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAh8sWgABgFYcZQAAAABJRU5ErkJggg=="; say("Run in the foreground with block limit 120000 ms: sleep 8"); await firstCall; await sleep(2000); await interject({ text: "Did a picture come with this message? Yes or no, and its main colour.", content: [{ type: "text", text: "Did a picture come with this message? Yes or no, and its main colour." }, { type: "image", mimeType: "image/png", data: png }] }); await sleep(25000); }
if (which === "parallel") { say("In ONE response, call the terminal tool twice, both in the foreground with block limit 120000 ms: (1) echo A; sleep 40; echo A-end   (2) echo B; sleep 41; echo B-end . Wait for both, then report."); await firstCall; await sleep(6000); await interject({ text: "What is 17 + 25? And which commands are running?" }); await sleep(3000); for (const c of calls) { log(">>> background", c.slice(0, 14)); log("->", await req("_x.ai/terminal/background", { sessionId, terminalId: c })); } await sleep(30000); }
flush(); p.kill("SIGTERM"); await sleep(800); process.exit(0);
