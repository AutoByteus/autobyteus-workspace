// autobyteus-808 P-2 (Mac, vz/virtiofs): can a computer the user keeps survive what happens to the engine?
// - a kept desktop computer (the real image) and a small one: what lives where (image layer, a named volume, binds);
// - a file written just before the node stops (the lifecycle stop: 3 s graceful, then forced) is still there after;
// - after the engine starts again: the containers are there (Exited), start again, Chromium comes back, the screen port
//   answers from the Mac;
// - a folder change: the container recreated with other binds, its home kept in a named volume; does Chromium start
//   with a profile a different container (another hostname) used last;
// - how long a desktop computer takes to stop gracefully, and the engine's graceful stop with it running;
// - an update in place from older pins (Lima 2.3.0, Docker 29.10.1) to the current ones (Lima 2.3.1, Docker 29.10.2):
//   the machine, its disk, the containers and volumes kept.
// Not product code. Usage: node walk.mjs <downloads folder> <evidence json>
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { createComputerEngine, DOWNLOADS_ENV, PINS } from "./engine-part.mjs";

const [downloads, evidenceFile] = process.argv.slice(2);
const ROOT = "/private/tmp/ab808p2";
const ctxDir = `${ROOT}/data/extensions/computer-engine/data`;
const shortDir = `${ROOT}/vm/a8082c`;
const computers = `${ROOT}/data/computers`;
const shared = `${ROOT}/AutoByteus-Shared`;
const NODE = "node_ab808p2";
const DESKTOP = "autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247";
const mp = (p) => `/host${p}`;
const PATH_ONLY = { PATH: "/usr/bin:/bin:/usr/sbin:/sbin" };

const results = { started: new Date().toISOString(), host: { loadavg: os.loadavg(), cpus: os.cpus().length, memGiB: os.totalmem() / 2 ** 30 }, steps: [] };
const log = (step, outcome, detail = {}) => {
  results.steps.push({ step, outcome, ...detail });
  console.log(`${outcome.toUpperCase()} ${step} ${JSON.stringify(detail)}`);
};
const timed = async (fn) => { const t = Date.now(); const value = await fn(); return { value, ms: Date.now() - t }; };
const secs = (ms) => Math.round(ms / 100) / 10;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (command, args, env = PATH_ONLY) => new Promise((resolve) => {
  const child = spawn(command, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = ""; let stderr = "";
  child.stdout.on("data", (c) => { stdout += c; });
  child.stderr.on("data", (c) => { stderr += c; });
  child.on("close", (code) => resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() }));
  child.on("error", (e) => resolve({ code: null, stdout, stderr: String(e) }));
});
const sha256Of = (file) => new Promise((resolve, reject) => {
  const hash = createHash("sha256");
  createReadStream(file).on("data", (c) => hash.update(c)).on("end", () => resolve(hash.digest("hex"))).on("error", reject);
});
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }).on("error", reject);
});
/** The first bytes the screen port sends from the Mac side ("RFB 003.008" for VNC), polled up to `ms`. */
const rfb = async (port, ms = 30_000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    const got = await new Promise((resolve) => {
      const sock = net.connect(port, "127.0.0.1");
      let data = "";
      const done = (v) => { sock.destroy(); resolve(v); };
      sock.setTimeout(2000, () => done(null));
      sock.on("data", (c) => { data += c; if (data.length >= 12) done(data.slice(0, 11)); });
      sock.on("error", () => done(null));
      sock.on("close", () => done(data ? data.slice(0, 11) : null));
    });
    if (got && got.startsWith("RFB")) return { banner: got, seconds: secs(Date.now() - t) };
    await sleep(500);
  }
  return { banner: null, seconds: null };
};

// The older pins: the same Ubuntu image; Lima 2.3.0 (checked against Lima's own SHA256SUMS) and Docker 29.10.1 (hashed).
const sumsLine = (await fs.readFile(`${downloads}/lima-2.3.0-SHA256SUMS`, "utf8")).split("\n").find((l) => l.endsWith("lima-2.3.0-Darwin-arm64.tar.gz"));
const limaOldSha = sumsLine?.split(/\s+/)[0];
if (!limaOldSha || limaOldSha !== await sha256Of(`${downloads}/lima-2.3.0-Darwin-arm64.tar.gz`)) throw new Error("Lima 2.3.0 does not match its SHA256SUMS");
const OLD = {
  lima: { label: "Lima 2.3.0", file: "lima-2.3.0-Darwin-arm64.tar.gz", url: "-", sha256: limaOldSha },
  image: PINS.image,
  engine: { label: "Docker Engine 29.10.1", file: "docker-29.10.1-linux-aarch64.tgz", url: "-", sha256: await sha256Of(`${downloads}/docker-29.10.1-linux-aarch64.tgz`) },
  cli: { label: "Docker CLI 29.10.1", file: "docker-29.10.1-darwin-aarch64.tgz", url: "-", sha256: await sha256Of(`${downloads}/docker-29.10.1-darwin-aarch64.tgz`) },
};
results.oldPins = Object.fromEntries(Object.entries(OLD).map(([k, v]) => [k, `${v.file} ${v.sha256}`]));

const engineLog = [];
const ctx = {
  dir: ctxDir, shortDir, platform: "darwin-arm64",
  log: (m) => { engineLog.push(m); console.log(`  log: ${m}`); },
  progress: (p) => console.log(`  progress: ${p.message}`),
};
const oldPart = createComputerEngine({ pins: OLD, env: { [DOWNLOADS_ENV]: downloads } });
const newPart = createComputerEngine({ env: { [DOWNLOADS_ENV]: downloads } });
const limaEnv = { ...PATH_ONLY, HOME: `${ctxDir}/home`, LIMA_HOME: shortDir };
const limactl = (args) => run(`${ctxDir}/lima/bin/limactl`, args, limaEnv);
const vm = (script) => limactl(["shell", "--workdir", "/", "c", "sudo", "sh", "-c", script]);
let docker;
const connect = (endpoint) => {
  const env = { PATH: "/usr/bin:/bin", HOME: `${ROOT}/user-home`, DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig };
  docker = (args) => run(endpoint.dockerCommand, args, env);
};
const start = (part) => timed(() => part.actions.start(ctx, { json: { hostFolders: folders }, bytes: null }));
const folders = [
  { path: shared, writable: true, mountPoint: mp(shared) },
  { path: computers, writable: true, mountPoint: mp(computers) },
];
const inC = (name, script) => docker(["exec", name, "sh", "-c", script]);
/** Seconds until Chromium's debugging endpoint answers inside the computer (as core's readiness check), up to `ms`. */
const browser = async (name, ms = 120_000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    const a = await docker(["exec", name, "curl", "-s", "-m", "2", "http://127.0.0.1:9222/json/version"]);
    if (a.code === 0 && a.stdout.includes("webSocketDebuggerUrl")) return secs(Date.now() - t);
    await sleep(500);
  }
  return null;
};
const states = async () => (await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "--format", "{{.Names}}={{.State}}"])).stdout.split("\n").filter(Boolean).sort();
const versions = async () => (await docker(["version", "--format", "client {{.Client.Version}} server {{.Server.Version}}"])).stdout;
const desktop = (port, extraBinds = []) => {
  const args = ["run", "-d", "--name", "ab808p2-k1", "--label", "autobyteus.computer=ab808p2-k1", "--label", `autobyteus.computer.host=${NODE}`,
    "-p", `127.0.0.1:${port}:5900`, "--memory", "6g", "--cpus", "4",
    "-v", "ab808p2-k1-home:/home/vncuser",
    "--mount", `type=bind,src=${mp(computers)}/k1/workspace,dst=/home/autobyteus/workspace`];
  for (const b of extraBinds) args.push("--mount", `type=bind,src=${b.src},dst=${b.dst}${b.ro ? ",readonly" : ""}`);
  args.push("-e", "CHROMIUM_NO_SANDBOX=1", DESKTOP);
  return docker(args);
};
const checkMarkers = async (label, { layerExpected }) => {
  const home = await inC("ab808p2-k1", "cat /home/vncuser/.ab808-home");
  const layer = await inC("ab808p2-k1", "cat /opt/ab808-layer");
  const ws = await inC("ab808p2-k1", "cat /home/autobyteus/workspace/w.txt");
  const vol = await inC("ab808p2-k2", "cat /data/m");
  const just = await inC("ab808p2-k2", "sha256sum /data/just | cut -d' ' -f1");
  const ok = home.stdout === "h1" && ws.stdout === "w1" && vol.stdout === "v1" && just.stdout === results.justWritten
    && (layer.stdout === "l1") === layerExpected;
  log(`${label}: what was kept`, ok ? "pass" : "fail", {
    homeVolume: home.stdout || home.stderr.slice(0, 120), imageLayer: layer.stdout || "(absent)", workspaceBind: ws.stdout,
    k2Volume: vol.stdout, justWrittenSame: just.stdout === results.justWritten,
  });
};

try {
  // The founder's word 2026-12-12 ("Of course you can run it. Go ahead." / "do deep investigations") overrides the
  // load-20 rule for this run: AB808_FOUNDER_GO=1.
  if (os.loadavg()[0] >= 20 && process.env.AB808_FOUNDER_GO !== "1") throw new Error(`load ${os.loadavg()[0].toFixed(1)} is not under 20: not started`);
  for (const d of [`${computers}/k1/workspace`, `${shared}/invoices`, `${ROOT}/user-home`]) await fs.mkdir(d, { recursive: true });
  await fs.writeFile(`${computers}/k1/workspace/w.txt`, "w1\n");
  await fs.writeFile(`${shared}/invoices/a.txt`, "a\n");

  // A. Installed with the older pins; two computers kept.
  const install = await timed(() => oldPart.install(ctx));
  log("A install (Lima 2.3.0, Docker 29.10.1)", "pass", { seconds: secs(install.ms) });
  const s1 = await start(oldPart);
  connect(s1.value);
  log("A start", "pass", { seconds: secs(s1.ms), versions: await versions(), lima: (await limactl(["--version"])).stdout });
  const pullB = await timed(() => docker(["pull", "busybox:1.37"]));
  const pullD = await timed(() => docker(["pull", DESKTOP]));
  log("A pull images", pullD.value.code === 0 && pullB.value.code === 0 ? "pass" : "fail", { desktopSeconds: secs(pullD.ms), stderr: pullD.value.stderr.slice(0, 200) });
  const size = await docker(["image", "inspect", "-f", "{{.Size}}", DESKTOP]);
  log("A desktop image size in the machine", "info", { bytes: Number(size.stdout) });

  const port = await freePort();
  const k1 = await timed(() => desktop(port));
  log("A desktop computer with its home in a named volume", k1.value.code === 0 ? "pass" : "fail", { stderr: k1.value.stderr.slice(0, 300) });
  const ready1 = await browser("ab808p2-k1");
  log("A Chromium ready (fresh home volume)", ready1 !== null ? "pass" : "fail", { seconds: ready1 });
  const home = await inC("ab808p2-k1", "ls -la /home/vncuser; echo; du -sh /home/vncuser 2>/dev/null; echo; ps -eo user,args | grep -i [c]hrom | head -3; echo; id vncuser; hostname");
  log("A what is in the home and how Chromium runs", "info", { out: home.stdout.slice(0, 2500) });
  await inC("ab808p2-k1", "echo h1 > /home/vncuser/.ab808-home && echo l1 > /opt/ab808-layer");
  const banner1 = await rfb(port);
  log("A screen port answers from the Mac", banner1.banner ? "pass" : "fail", banner1);

  const k2 = await docker(["run", "-d", "--name", "ab808p2-k2", "--label", "autobyteus.computer=ab808p2-k2", "--label", `autobyteus.computer.host=${NODE}`,
    "-v", "ab808p2-k2-data:/data", "busybox:1.37", "sleep", "86400"]);
  await inC("ab808p2-k2", "echo v1 > /data/m");
  // Written just before the node stops: 1 MB, its hash kept.
  const just = await inC("ab808p2-k2", "dd if=/dev/urandom of=/data/just bs=64k count=16 2>/dev/null && sha256sum /data/just | cut -d' ' -f1");
  results.justWritten = just.stdout;
  const lifeStop = await timed(() => oldPart.stop(ctx));
  log("A the node stops (lifecycle stop) right after a write, both computers running", k2.code === 0 ? "info" : "fail", {
    seconds: secs(lifeStop.ms), forced: engineLog.some((m) => /by force/.test(m)),
  });

  // B. The engine starts again: are the kept computers there, and do they come back?
  const s2 = await start(oldPart);
  connect(s2.value);
  log("B start again", "pass", { seconds: secs(s2.ms), containers: await states() });
  const back = await timed(() => docker(["start", "ab808p2-k1", "ab808p2-k2"]));
  log("B docker start both", back.value.code === 0 ? "pass" : "fail", { seconds: secs(back.ms), stderr: back.value.stderr.slice(0, 300) });
  const ready2 = await browser("ab808p2-k1");
  log("B Chromium back after a forced stop (same container)", ready2 !== null ? "pass" : "fail", { seconds: ready2 });
  await checkMarkers("B", { layerExpected: true });
  log("B screen port answers again", (await rfb(port)).banner ? "pass" : "fail");

  // C. A folder change: the desktop computer recreated with another bind; its home volume kept.
  const gstop = await timed(() => docker(["stop", "-t", "15", "ab808p2-k1"]));
  log("C desktop computer graceful stop (up to 15 s)", "info", { seconds: secs(gstop.ms) });
  await docker(["rm", "ab808p2-k1"]);
  const k1b = await desktop(port, [{ src: `${mp(shared)}/invoices`, dst: "/home/autobyteus/shared/invoices", ro: true }]);
  log("C recreated with a new folder", k1b.code === 0 ? "pass" : "fail", { stderr: k1b.stderr.slice(0, 300) });
  const ready3 = await browser("ab808p2-k1");
  const lockInfo = await inC("ab808p2-k1", "find /home/vncuser -maxdepth 4 -name 'Singleton*' -exec ls -la {} + 2>/dev/null | head -5; hostname");
  log("C Chromium starts with the profile another container used last", ready3 !== null ? "pass" : "fail", { seconds: ready3, locks: lockInfo.stdout.slice(0, 600) });
  if (ready3 === null) log("C Chromium logs", "info", { logs: (await docker(["logs", "--tail", "40", "ab808p2-k1"])).stdout.slice(-2000) });
  await checkMarkers("C", { layerExpected: false });
  log("C the new folder is there, read-only", (await inC("ab808p2-k1", "cat /home/autobyteus/shared/invoices/a.txt && ! touch /home/autobyteus/shared/invoices/n 2>/dev/null")).code === 0 ? "pass" : "fail");
  await inC("ab808p2-k1", "echo l1 > /opt/ab808-layer");

  // D. The engine's graceful stop with a desktop computer running.
  const actStop = await timed(() => oldPart.actions.stop(ctx, { json: {}, bytes: null }));
  log("D engine stop (graceful) with the desktop computer running", "info", { seconds: secs(actStop.ms) });

  // E. Update in place: the Mac-side files swapped while the machine is stopped, then Docker inside it.
  const upd = await timed(async () => {
    for (const d of [`${ctxDir}/lima`, `${ctxDir}/docker`]) await fs.rm(d, { recursive: true, force: true });
    await fs.mkdir(`${ctxDir}/lima`, { recursive: true });
    const a = await run("/usr/bin/tar", ["-xzf", `${downloads}/${PINS.lima.file}`, "-C", `${ctxDir}/lima`]);
    const b = await run("/usr/bin/tar", ["-xzf", `${downloads}/${PINS.cli.file}`, "-C", ctxDir]);
    if (a.code !== 0 || b.code !== 0) throw new Error(`unpack failed: ${a.stderr} ${b.stderr}`);
    const stamp = Object.fromEntries(Object.entries(PINS).map(([k, v]) => [k, v.sha256]));
    await fs.writeFile(`${ctxDir}/engine.json`, `${JSON.stringify({ pins: stamp }, null, 2)}\n`);
  });
  log("E Mac-side files replaced (Lima 2.3.1, Docker CLI 29.10.2)", "pass", { seconds: secs(upd.ms) });
  const listed = await limactl(["list", "--json"]);
  log("E the new Lima sees the machine the old one made", /"name":"c"/.test(listed.stdout) ? "pass" : "fail", { status: listed.stdout.match(/"status":"(\w+)"/)?.[1], stderr: listed.stderr.slice(0, 300) });
  const s3 = await start(newPart);
  connect(s3.value);
  log("E start with the new Lima", "pass", { seconds: secs(s3.ms), versions: await versions(), lima: (await limactl(["--version"])).stdout });
  const engineUpd = await timed(async () => {
    const cp = await limactl(["copy", `${downloads}/${PINS.engine.file}`, "c:/tmp/docker-linux.tgz"]);
    if (cp.code !== 0) throw new Error(`copy: ${cp.stderr}`);
    const sw = await vm("set -eu; systemctl stop docker.service; systemctl stop docker.socket 2>/dev/null || true; "
      + "tar -xzf /tmp/docker-linux.tgz -C /usr/local/bin --strip-components=1; rm /tmp/docker-linux.tgz; systemctl start docker.service");
    if (sw.code !== 0) throw new Error(`swap: ${sw.stderr}`);
    for (let i = 0; i < 120; i += 1) { if ((await docker(["info", "--format", "{{.ServerVersion}}"])).code === 0) return; await sleep(500); }
    throw new Error("Docker did not answer after the swap");
  });
  log("E Docker Engine replaced inside the machine", "pass", { seconds: secs(engineUpd.ms), versions: await versions(), containers: await states() });
  const vols = await docker(["volume", "ls", "--format", "{{.Name}}"]);
  log("E volumes kept", /ab808p2-k1-home/.test(vols.stdout) && /ab808p2-k2-data/.test(vols.stdout) ? "pass" : "fail", { volumes: vols.stdout.split("\n") });
  const back2 = await docker(["start", "ab808p2-k1", "ab808p2-k2"]);
  const ready4 = await browser("ab808p2-k1");
  log("E kept computers start after the update; Chromium back", back2.code === 0 && ready4 !== null ? "pass" : "fail", { seconds: ready4, stderr: back2.stderr.slice(0, 300) });
  await checkMarkers("E", { layerExpected: true });
  log("E screen port answers after the update", (await rfb(port)).banner ? "pass" : "fail");
  const st = await newPart.status(ctx);
  log("E the new engine part counts itself set up", st.ready ? "pass" : "fail", st);
  const fin = await timed(() => newPart.actions.stop(ctx, { json: {}, bytes: null }));
  log("E engine stop (graceful) after the update, two computers running", "info", { seconds: secs(fin.ms) });
} catch (error) {
  log("walk aborted", "fail", { error: String(error?.stack ?? error).slice(0, 1500) });
} finally {
  await newPart.stop(ctx).catch(() => undefined);
  await limactl(["stop", "--force", "c"]).catch(() => undefined);
  await limactl(["delete", "--force", "c"]).catch(() => undefined);
  const procs = await run("/bin/sh", ["-c", `pgrep -fl "${ROOT}" | grep -v walk.mjs || true`]);
  log("after: no process of the probe", procs.stdout === "" ? "pass" : "fail", { left: procs.stdout });
  await fs.rm(ROOT, { recursive: true, force: true });
  const strays = await Promise.all([`${os.homedir()}/.lima`, `${os.homedir()}/Library/Caches/lima`].map((p) => fs.stat(p).then(() => p, () => null)));
  log("after: nothing of Lima outside the probe folder", strays.every((s) => s === null) ? "pass" : "fail", { strays });
  results.engineLog = engineLog;
  results.finished = new Date().toISOString();
  await fs.mkdir(path.dirname(evidenceFile), { recursive: true });
  await fs.writeFile(evidenceFile, JSON.stringify(results, null, 2));
}
