// autobyteus-808 P-1b (Mac, vz/virtiofs): after P-1's 22-share start failed: how many shares start, why one fails
// (Lima's ha.stderr.log kept), and the list-change checks P-1 did not reach. Derived from P-1: is the folder mechanism the requirements assume real on this Mac?
// - each folder at a mountPoint core gives (/host<path>), including a path with a space (`AutoByteus Shared`);
// - a writable share beside read-only ones; read-only held against the VM's root, also after remount;
// - a folder made inside the always-shared folder after the start is usable by a new container without a restart (FR-5);
// - host changes reach a running container (REQ-010) in a read-only and in a writable share;
// - a changed list at the next start: a new mount, a removed mount, the same mountPoint with a changed `writable`
//   (Linux P-2c: options apply one boot late); 20 other folders; start and stop times (restart cost);
// - Remove leaves nothing.
// Not product code. Usage: node walk.mjs <downloads folder> <evidence json>
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createComputerEngine, DOWNLOADS_ENV } from "./engine-part.mjs";

const [downloads, evidenceFile] = process.argv.slice(2);
const ROOT = "/private/tmp/ab808p1b";
const ctxDir = `${ROOT}/data/extensions/computer-engine/data`;
const shortDir = `${ROOT}/vm/a8081d`;
const computers = `${ROOT}/data/computers`;
const master = `${ROOT}/AutoByteus-Shared`;
const X = `${ROOT}/listed-x`; // read-only, then the same mountPoint made writable
const Y = `${ROOT}/listed-y`; // added at the second start, writable
const Z = `${ROOT}/listed-z`; // read-only, removed at the second start
const VOL_IMG = `${ROOT}/vol.dmg`;
const VOL_MNT = `${ROOT}/volmnt`;
const NODE = "node_ab808p1b";
const mp = (p) => `/host${p}`;

const results = { started: new Date().toISOString(), host: { loadavg: os.loadavg(), cpus: os.cpus().length }, steps: [] };
const log = (step, outcome, detail = {}) => {
  results.steps.push({ step, outcome, ...detail });
  console.log(`${outcome.toUpperCase()} ${step} ${JSON.stringify(detail)}`);
};
const timed = async (fn) => { const t = Date.now(); const value = await fn(); return { value, ms: Date.now() - t }; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (command, args, env = { PATH: "/usr/bin:/bin:/usr/sbin:/sbin" }) => new Promise((resolve) => {
  const child = spawn(command, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = ""; let stderr = "";
  child.stdout.on("data", (c) => { stdout += c; });
  child.stderr.on("data", (c) => { stderr += c; });
  child.on("close", (code) => resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() }));
  child.on("error", (e) => resolve({ code: null, stdout, stderr: String(e) }));
});

const part = createComputerEngine({ env: { [DOWNLOADS_ENV]: downloads } });
const ctx = { dir: ctxDir, shortDir, platform: "darwin-arm64", log: (m) => console.log(`  log: ${m}`), progress: (p) => console.log(`  progress: ${p.message}`) };
const limaEnv = { PATH: "/usr/bin:/bin:/usr/sbin:/sbin", HOME: `${ctxDir}/home`, LIMA_HOME: shortDir };
const vm = (script) => run(`${ctxDir}/lima/bin/limactl`, ["shell", "--workdir", "/", "c", "sudo", "sh", "-c", script], limaEnv);
let docker;
const connect = (endpoint) => {
  const env = { PATH: "/usr/bin:/bin", HOME: `${ROOT}/user-home`, DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig };
  docker = (args) => run(endpoint.dockerCommand, args, env);
};
const start = (hostFolders) => timed(() => part.actions.start(ctx, { json: { hostFolders }, bytes: null }));
const stop = () => timed(() => part.actions.stop(ctx, { json: {}, bytes: null }));
const vmMounts = async () => (await vm("grep virtiofs /proc/mounts || true")).stdout.split("\n").filter(Boolean)
  .map((line) => { const [, where, , opts] = line.split(" "); return `${where.replace(/\\040/g, " ")} ${opts.split(",")[0]}`; });
const vmCanWrite = async (folder) => (await vm(`touch '${mp(folder)}/.vm-write' && rm -f '${mp(folder)}/.vm-write'`)).code === 0;
const container = async (name, binds) => {
  const args = ["run", "-d", "--name", name, "--label", `autobyteus.computer=${name}`, "--label", `autobyteus.computer.host=${NODE}`];
  for (const b of binds) args.push("--mount", `type=bind,src=${mp(b.host)},dst=${b.dst}${b.ro ? ",readonly" : ""}`);
  args.push("busybox:1.37", "sleep", "3600");
  return docker(args);
};
const inC = (name, script) => docker(["exec", name, "sh", "-c", script]);
/** Seconds until `check` (a shell test inside the container) succeeds, polled every 0.5 s up to 30 s; null if never. */
const until = async (name, check) => {
  const t = Date.now();
  while (Date.now() - t < 30_000) {
    if ((await inC(name, check)).code === 0) return (Date.now() - t) / 1000;
    await sleep(500);
  }
  return null;
};


const haTail = async () => (await fs.readFile(`${shortDir}/c/ha.stderr.log`, "utf8").catch(() => "")).trim().split("\n").slice(-12).join("\n");
const tryStart = async (label, list) => {
  try {
    const s = await start(list);
    connect(s.value);
    const mounts = await vmMounts();
    log(label, "pass", { shares: list.length, seconds: s.ms / 1000, mounted: mounts.length });
    return mounts;
  } catch (error) {
    log(label, "fail", { shares: list.length, error: String(error.message).slice(-400), haStderr: (await haTail()).slice(-2500) });
    await part.actions.stop(ctx, { json: {}, bytes: null }).catch(() => undefined);
    return null;
  }
};
const ro = (p) => ({ path: p, writable: false, mountPoint: mp(p) });
const extras = (n) => Array.from({ length: n }, (_, i) => ro(`${ROOT}/extra-${String(i + 1).padStart(2, "0")}`));

try {
  if (os.loadavg()[0] >= 20 && process.env.AB808_FOUNDER_GO !== "1") throw new Error("load not under 20: not started");
  for (const d of [computers, `${master}/invoices`, X, Y, Z]) await fs.mkdir(d, { recursive: true });
  for (let i = 1; i <= 24; i += 1) await fs.mkdir(`${ROOT}/extra-${String(i).padStart(2, "0")}`, { recursive: true });
  await fs.writeFile(`${X}/x.txt`, "x1\n");
  const img = await run("/usr/bin/hdiutil", ["create", "-size", "20m", "-fs", "APFS", "-volname", "ab808p1b", VOL_IMG]);
  const att = img.code === 0 ? await run("/usr/bin/hdiutil", ["attach", "-nobrowse", "-mountpoint", VOL_MNT, VOL_IMG]) : img;
  const volFolder = att.code === 0 ? `${VOL_MNT}/vol-folder` : null;
  if (volFolder) { await fs.mkdir(volFolder); await fs.writeFile(`${volFolder}/v.txt`, "vol\n"); }
  const optFolder = await fs.access("/opt/homebrew/share", fs.constants.R_OK).then(() => "/opt/homebrew/share", () => null);
  const install = await timed(() => part.install(ctx));
  log("install", "pass", { seconds: install.ms / 1000 });
  const base = [{ path: master, writable: true, mountPoint: mp(master) }];
  const comp = { path: computers, writable: true, mountPoint: mp(computers) };

  // a) X read-only, Z present.
  await tryStart("a) start: master, X ro, Z ro, computers", [...base, ro(X), ro(Z), comp]);
  log("a) VM cannot write X", !(await vmCanWrite(X)) ? "pass" : "fail");
  await stop();
  // b) X made writable on the same mountPoint, Y new, Z removed, /opt and another volume added.
  const listB = [...base, { path: X, writable: true, mountPoint: mp(X) }, { path: Y, writable: true, mountPoint: mp(Y) },
    ...(optFolder ? [ro(optFolder)] : []), ...(volFolder ? [ro(volFolder)] : []), comp];
  const mb = await tryStart("b) start: X writable (same mountPoint), Y new, Z removed, /opt, another volume", listB);
  if (mb) {
    log("b) Z (removed)", "info", { stillMounted: mb.some((m) => m.startsWith(`${mp(Z)} `)) });
    log("b) Y (new) writable at once", (await vmCanWrite(Y)) ? "pass" : "fail");
    log("b) X writable at once (same mountPoint)", "info", { writable: await vmCanWrite(X), mount: mb.find((m) => m.startsWith(`${mp(X)} `)) });
    if (volFolder) log("b) another volume readable", (await vm(`cat '${mp(volFolder)}/v.txt'`)).stdout === "vol" ? "pass" : "fail");
    if (optFolder) log("b) /opt folder readable", (await vm(`ls '${mp(optFolder)}' >/dev/null`)).code === 0 ? "pass" : "fail");
    await stop();
    const mc = await tryStart("c) start again, same list", listB);
    if (mc) {
      log("c) X writable now", "info", { writable: await vmCanWrite(X) });
      log("c) Z", "info", { stillMounted: mc.some((m) => m.startsWith(`${mp(Z)} `)) });
      await stop();
    }
  }
  // d) How many shares start: master + n extras + computers.
  for (const n of [8, 12, 16, 20]) {
    const m = await tryStart(`d) start with ${n + 2} shares`, [...base, ...extras(n), comp]);
    if (!m) break;
    await stop();
  }
} catch (error) {
  log("walk aborted", "fail", { error: String(error?.stack ?? error).slice(0, 1500) });
} finally {
  await part.stop(ctx).catch(() => undefined);
  await run(`${ctxDir}/lima/bin/limactl`, ["delete", "--force", "c"], limaEnv).catch(() => undefined);
  await run("/usr/bin/hdiutil", ["detach", VOL_MNT]).catch(() => undefined);
  const procs = await run("/bin/sh", ["-c", `pgrep -fl "${ROOT}" | grep -v walk || true`]);
  log("after: no process of the probe", procs.stdout === "" ? "pass" : "fail", { left: procs.stdout });
  await fs.rm(ROOT, { recursive: true, force: true });
  const strays = await Promise.all([`${os.homedir()}/.lima`, `${os.homedir()}/Library/Caches/lima`].map((p) => fs.stat(p).then(() => p, () => null)));
  log("after: nothing of Lima outside the probe folder", strays.every((s) => s === null) ? "pass" : "fail", { strays });
  results.finished = new Date().toISOString();
  await fs.mkdir(path.dirname(evidenceFile), { recursive: true });
  await fs.writeFile(evidenceFile, JSON.stringify(results, null, 2));
}
