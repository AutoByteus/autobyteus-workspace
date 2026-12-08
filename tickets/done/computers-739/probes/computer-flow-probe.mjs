// 739 full-flow probe: walks the computer contract (data-contract.md) through the real dependencies
// (Docker Desktop, the desktop image with the proposed CHROMIUM_NO_SANDBOX switch, Xvnc, Chromium, the
// browser-automation skill). One container at a time, named and removed by exact name.
// Usage: node computer-flow-probe.mjs <image> <workspaceDir> <browserSkillDir>
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, statSync } from "node:fs";
import net from "node:net";
import path from "node:path";

const [image, workspace, skillDir] = process.argv.slice(2);
const HOST = "probe-739";
const log = (step, value) => console.log(`${new Date().toISOString()} ${step}: ${typeof value === "string" ? value : JSON.stringify(value)}`);
const docker = (args, opts = {}) => spawnSync("docker", args, { encoding: "utf8", timeout: opts.timeoutMs ?? 120_000 });
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const start = async (computerId, env) => {
  const name = `autobyteus-${computerId}`;
  const screenPort = await freePort();
  const args = ["run", "-d", "--name", name, "--label", `autobyteus.computer=${computerId}`, "--label", `autobyteus.computer.host=${HOST}`,
    "--label", "autobyteus.probe=739", "-p", `127.0.0.1:${screenPort}:5900`, "--memory", "6g", "--cpus", "4",
    "--mount", `type=bind,src=${workspace},dst=/home/autobyteus/workspace`];
  for (const [k, v] of Object.entries(env)) args.push("-e", `${k}=${v}`);
  args.push(image);
  const t0 = Date.now();
  const r = docker(args);
  if (r.status !== 0) throw new Error(`docker run failed: ${r.stderr}`);
  return { name, screenPort, t0 };
};
const waitCdp = async (name, deadlineMs) => {
  const until = Date.now() + deadlineMs;
  while (Date.now() < until) {
    const r = docker(["exec", name, "curl", "-s", "-m", "2", "http://127.0.0.1:9222/json/version"], { timeoutMs: 10_000 });
    if (r.status === 0 && r.stdout.includes("webSocketDebuggerUrl")) return JSON.parse(r.stdout).Browser;
    await sleep(500);
  }
  return null;
};
const remove = (name) => { const r = docker(["rm", "-f", "-v", name]); log("destroy", { name, exit: r.status }); };
const exec = (name, argv, timeoutSeconds) => {
  // run_in_computer: the command runs under `timeout` inside the computer; the docker client keeps a backstop.
  const t0 = Date.now();
  const r = docker(["exec", "-w", "/home/autobyteus/workspace", name, "timeout", "--signal=TERM", "--kill-after=5", String(timeoutSeconds), ...argv], { timeoutMs: (timeoutSeconds + 15) * 1000 });
  const timedOut = r.status === 124 || r.status === 137;
  return { exitCode: timedOut ? null : r.status, timedOut, ms: Date.now() - t0, stdout: (r.stdout ?? "").slice(0, 400), stderr: (r.stderr ?? "").slice(0, 300) };
};
const rfb = (port, pointer) => new Promise((resolve) => {
  const socket = net.connect({ host: "127.0.0.1", port });
  let buf = Buffer.alloc(0); let step = "version"; const out = {};
  const done = () => { socket.destroy(); resolve(out); };
  setTimeout(() => { out.timeout = step; done(); }, 15_000);
  socket.on("data", (c) => {
    buf = Buffer.concat([buf, c]);
    if (step === "version" && buf.length >= 12) { out.version = buf.subarray(0, 12).toString().trim(); buf = buf.subarray(12); step = "types"; socket.write("RFB 003.008\n"); }
    if (step === "types" && buf.length >= 1 && buf.length >= 1 + buf[0]) { out.securityTypes = [...buf.subarray(1, 1 + buf[0])]; buf = buf.subarray(1 + buf[0]); step = "result"; socket.write(Buffer.from([1])); }
    if (step === "result" && buf.length >= 4) { out.securityResult = buf.readUInt32BE(0); buf = buf.subarray(4); step = "init"; socket.write(Buffer.from([1])); }
    if (step === "init" && buf.length >= 24 && buf.length >= 24 + buf.readUInt32BE(20)) {
      out.size = `${buf.readUInt16BE(0)}x${buf.readUInt16BE(2)}`;
      if (pointer) { const m = Buffer.alloc(6); m[0] = 5; m[1] = 0; m.writeUInt16BE(pointer.x, 2); m.writeUInt16BE(pointer.y, 4); socket.write(m); out.pointerSent = pointer; }
      step = "done"; setTimeout(done, 500);
    }
  });
  socket.on("error", (e) => { out.error = e.message; done(); });
});

mkdirSync(workspace, { recursive: true });

// 1. Without the switch: Chromium must NOT come up (why the switch exists, FU-731-01).
{
  const c = await start("cmp_probe739n", {});
  const browser = await waitCdp(c.name, 25_000);
  log("no-switch: CDP within 25 s", browser ?? "no answer (expected)");
  remove(c.name);
}

// 2. Plain computer with the clear switch: create, ready time, nothing of ours inside.
const c = await start("cmp_probe739a", { CHROMIUM_NO_SANDBOX: "1" });
const browser = await waitCdp(c.name, 60_000);
log("create_computer ready", { browser, readyMs: Date.now() - c.t0, screenPort: c.screenPort });
const procs = docker(["exec", c.name, "ps", "-eo", "comm="]).stdout.split("\n").map((s) => s.trim()).filter(Boolean);
log("processes inside", [...new Set(procs)].sort());
log("autobyteus server inside", procs.some((p) => /^node$/.test(p)) ? "node process present (check)" : "none");
const envNames = docker(["exec", c.name, "sh", "-c", "env | cut -d= -f1"]).stdout.split("\n").filter(Boolean);
log("credential-like env names", envNames.filter((n) => /KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i.test(n)));

// 3. Start sweep finds it by host label.
log("sweep by label", docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${HOST}`, "--format", '{{.Label "autobyteus.computer"}}']).stdout.trim());

// 4. run_in_computer: normal command, a timed-out command really stopped, an intentional background job kept.
log("run_in_computer echo", exec(c.name, ["bash", "-lc", "echo hello from $(hostname)"], 10));
log("start nohup job", exec(c.name, ["bash", "-lc", "nohup sleep 300 >/dev/null 2>&1 & echo started"], 10));
log("run_in_computer timeout", exec(c.name, ["bash", "-lc", "sleep 30"], 2));
log("sleep processes after timeout", docker(["exec", c.name, "sh", "-c", "ps -eo pid,args | grep '[s]leep' || true"]).stdout.trim());

// 5. The agent drives the browser from inside (browser-automation skill in the workspace).
cpSync(skillDir, path.join(workspace, "browser-automation"), { recursive: true });
const browserCli = (args) => exec(c.name, ["env", "BROWSER_AUTOMATION_ATTACH_ONLY=1", "bash", "/home/autobyteus/workspace/browser-automation/scripts/browser", ...args], 180);
const opened = browserCli(["open-tab", "--url", "https://example.com"]);
log("open-tab", { exit: opened.exitCode, ms: opened.ms, out: opened.stdout.slice(0, 200), err: opened.stderr.slice(0, 200) });
let tabId = null;
try { tabId = JSON.parse(opened.stdout).result.tab_id; } catch { /* reported above */ }
if (tabId) {
  const read = browserCli(["run-script", "--tab-id", tabId, "--script", "() => ({title: document.title, h1: document.querySelector('h1')?.textContent})"]);
  log("run-script", read.stdout.slice(0, 300));
  const shot = browserCli(["screenshot", "--tab-id", tabId, "--output-file", "probe-page.png"]);
  log("screenshot", { exit: shot.exitCode, inWorkspace: existsSync(path.join(workspace, "probe-page.png")) ? statSync(path.join(workspace, "probe-page.png")).size : 0 });
}

// 6. The computer desktop: the screen port answers RFB; a Control-mode pointer event reaches the X display.
log("rfb view", await rfb(c.screenPort, null));
log("rfb control pointer", await rfb(c.screenPort, { x: 321, y: 234 }));
log("pointer on display", docker(["exec", "-e", "DISPLAY=:99", c.name, "xdotool", "getmouselocation"]).stdout.trim());
log("screen port binding", docker(["port", c.name, "5900"]).stdout.trim());

// 7. destroy_computer: container and volumes gone, workspace kept.
remove(c.name);
log("container after destroy", docker(["ps", "-a", "--filter", `name=^${c.name}$`, "--format", "{{.Names}}"]).stdout.trim() || "gone");
log("workspace kept", existsSync(path.join(workspace, "probe-page.png")));
