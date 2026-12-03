// Probe (autobyteus-22 Item B): what `codex app-server` reports when Codex is not signed in.
// Uses a throwaway CODEX_HOME (argv[2]); never touches ~/.codex. Logs every message from the app-server.
import { spawn } from "node:child_process";
const home = process.argv[2]; const cwd = process.argv[3] ?? home;
const child = spawn("codex", ["app-server"], { env: { ...process.env, CODEX_HOME: home }, stdio: ["pipe", "pipe", "pipe"] });
let id = 0; const pending = new Map(); let buf = "";
const send = (method, params) => new Promise((res) => { const i = ++id; pending.set(i, res); child.stdin.write(JSON.stringify({ id: i, method, params }) + "\n"); });
child.stdout.on("data", (d) => { buf += d; let n; while ((n = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, n); buf = buf.slice(n + 1); if (!line.trim()) continue;
  const m = JSON.parse(line); console.log("<<", JSON.stringify(m).slice(0, 1500)); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } });
child.stderr.on("data", (d) => process.stdout.write("stderr: " + d));
await send("initialize", { clientInfo: { name: "probe", version: "0" }, capabilities: { experimentalApi: true } });
child.stdin.write(JSON.stringify({ method: "initialized", params: {} }) + "\n");
console.log(">> account/read", JSON.stringify(await send("account/read", {})));
const t = await send("thread/start", { cwd, approvalPolicy: "never", sandbox: "read-only", ephemeral: true });
const threadId = t.result?.thread?.id; console.log(">> thread", threadId);
await send("turn/start", { threadId, input: [{ type: "text", text: "Say hi." }] });
setTimeout(() => { child.kill(); process.exit(0); }, 30000);
