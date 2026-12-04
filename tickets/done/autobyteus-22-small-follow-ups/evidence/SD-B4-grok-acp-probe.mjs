// Probe (autobyteus-22 Item B): what `grok agent --no-leader stdio` (ACP) answers for a prompt when Grok is not signed in.
// Run only inside a disposable container with no Grok login. Logs every message.
import { spawn } from "node:child_process";
const child = spawn("grok", ["agent", "--no-leader", "stdio"], { stdio: ["pipe", "pipe", "pipe"] });
let id = 0; const pending = new Map(); let buf = "";
const send = (method, params) => new Promise((res) => { const i = ++id; pending.set(i, res); child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: i, method, params }) + "\n"); });
child.stdout.on("data", (d) => { buf += d; let n; while ((n = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, n); buf = buf.slice(n + 1); if (!line.trim()) continue;
  console.log("<<", line.slice(0, 1500)); try { const m = JSON.parse(line); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } catch {} } });
child.stderr.on("data", (d) => process.stdout.write("stderr: " + d));
await send("initialize", { protocolVersion: 1, clientCapabilities: {} });
const s = await send("session/new", { cwd: "/tmp", mcpServers: [] });
const sessionId = s.result?.sessionId;
if (sessionId) await send("session/prompt", { sessionId, prompt: [{ type: "text", text: "Say hi." }] });
setTimeout(() => { child.kill(); process.exit(0); }, 2000);
