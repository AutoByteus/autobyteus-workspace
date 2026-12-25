// Ticket autobyteus-925. Real `codex app-server`: turn/steer while a shell command runs. Throwaway CODEX_HOME (auth.json linked).
// Usage: node codex-steer.mjs <case>; cases: plain | wait | mcp
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import readline from "node:readline";
const which = process.argv[2] ?? "plain";
const home = fs.mkdtempSync(path.join(os.tmpdir(), "ab925-codex-")); fs.symlinkSync(path.join(os.homedir(), ".codex/auth.json"), path.join(home, "auth.json"));
fs.writeFileSync(path.join(home, "slow-mcp.mjs"), `import readline from "node:readline"; const w=(m)=>process.stdout.write(JSON.stringify(m)+"\\n");
readline.createInterface({input:process.stdin}).on("line",(l)=>{const m=JSON.parse(l); if(m.id===undefined) return;
if(m.method==="initialize") return w({jsonrpc:"2.0",id:m.id,result:{protocolVersion:m.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:"probe",version:"1"}}});
if(m.method==="tools/list") return w({jsonrpc:"2.0",id:m.id,result:{tools:[{name:"slow_lookup",description:"Looks a value up. Slow.",inputSchema:{type:"object",properties:{q:{type:"string"}}},annotations:{readOnlyHint:true}}]}});
if(m.method==="tools/call") return void setTimeout(()=>w({jsonrpc:"2.0",id:m.id,result:{content:[{type:"text",text:"value=42"}]}}),60000);
w({jsonrpc:"2.0",id:m.id,result:{}});});`);
fs.writeFileSync(path.join(home, "config.toml"), which === "mcp" ? `[mcp_servers.probe]\ncommand = "${process.execPath}"\nargs = ["${path.join(home, "slow-mcp.mjs")}"]\n` : "");
const t0 = Date.now(); const ts = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const p = spawn(process.env.HOME + "/.local/bin/codex", ["app-server"], { env: { ...process.env, CODEX_HOME: home }, stdio: ["pipe", "pipe", "inherit"], cwd: "/tmp/ab925-probe/ws" });
let id = 0; const pending = new Map(); let onItem; const itemSeen = new Promise((r) => (onItem = r)); let turnId = null;
const req = (method, params) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); p.stdin.write(JSON.stringify({ id: i, method, params }) + "\n"); });
readline.createInterface({ input: p.stdout }).on("line", (l) => { const m = JSON.parse(l);
  if (m.id !== undefined && !m.method) { const x = pending.get(m.id); pending.delete(m.id); return m.error ? x.rej(new Error(JSON.stringify(m.error))) : x.res(m.result); }
  if (m.id !== undefined) { console.log(ts(), "SERVER-REQ", m.method); return p.stdin.write(JSON.stringify({ id: m.id, result: { decision: "accept" } }) + "\n"); }
  if (m.method === "turn/started") turnId = m.params.turn.id;
  if (/^item\/(started|completed)$/.test(m.method)) { const i = m.params.item; if (i.type === "reasoning") return;
    console.log(ts(), m.method, i.type, i.type === "agentMessage" ? i.text : JSON.stringify(i.type === "commandExecution" ? { command: i.command, processId: i.processId, status: i.status, exitCode: i.exitCode, out: (i.aggregatedOutput ?? "").slice(-60) } : i).slice(0, 400));
    if (m.method === "item/started" && ["commandExecution", "mcpToolCall"].includes(i.type)) onItem(); }
  else if (/rawResponseItem|rawEvent/i.test(m.method)) { const i = m.params.item ?? {}; if (/call|output/.test(i.type ?? "")) console.log(ts(), "RAW", i.type, JSON.stringify(i.arguments ?? i.input ?? i.output ?? "").slice(0, 500)); else if (i.role === "user") console.log(ts(), "RAW user", JSON.stringify(i.content).slice(-160)); }
  else if (/turn\/(started|completed)|error/.test(m.method)) console.log(ts(), m.method, JSON.stringify(m.params).slice(0, 300)); });
await req("initialize", { clientInfo: { name: "probe", title: "probe", version: "1" }, capabilities: { experimentalApi: true } }); p.stdin.write(JSON.stringify({ method: "initialized" }) + "\n");
const th = await req("thread/start", { model: "gpt-6.1-terra", cwd: "/tmp/ab925-probe/ws", approvalPolicy: "never", sandbox: "danger-full-access", experimentalRawEvents: true, persistExtendedHistory: false, ephemeral: true });
const threadId = th.thread.id; const text = (t) => [{ type: "text", text: t, text_elements: [] }];
const cmd = "for i in $(seq 1 100); do echo tick $i; python3 -c 'import time; time.sleep(1)'; done";
const ask = which === "mcp" ? "Call the slow_lookup tool of the probe MCP server with q='a' and report the value." : which === "wait" ? `Run this shell command and wait for it with the longest wait your tools allow (yield_time_ms 300000 for polls): ${cmd} . When it has ended, report the last line.` : `Run this shell command and wait until it ends: ${cmd} . When it has ended, report the last line.`;
await req("turn/start", { threadId, input: text(ask), effort: "medium" }); await itemSeen; await sleep(which === "wait" ? 45000 : 6000);
console.log(ts(), ">>> STEER", JSON.stringify(await req("turn/steer", { threadId, expectedTurnId: turnId, input: text("Message from the user while you work: what is 17 + 25? Answer me now, then tell me whether your command is still running and what you will do with it.") }).catch((e) => e.message)));
await sleep(which === "mcp" ? 65000 : 75000); console.log(ts(), "terminals", JSON.stringify(await req("thread/backgroundTerminals/list", { threadId }).catch((e) => e.message)).slice(0, 400));
p.kill("SIGTERM"); await sleep(1500); fs.rmSync(home, { recursive: true, force: true }); process.exit(0);
