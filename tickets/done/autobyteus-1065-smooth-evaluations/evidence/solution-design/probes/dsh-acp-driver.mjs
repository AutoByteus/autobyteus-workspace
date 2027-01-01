import { spawn } from "node:child_process"; import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const dist = process.argv[2]; const command = "touch start; sleep 10; touch end";
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "dshhome-"))); const ws = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "dshws-")));
const { DeepSeekHarnessHome } = await import(path.join(dist, "runtime-management/deepseek-harness/deepseek-harness-home.js"));
const home = new DeepSeekHarnessHome(root); await home.ensure(); const files = await home.prepareRun("probe", "Do what is asked.");
let toolNames = "";
const model = http.createServer((req, res) => { let raw = ""; req.on("data", (c) => raw += c).on("end", () => {
  let body = {}; try { body = JSON.parse(raw); } catch {} const tools = (body.tools ?? []).map((t) => t.name); if (tools.length) toolNames = tools.join(",");
  const shell = (body.tools ?? []).find((t) => /bash|shell|exec|terminal/i.test(t.name)); const done = raw.includes('"tool_result"');
  const block = shell && !done ? { type: "tool_use", id: "toolu_1", name: shell.name, input: { command, description: "probe" } } : { type: "text", text: "DONE" };
  const head = { id: "msg_1", type: "message", role: "assistant", model: String(body.model), stop_sequence: null }; const stop = block.type === "text" ? "end_turn" : "tool_use";
  if (body.stream !== true) return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ...head, content: [block], stop_reason: stop, usage: { input_tokens: 10, output_tokens: 10 } }));
  res.writeHead(200, { "content-type": "text/event-stream" }); const s = (type, d) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`);
  s("message_start", { message: { ...head, content: [], stop_reason: null, usage: { input_tokens: 10, output_tokens: 1 } } });
  s("content_block_start", { index: 0, content_block: block.type === "text" ? { type: "text", text: "" } : { ...block, input: {} } });
  s("content_block_delta", { index: 0, delta: block.type === "text" ? { type: "text_delta", text: block.text } : { type: "input_json_delta", partial_json: JSON.stringify(block.input) } });
  s("content_block_stop", { index: 0 }); s("message_delta", { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 10 } }); s("message_stop", {}); res.end(); }); });
await new Promise((r) => model.listen(0, "127.0.0.1", r));
const child = spawn("dsh", ["--profile", "acp"], { cwd: ws, stdio: ["pipe", "pipe", "pipe"], env: { PATH: process.env.PATH, HOME: root, TMPDIR: os.tmpdir(), DSH_HOME: home.homeDir, DEEPSEEK_BASE_URL: `http://127.0.0.1:${model.address().port}/anthropic`, DEEPSEEK_API_KEY: "local-probe", DSH_INSTRUCTIONS_FILE: files.instructionsFile, AUTOBYTEUS_DSH_INSTRUCTIONS_FILE: files.instructionsFile } });
let err = ""; child.stderr.on("data", (c) => err += c);
let id = 0, rest = "", t0 = Date.now(); const waiting = new Map(); const log = (x) => console.log(`${((Date.now() - t0) / 1000).toFixed(2).padStart(7)} s  ${x}`);
const send = (m) => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n"); const call = (method, params) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); send({ id, method, params }); });
child.stdout.on("data", (c) => { rest += c; const ls = rest.split("\n"); rest = ls.pop(); for (const l of ls) if (l.trim()) { let m; try { m = JSON.parse(l); } catch { continue; }
  if (m.id !== undefined && !m.method) { const w = waiting.get(m.id); m.error ? w?.no(new Error(JSON.stringify(m.error))) : w?.ok(m.result); continue; }
  const u = m.params?.update; log(`${m.method} ${u?.sessionUpdate ?? ""} ${/tool/.test(u?.sessionUpdate ?? "") ? JSON.stringify({ ...u, sessionUpdate: undefined }).slice(0, 300) : ""}`);
  if (m.method === "session/request_permission") { const o = m.params.options.find((x) => x.kind === "allow_once"); log(">>> approved automatically, as our server does"); send({ id: m.id, result: { outcome: { outcome: "selected", optionId: o.optionId } } }); }
  else if (m.id !== undefined) send({ id: m.id, error: { code: -32601, message: "no" } }); } });
const seen = new Set(); setInterval(() => { for (const f of fs.readdirSync(ws)) if (/^(start|end)/.test(f) && !seen.has(f)) { seen.add(f); log(`*** the command itself wrote ${f}`); } }, 50);
const finish = () => { child.kill(); model.close(); setTimeout(() => { fs.rmSync(root, { recursive: true, force: true }); fs.rmSync(ws, { recursive: true, force: true }); process.exit(0); }, 800); };
setTimeout(() => { log("timeout " + err.slice(-800)); finish(); }, 60000);
try { await call("initialize", { protocolVersion: 1, clientCapabilities: {} }); const s = await call("session/new", { cwd: ws, mcpServers: [] });
  t0 = Date.now(); const r = await call("session/prompt", { sessionId: s.sessionId, prompt: [{ type: "text", text: "run it" }] }); log("answered " + r.stopReason + " tools=" + toolNames); } catch (e) { log("error " + e.message + err.slice(-800)); }
finish();
