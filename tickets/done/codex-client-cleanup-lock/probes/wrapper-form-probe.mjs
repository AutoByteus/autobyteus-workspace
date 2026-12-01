// Wrapper-form stop behaviour. Usage: node wrapper-form-probe.mjs <wrapper> <mode: eof|kill-pid|kill-group> <workdir>
import { spawn, execSync } from "node:child_process";
const [wrapper, mode, cwd] = process.argv.slice(2);
const t0 = Date.now(); const ts = () => `${Date.now() - t0} ms`;
const child = spawn(process.execPath, [wrapper, "app-server"], { cwd, stdio: ["pipe", "pipe", "pipe"], detached: mode === "kill-group" || mode === "eof" });
const natives = () => { try { return execSync(`pgrep -f "vendor/.*/bin/codex app-server" -P ${child.pid}; pgrep -f "vendor/.*/bin/codex app-server"`, { encoding: "utf8" }).trim().split("\n").filter(Boolean); } catch { return []; } };
let nativePid;
child.on("exit", (c, s) => console.log(ts(), "wrapper exit", c, s, "native alive?", (() => { try { process.kill(nativePid, 0); return "yes"; } catch { return "no"; } })()));
child.on("close", (c, s) => { console.log(ts(), "close event", c, s); done(0); });
const done = (code) => { try { process.kill(nativePid, "SIGKILL"); } catch {} setTimeout(() => process.exit(code), 100); };
let buf = "";
child.stdout.on("data", (d) => {
  buf += d; if (!buf.includes('"id":1') || nativePid) return;
  nativePid = Number(execSync(`pgrep -P ${child.pid}`, { encoding: "utf8" }).trim().split("\n")[0]);
  console.log(ts(), `initialized; wrapper=${child.pid} native=${nativePid} (pgid ${execSync(`ps -o pgid= -p ${nativePid}`, { encoding: "utf8" }).trim()})`);
  if (mode === "eof") child.stdin.end();
  if (mode === "kill-pid") child.kill("SIGKILL");
  if (mode === "kill-group") process.kill(-child.pid, "SIGKILL");
});
child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { clientInfo: { name: "p", version: "0" }, capabilities: {} } }) + "\n");
setTimeout(() => { console.log(ts(), "no close event within 6 s; native alive?", (() => { try { process.kill(nativePid, 0); return "yes"; } catch { return "no"; } })()); done(1); }, 6000);
