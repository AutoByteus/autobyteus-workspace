// Ticket autobyteus-925. Real Grok CLI over ACP, launched as AutoByteus does: how a message reaches a turn busy with a command.
// Usage: GROK_BIN=... node grok-busy.mjs <case>; cases: prompt | interject | background | both | mcp
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import readline from "node:readline"; import { randomUUID } from "node:crypto";
const which = process.argv[2]; const cwd = "/tmp/ab925-probe/ws"; const t0 = Date.now();
const ts = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6); const log = (...a) => console.log(ts(), ...a); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slow = "/tmp/ab925-probe/slow-mcp.mjs";
fs.writeFileSync(slow, `import readline from "node:readline"; const w=(m)=>process.stdout.write(JSON.stringify(m)+"\\n");
readline.createInterface({input:process.stdin}).on("line",(l)=>{const m=JSON.parse(l); if(m.id===undefined) return;
if(m.method==="initialize") return w({jsonrpc:"2.0",id:m.id,result:{protocolVersion:m.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:"probe",version:"1"}}});
if(m.method==="tools/list") return w({jsonrpc:"2.0",id:m.id,result:{tools:[{name:"slow_lookup",description:"Looks a value up. Slow.",inputSchema:{type:"object",properties:{q:{type:"string"}}}}]}});
if(m.method==="tools/call") return void setTimeout(()=>w({jsonrpc:"2.0",id:m.id,result:{content:[{type:"text",text:"value=42"}]}}),50000);
w({jsonrpc:"2.0",id:m.id,result:{}});});`);
const p = spawn(process.env.GROK_BIN ?? "grok", ["agent", "--no-leader", "stdio"], { cwd, env: { ...process.env, GROK_SUBAGENTS: "0", GROK_WORKFLOWS: "0", GROK_ASK_USER_QUESTION: "0", GROK_FOLDER_TRUST: "0" }, stdio: ["pipe", "pipe", "ignore"] });
let id = 0; const pending = new Map(); let onCall; const called = new Promise((r) => (onCall = r)); let toolCallId; let text = "";
const flush = () => { if (text) log("TEXT", JSON.stringify(text)); text = ""; };
const req = (method, params) => new Promise((res) => { const i = ++id; pending.set(i, res); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: i, method, params }) + "\n"); });
readline.createInterface({ input: p.stdout }).on("line", (l) => { let m; try { m = JSON.parse(l); } catch { return; }
  if (m.id !== undefined && !m.method) { pending.get(m.id)?.(m.error ? { ERROR: m.error } : m.result); return; }
  if (m.id !== undefined) { if (m.method === "session/request_permission") { const o = m.params.options.find((x) => /allow/i.test(x.kind)); return p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { outcome: { outcome: "selected", optionId: o.optionId } } }) + "\n"); } return p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "no" } }) + "\n"); }
  const u = m.params?.update ?? {}; const k = u.sessionUpdate;
  if (k === "agent_message_chunk") { text += u.content?.text ?? ""; return; } if (k === "agent_thought_chunk") return; flush();
  if (k === "tool_call" || k === "tool_call_update") { if (k === "tool_call" && /tick|slow_lookup/.test(JSON.stringify(u))) { toolCallId = u.toolCallId; onCall(); } if (k === "tool_call" || u.status === "completed" || u.status === "failed") log(k, u.status ?? "", JSON.stringify({ id: u.toolCallId, title: u.title, raw: u.rawInput, out: u.rawOutput }).slice(0, 700)); return; }
  if (/models|commands|mcp|announce|settings|usage|config/i.test(m.method + (k ?? ""))) return;
  log(m.method, JSON.stringify(m.params).slice(0, 600)); });
await req("initialize", { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } });
const s = await req("session/new", { cwd, mcpServers: which === "mcp" ? [{ name: "probe", command: process.execPath, args: [slow], env: [] }] : [], _meta: { yoloMode: true } });
const sessionId = s.sessionId; log("session", s.ERROR ?? "ok", JSON.stringify(s.models?.currentModelId ?? ""));
const cmd = "for i in $(seq 1 45); do echo tick $i; python3 -c 'import time; time.sleep(1)'; done";
req("session/prompt", { sessionId, prompt: [{ type: "text", text: which === "mcp" ? "Call the slow_lookup tool of the probe MCP server with q='a' and report the value." : `Run this shell command in the foreground with a block limit of 120000 ms and wait until it ends: ${cmd} . When it has ended, report the last line.` }] }).then((r) => { flush(); log("PROMPT 1 returned", JSON.stringify(r).slice(0, 300)); });
await Promise.race([called, sleep(40000)]); await sleep(6000);
const msg = "Message from the user while you work: what is 17 + 25? Answer me now, then tell me whether your command is still running and what you will do with it.";
const interject = () => { log(">>> interject"); return req("_x.ai/interject", { sessionId, interjectionId: randomUUID(), text: msg, content: [{ type: "text", text: msg }] }).then((r) => log("interject ->", JSON.stringify(r))); };
const background = () => { log(">>> background", toolCallId); return req("_x.ai/terminal/background", { sessionId, toolCallId, terminalId: toolCallId }).then((r) => log("background ->", JSON.stringify(r))); };
if (which === "prompt") { log(">>> second session/prompt"); req("session/prompt", { sessionId, prompt: [{ type: "text", text: msg }] }).then((r) => { flush(); log("PROMPT 2 returned", JSON.stringify(r).slice(0, 300)); }); }
if (which === "interject") await interject();
if (which === "background") await background();
if (which === "both" || which === "mcp") { await interject(); await sleep(3000); await background(); }
await sleep(75000); flush(); p.kill("SIGTERM"); await sleep(1000); process.exit(0);
