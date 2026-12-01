// Probe: does CodexAppServerClient.close() confirm exit of the real `codex app-server`
// (a) when idle, (b) during a turn that runs a long command and started a background process?
// Usage: node close-probe.mjs <dist-client-js> <case: idle|turn> <workdir>
import { pathToFileURL } from "node:url";
import { execSync } from "node:child_process";
const [clientJs, mode, cwd] = process.argv.slice(2);
const { CodexAppServerClient } = await import(pathToFileURL(clientJs).href);
const t0 = Date.now(); const ts = () => `${((Date.now() - t0) / 1000).toFixed(2)}s`;
const client = new CodexAppServerClient({ command: "codex", args: ["app-server"], cwd, requestTimeoutMs: 120000 });
client.onClose((e) => console.log(ts(), "onClose", e ? e.message : null));
await client.start();
await client.request("initialize", { clientInfo: { name: "ac43-probe", version: "0" }, capabilities: { experimentalApi: true } });
client.notify("initialized", {});
const pid = client["process"].pid;
console.log(ts(), "app-server pid", pid);
if (mode === "turn") {
  let commandStarted;
  const started = new Promise((r) => { commandStarted = r; });
  client.onNotification((m) => {
    if (m.method === "item/started" && m.params?.item?.type === "commandExecution") { console.log(ts(), "command started:", JSON.stringify(m.params.item.command ?? m.params.item).slice(0, 120)); commandStarted(); }
    if (m.method === "turn/completed" || m.method === "error") console.log(ts(), m.method);
  });
  const th = await client.request("thread/start", { cwd, approvalPolicy: "never", sandbox: "danger-full-access", experimentalRawEvents: false });
  const threadId = th?.thread?.id ?? th?.threadId;
  console.log(ts(), "thread", threadId);
  await client.request("turn/start", { threadId, input: [{ type: "text", text: "Run exactly this one shell command and nothing else, then wait for it: `(sleep 600 &) ; sleep 90`" }] });
  await Promise.race([started, new Promise((r) => setTimeout(r, 90000))]);
  await new Promise((r) => setTimeout(r, 3000));
}
const tree = () => { try { return execSync(`ps -eo pid,ppid,pgid,user,etimes,cmd --forest | grep -v grep | grep -E "codex|sleep|bash -c" | grep -v ac43-probe-scripts | grep -v snapshot-bash; pgrep -a -x sleep`, { encoding: "utf8" }); } catch { return "(none)"; } };
console.log(ts(), "children before close:\n" + tree());
const pipeInodes = () => { try { return execSync(`ls -l /proc/${process.pid}/fd | grep pipe`, { encoding: "utf8" }); } catch { return ""; } };
const c0 = Date.now();
try { await client.close(); console.log(ts(), `close() resolved after ${Date.now() - c0} ms`); }
catch (e) { console.log(ts(), `close() REJECTED after ${Date.now() - c0} ms: ${e.message}`); }
console.log(ts(), "app-server alive?", (() => { try { process.kill(pid, 0); return "yes"; } catch { return "no"; } })());
console.log(ts(), "leftover sleeps:\n" + (() => { try { return execSync(`pgrep -a -x sleep`, { encoding: "utf8" }); } catch { return "(none)"; } })());
// who still holds the probe's stdio pipes to the app-server?
try { console.log(execSync(`for p in $(pgrep -x sleep); do echo "pid $p fds:"; ls -l /proc/$p/fd 2>/dev/null | grep -E " [012] ->"; done`, { encoding: "utf8" })); } catch {}
setTimeout(() => process.exit(0), 500);
