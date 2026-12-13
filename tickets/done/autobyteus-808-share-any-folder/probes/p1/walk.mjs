// autobyteus-808 P-1 (Mac, vz/virtiofs): is the folder mechanism the requirements assume real on this Mac?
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
const ROOT = "/private/tmp/ab808p1";
const ctxDir = `${ROOT}/data/extensions/computer-engine/data`;
const shortDir = `${ROOT}/vm/a8081c`;
const computers = `${ROOT}/data/computers`;
const master = `${ROOT}/AutoByteus Shared`;
const X = `${ROOT}/listed-x`; // read-only, then the same mountPoint made writable
const Y = `${ROOT}/listed-y`; // added at the second start, writable
const Z = `${ROOT}/listed-z`; // read-only, removed at the second start
const VOL_IMG = `${ROOT}/vol.dmg`;
const VOL_MNT = `${ROOT}/volmnt`;
const NODE = "node_ab808p1";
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

try {
  // The founder's word 2026-12-12 ("Why don't you run it?") overrides the load-20 rule for this run: AB808_FOUNDER_GO=1.
  if (os.loadavg()[0] >= 20 && process.env.AB808_FOUNDER_GO !== "1") throw new Error(`load ${os.loadavg()[0].toFixed(1)} is not under 20: not started`);
  for (const d of [computers, `${master}/invoices`, X, Y, Z, `${ROOT}/user-home`]) await fs.mkdir(d, { recursive: true });
  for (let i = 1; i <= 17; i += 1) await fs.mkdir(`${ROOT}/extra-${String(i).padStart(2, "0")}`, { recursive: true });
  await fs.writeFile(`${master}/invoices/a.txt`, "v1\n");
  await fs.writeFile(`${X}/x.txt`, "x1\n");
  await fs.writeFile(`${Z}/z.txt`, "z\n");
  await fs.mkdir(`${computers}/cmp_a/workspace`, { recursive: true });

  // Another volume (a test disk image, attached without an administrator password, detached at the end).
  const img = await run("/usr/bin/hdiutil", ["create", "-size", "20m", "-fs", "APFS", "-volname", "ab808p1", VOL_IMG]);
  const att = img.code === 0 ? await run("/usr/bin/hdiutil", ["attach", "-nobrowse", "-mountpoint", VOL_MNT, VOL_IMG]) : img;
  const volFolder = att.code === 0 ? `${VOL_MNT}/vol-folder` : null;
  if (volFolder) { await fs.mkdir(volFolder); await fs.writeFile(`${volFolder}/v.txt`, "vol\n"); }
  log("test volume attached", volFolder ? "info" : "fail", { stderr: att.stderr.slice(0, 200) });
  const optFolder = await fs.access("/opt/homebrew/share", fs.constants.R_OK).then(() => "/opt/homebrew/share", () => null);

  const install = await timed(() => part.install(ctx));
  log("install", "pass", { seconds: install.ms / 1000 });

  // Start 1: the always-shared folder (rw), X and Z read-only, the computers folder (rw).
  const list1 = [
    { path: master, writable: true, mountPoint: mp(master) },
    { path: X, writable: false, mountPoint: mp(X) },
    { path: Z, writable: false, mountPoint: mp(Z) },
    { path: computers, writable: true, mountPoint: mp(computers) },
  ];
  const s1 = await start(list1);
  log("start 1 (4 shares)", "pass", { seconds: s1.ms / 1000 });
  connect(s1.value);
  const m1 = await vmMounts();
  log("VM mounts after start 1 are exactly the list, at /host<path>", m1.length === 4 && list1.every((f) => m1.some((m) => m.startsWith(`${f.mountPoint} `))) ? "pass" : "fail", { mounts: m1 });
  log("VM root cannot write a read-only share", !(await vmCanWrite(X)) ? "pass" : "fail");
  const remount = await vm(`mount -o remount,rw '${mp(X)}'; touch '${mp(X)}/.after-remount'`);
  const leaked = await fs.access(`${X}/.after-remount`).then(() => true, () => false);
  log("read-only held after the VM's root remounts read-write", !leaked ? "pass" : "fail", { remount: remount.stderr.slice(0, 200) });
  log("VM root can write the always-shared folder (rw)", (await vmCanWrite(master)) ? "pass" : "fail");

  const pull = await docker(["pull", "busybox:1.37"]);
  log("pull busybox", pull.code === 0 ? "pass" : "fail", { stderr: pull.stderr.slice(0, 200) });
  const c1 = await container("ab808p1-c1", [
    { host: `${computers}/cmp_a/workspace`, dst: "/home/autobyteus/workspace" },
    { host: `${master}/invoices`, dst: "/home/autobyteus/shared/invoices" },
    { host: X, dst: "/home/autobyteus/shared/x", ro: true },
  ]);
  log("container 1 with a path containing a space", c1.code === 0 ? "pass" : "fail", { stderr: c1.stderr.slice(0, 300) });
  const c1Id = c1.stdout;
  const seen = await inC("ab808p1-c1", "grep ' /home/autobyteus' /proc/mounts | cut -d' ' -f2,4 | cut -d, -f1");
  log("container sees only its binds", "info", { mounts: seen.stdout.split("\n") });
  const w = await inC("ab808p1-c1", "echo r > /home/autobyteus/shared/invoices/out.txt");
  const st = await fs.stat(`${master}/invoices/out.txt`).catch(() => null);
  log("container writes the read-and-change folder; the file is the Mac user's", w.code === 0 && st?.uid === process.getuid() ? "pass" : "fail", { uid: st?.uid });
  log("container cannot write the read-only folder", (await inC("ab808p1-c1", "touch /home/autobyteus/shared/x/n")).code !== 0 ? "pass" : "fail");

  // REQ-010 freshness, in the read-only share (X) and the writable one (invoices).
  for (const [label, host, inside] of [["read-only share", X, "/home/autobyteus/shared/x"], ["writable share", `${master}/invoices`, "/home/autobyteus/shared/invoices"]]) {
    await inC("ab808p1-c1", `ls ${inside} >/dev/null; cat ${inside}/* >/dev/null 2>&1; true`);
    await fs.writeFile(`${host}/new.txt`, "n\n");
    const nNew = await until("ab808p1-c1", `test -f ${inside}/new.txt`);
    await fs.writeFile(`${host}/new.txt`, "changed-in-place\n");
    const nChanged = await until("ab808p1-c1", `grep -q changed-in-place ${inside}/new.txt`);
    await fs.writeFile(`${host}/new.txt`, "changed-in-placX\n");
    const nSame = await until("ab808p1-c1", `grep -q changed-in-placX ${inside}/new.txt`);
    await fs.writeFile(`${host}/.tmp-save`, "saved-by-rename\n");
    await fs.rename(`${host}/.tmp-save`, `${host}/new.txt`);
    const nRename = await until("ab808p1-c1", `grep -q saved-by-rename ${inside}/new.txt`);
    await fs.rm(`${host}/new.txt`);
    const nGone = await until("ab808p1-c1", `test ! -e ${inside}/new.txt`);
    const ok = [nNew, nChanged, nSame, nRename, nGone].every((s) => s !== null && s <= 5);
    log(`host changes reach a running computer within 5 s (${label})`, ok ? "pass" : "fail", { newFile: nNew, changedInPlace: nChanged, sameSize: nSame, renameSave: nRename, deleted: nGone });
  }

  // FR-5: a folder made in the always-shared folder after the start, used by a new computer at once.
  await fs.mkdir(`${master}/later`);
  await fs.writeFile(`${master}/later/l.txt`, "later\n");
  const c2 = await container("ab808p1-c2", [{ host: `${master}/later`, dst: "/home/autobyteus/shared/later", ro: true }]);
  const c2Read = c2.code === 0 ? await inC("ab808p1-c2", "cat /home/autobyteus/shared/later/l.txt") : c2;
  const c1Still = await docker(["inspect", "-f", "{{.Id}} {{.State.Running}}", "ab808p1-c1"]);
  log("a folder made after the start is usable by a new computer without a restart; computer 1 untouched", c2Read.stdout === "later" && c1Still.stdout === `${c1Id} true` ? "pass" : "fail", { c2: c2.stderr.slice(0, 200), c1: c1Still.stdout });

  // Read speed, 100 MB, in the read-only share and in the always-shared folder.
  await run("/bin/dd", ["if=/dev/urandom", `of=${X}/big.bin`, "bs=1m", "count=100"]);
  await fs.copyFile(`${X}/big.bin`, `${master}/invoices/big.bin`);
  for (const [label, file] of [["read-only share", "/home/autobyteus/shared/x/big.bin"], ["writable share", "/home/autobyteus/shared/invoices/big.bin"]]) {
    const t1 = await timed(() => inC("ab808p1-c1", `cat ${file} > /dev/null`));
    const t2 = await timed(() => inC("ab808p1-c1", `cat ${file} > /dev/null`));
    log(`100 MB read (${label})`, "info", { first: t1.ms / 1000, second: t2.ms / 1000 });
  }

  // The restart: stop with two computers running, start with a changed list.
  const stop1 = await stop();
  log("stop with 2 computers running", "info", { seconds: stop1.ms / 1000 });
  const others = [
    { path: X, writable: true, mountPoint: mp(X) }, // same mountPoint, writable changed
    { path: Y, writable: true, mountPoint: mp(Y) }, // new
    ...(optFolder ? [{ path: optFolder, writable: false, mountPoint: mp(optFolder) }] : []),
    ...(volFolder ? [{ path: volFolder, writable: false, mountPoint: mp(volFolder) }] : []),
  ];
  for (let i = 1; others.length < 20; i += 1) {
    const e = `${ROOT}/extra-${String(i).padStart(2, "0")}`;
    others.push({ path: e, writable: false, mountPoint: mp(e) });
  }
  const list2 = [{ path: master, writable: true, mountPoint: mp(master) }, ...others, { path: computers, writable: true, mountPoint: mp(computers) }];
  const s2 = await start(list2);
  log("start 2 (22 shares: the always-shared folder, 20 others, computers)", "pass", { seconds: s2.ms / 1000, restartSeconds: (stop1.ms + s2.ms) / 1000 });
  connect(s2.value);
  const m2 = await vmMounts();
  log("start 2: every listed folder mounted", list2.every((f) => m2.some((m) => m.startsWith(`${f.mountPoint} `))) ? "pass" : "fail", { count: m2.length });
  log("start 2: the removed folder Z", "info", { stillMounted: m2.some((m) => m.startsWith(`${mp(Z)} `)) });
  log("start 2: the new folder Y is writable", (await vmCanWrite(Y)) ? "pass" : "fail");
  log("start 2: X (same mountPoint, made writable)", "info", { writable: await vmCanWrite(X), mount: m2.find((m) => m.startsWith(`${mp(X)} `)) });
  if (volFolder) log("start 2: a folder on another volume is readable", (await vm(`cat '${mp(volFolder)}/v.txt'`)).stdout === "vol" ? "pass" : "fail");
  if (optFolder) log("start 2: a folder under /opt is readable", (await vm(`ls '${mp(optFolder)}' >/dev/null`)).code === 0 ? "pass" : "fail");
  const left = await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "--format", "{{.Names}} {{.State}}"]);
  log("containers left by the stop (core's start sweep removes them)", "info", { left: left.stdout.split("\n") });
  await docker(["rm", "-f", "-v", "ab808p1-c1", "ab808p1-c2"]);

  // Start 3 with the same list: does a changed option apply one boot late on vz?
  const stop2 = await stop();
  const s3 = await start(list2);
  log("start 3 (same list)", "info", { stopSeconds: stop2.ms / 1000, startSeconds: s3.ms / 1000 });
  log("start 3: X writable now", "info", { writable: await vmCanWrite(X) });
  log("start 3: Z gone", "info", { stillMounted: (await vmMounts()).some((m) => m.startsWith(`${mp(Z)} `)) });
  await stop();
} catch (error) {
  log("walk aborted", "fail", { error: String(error?.stack ?? error).slice(0, 1500) });
} finally {
  await part.stop(ctx).catch(() => undefined);
  await run(`${ctxDir}/lima/bin/limactl`, ["delete", "--force", "c"], limaEnv).catch(() => undefined);
  await run("/usr/bin/hdiutil", ["detach", VOL_MNT]).catch(() => undefined);
  const procs = await run("/bin/sh", ["-c", `pgrep -fl "${ROOT}" | grep -v walk.mjs || true`]);
  log("after: no process of the probe", procs.stdout === "" ? "pass" : "fail", { left: procs.stdout });
  await fs.rm(ROOT, { recursive: true, force: true });
  const strays = await Promise.all([`${os.homedir()}/.lima`, `${os.homedir()}/Library/Caches/lima`].map((p) => fs.stat(p).then(() => p, () => null)));
  log("after: nothing of Lima outside the probe folder", strays.every((s) => s === null) ? "pass" : "fail", { strays });
  results.finished = new Date().toISOString();
  await fs.mkdir(path.dirname(evidenceFile), { recursive: true });
  await fs.writeFile(evidenceFile, JSON.stringify(results, null, 2));
}
