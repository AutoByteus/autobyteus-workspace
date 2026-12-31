// The existing sweep, given another server's pid: does it end a detached program of a server that ignores its stop?
import { spawn, execFileSync } from "node:child_process";
const { terminateServerProcessTree } = await import(process.argv[2] + "/shutdown/server-process-tree-sweep.js");
const code = `process.on('SIGTERM',()=>{});const{spawn}=require('child_process');spawn('sleep',['301'],{detached:true});spawn('sleep',['302']);setInterval(()=>{},1e3)`;
const alive = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
const run = async (name, end) => {
  const server = spawn(process.execPath, ["-e", code], { stdio: "ignore", env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" } });
  await new Promise((r) => setTimeout(r, 700));
  const kids = execFileSync("pgrep", ["-P", String(server.pid)]).toString().trim().split("\n").map(Number);
  const t = Date.now(); const outcome = await end(server); await new Promise((r) => setTimeout(r, 300));
  console.log(name, { ms: Date.now() - t, server: alive(server.pid), detached: alive(kids[0]), normal: alive(kids[1]), outcome });
  for (const p of kids) if (alive(p)) process.kill(p, "SIGKILL");
};
await run("server alone    ", async (s) => { s.kill("SIGKILL"); });
await run("tree, then server", async (s) => { const r = await terminateServerProcessTree({ rootPid: s.pid, log: () => {} }); s.kill("SIGKILL"); return r; });
