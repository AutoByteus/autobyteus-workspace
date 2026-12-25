// Review probe (ARCH-REV-001, autobyteus-925). Usage: node grok-two.mjs <two-cancel|two-idle|moved-cancel|two-taken>
import { spawn, execSync } from "node:child_process"; import readline from "node:readline"; import { randomUUID } from "node:crypto";
const which = process.argv[2], cwd = "/tmp/ar925/ws", t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a.map(x => typeof x === "string" ? x : JSON.stringify(x)?.slice(0, 420)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const p = spawn("grok", ["agent", "--no-leader", "stdio"], { cwd, env: { ...process.env, GROK_SUBAGENTS: "0", GROK_WORKFLOWS: "0", GROK_ASK_USER_QUESTION: "0", GROK_FOLDER_TRUST: "0" }, stdio: ["pipe", "pipe", "ignore"] });
let id = 0, text = "", onCall; const pending = new Map(), calls = [], firstCall = new Promise(r => (onCall = r));
const flush = () => { if (text) log("TEXT", JSON.stringify(text).slice(0, 500)); text = ""; };
const req = (method, params) => new Promise(res => { const i = ++id; pending.set(i, res); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: i, method, params }) + "\n"); });
const cancel = () => { log(">>> cancel"); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "session/cancel", params: { sessionId } }) + "\n"); };
readline.createInterface({ input: p.stdout }).on("line", l => { let m; try { m = JSON.parse(l); } catch { return; }
  if (m.id !== undefined && !m.method) return pending.get(m.id)?.(m.error ? { ERROR: m.error } : m.result);
  if (m.id !== undefined) return p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "no" } }) + "\n");
  const u = m.params?.update ?? {}, k = u.sessionUpdate;
  if (k === "agent_message_chunk") { text += u.content?.text ?? ""; return; }
  if (!/queue\/changed|steer_settled|interjection$/.test(m.method) && !["turn_completed", "tool_call", "tool_call_update", "user_message_chunk"].includes(k)) return;
  flush(); if (k === "tool_call") { log(k, u.title, u.rawInput); if (/terminal/.test(u.title)) { calls.push(u.toolCallId); onCall(); } return; }
  if (k === "tool_call_update") { if (u.status === "completed" || u.status === "failed") log(k, u.status, u.content ?? u.rawOutput); return; }
  if (k === "user_message_chunk") return log(k, u.content, m.params._meta ?? {});
  if (k === "turn_completed") return log(k, u.prompt_id, u.stop_reason);
  const { sessionId: _, ...rest } = m.params; log(m.method, rest); });
await req("initialize", { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } });
const { sessionId } = await req("session/new", { cwd, mcpServers: [], _meta: { yoloMode: true } });
const say = t => req("session/prompt", { sessionId, prompt: [{ type: "text", text: t }] }).then(x => { flush(); log("PROMPT returned", x.stopReason ?? x); });
const interject = t => { const i = randomUUID(); log(">>> interject", i.slice(0, 8), t); return req("_x.ai/interject", { sessionId, interjectionId: i, text: t }).then(r => log("answer", i.slice(0, 8), r)); };
const Q1 = "Message one: what is 17 + 25?", Q2 = "Message two: what is 30 + 3?";
if (which === "two-idle") { await Promise.all([interject(Q1), interject(Q2)]); await sleep(20000); }
if (which === "two-cancel" || which === "two-taken") { say("Run in the foreground with block limit 120000 ms: sleep 40"); await firstCall; await sleep(3000); await interject(Q1); await sleep(500); await interject(Q2); await sleep(1500);
  if (which === "two-cancel") cancel(); else log("bg", await req("_x.ai/terminal/background", { sessionId, terminalId: calls[0] })); await sleep(25000); }
if (which === "moved-cancel") { say("Run in the foreground with block limit 120000 ms: sleep 4711"); await firstCall; await sleep(3000); interject("Do not stop the command. Write a 400-word story about a lighthouse."); await sleep(2000); log("bg", await req("_x.ai/terminal/background", { sessionId, terminalId: calls[0] })); await sleep(3500);
  const alive = () => { try { return execSync("pgrep -fl 'sleep 4711'").toString().trim().split("\n").length; } catch { return 0; } }; const ps = () => { try { return execSync("ps -axo pid,ppid,pgid,etime,command | grep '[s]leep 4711'").toString().trim(); } catch { return "none"; } }; log("processes before cancel", ps()); cancel(); await sleep(6000); log("processes 6 s after cancel", ps()); }
flush(); p.kill("SIGTERM"); await sleep(800); try { execSync("pkill -f '^sleep 4711'"); } catch {} process.exit(0);
