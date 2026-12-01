// Does `codex app-server` exit when its stdin reaches EOF? Usage: node stdin-eof-probe.mjs <workdir>
import { spawn } from "node:child_process";
const cwd = process.argv[2];
const t0 = Date.now(); const ts = () => `${Date.now() - t0} ms`;
const child = spawn("codex", ["app-server"], { cwd, stdio: ["pipe", "pipe", "pipe"], detached: true });
child.on("exit", (c, s) => console.log(ts(), "exit", c, s));
child.on("close", (c, s) => { console.log(ts(), "close", c, s); process.exit(0); });
let buf = "";
child.stdout.on("data", (d) => { buf += d; if (buf.includes('"id":1')) { console.log(ts(), "initialized; pgid=pid", child.pid, "; ending stdin"); child.stdin.end(); } });
child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { clientInfo: { name: "p", version: "0" }, capabilities: {} } }) + "\n");
setTimeout(() => { console.log(ts(), "no exit after stdin EOF within 10 s"); try { process.kill(-child.pid, "SIGKILL"); } catch {} process.exit(1); }, 15000);
