// autobyteus-27 P-2b: walks 770's business flows through data contract C-2 on linux-x64, playing core's side, plus the
// Mac PTM's 9p checks (ownership, AC-003 in CEL-03's terms). Core's Docker calls get only C-2's answer.
// Everything lives on the HDD (founder 2026-12-12: the SSD may be failing): /home/ryan-ai/hdd_drive/ab27/p2b.
// Usage: node walk-linux.mjs <downloads folder> <evidence json>
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { createServer } from "node:http";
import { createServer as netServer } from "node:net";
import os from "node:os";
import path from "node:path";
import part, { endpointOf, limactl, run } from "./engine-part-linux.mjs";

const [downloads, evidenceFile] = process.argv.slice(2);
const ROOT = "/home/ryan-ai/hdd_drive/ab27/p2b";
const ctx = { dir: `${ROOT}/ce`, shortDir: `${ROOT}/vm`, platform: "linux-x64", log: () => {}, progress: (p) => console.log(`  progress: ${p.message}`) };
const computers = `${ROOT}/computers`; // inside the read-only /home export, as ~/.autobyteus/server-data/computers is
const workspace = `${computers}/cmp_p2b/workspace`;
const sharedHdd = `${ROOT}/shared-hdd`; // on the HDD mount below /home (another file system in the /home export)
const sharedTmp = "/tmp/ab27-p2b-shared"; // tmpfs
const userHome = `${ROOT}/user-home`;
const NODE = "node_p2b";
// "Share any folder" layout (proposal for the Mac team): every top-level host folder read-only at /host/<dir>, except
// what must never reach the VM (/proc holds the user's process environments) and what the user cannot read.
const EXCLUDED = new Set(["/proc", "/sys", "/dev", "/run", "/boot", "/lost+found", "/root", "/cdrom"]);
const HOST = "/host";
const ROOTS = [];
for (const e of await fs.readdir("/", { withFileTypes: true })) {
  const p = `/${e.name}`;
  if (!e.isDirectory() || EXCLUDED.has(p)) continue;
  try { await fs.access(p, fs.constants?.R_OK ?? 4); await fs.readdir(p); ROOTS.push(p); } catch { /* unreadable */ }
}
const inVm = (p) => `${HOST}${p}`;
const hostFolders = [...ROOTS.map((p) => ({ path: p, writable: false })), { path: computers, writable: true }];
const results = { started: new Date().toISOString(), host: { uid: process.getuid(), cpus: os.cpus().length, memGiB: Math.round(os.totalmem() / 2 ** 30) }, steps: [] };
const log = (step, outcome, detail = {}) => {
  results.steps.push({ step, outcome, ...detail });
  console.log(`${outcome === "pass" ? "PASS" : outcome === "info" ? "INFO" : "FAIL"} ${step} ${JSON.stringify(detail)}`);
};
const timed = async (fn) => { const t = Date.now(); const value = await fn(); return { value, ms: Date.now() - t }; };
const freePort = () => new Promise((resolve) => { const s = netServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const sha = async (file) => createHash("sha256").update(await fs.readFile(file)).digest("hex");
const vm = (script) => limactl(ctx, ["shell", "c", "sh", "-c", script], 60_000);
const vmRoot = (script) => limactl(ctx, ["shell", "c", "sudo", "sh", "-c", script], 60_000);
const ours = () => run("/bin/sh", ["-c", `pgrep -af "${ROOT}" | grep -v walk-linux.mjs || true`]);

let docker;
const connect = (endpoint) => {
  const env = Object.fromEntries(Object.entries({ ...process.env, HOME: userHome }).filter(([k]) => !k.startsWith("DOCKER_")));
  Object.assign(env, { DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig });
  docker = (args) => run(endpoint.dockerCommand, args, { env, timeoutMs: 600_000 });
};

try {
  await fs.mkdir(`${userHome}/.docker`, { recursive: true });
  await fs.writeFile(`${userHome}/.docker/config.json`, JSON.stringify({ credsStore: "desktop", currentContext: "desktop-linux" }));
  await fs.mkdir(sharedHdd, { recursive: true });
  await fs.writeFile(`${sharedHdd}/note.txt`, "shared-hdd\n");
  await fs.mkdir(sharedTmp, { recursive: true });
  await fs.writeFile(`${sharedTmp}/note.txt`, "shared-tmp\n");
  await fs.mkdir(workspace, { recursive: true });
  await fs.writeFile(`${workspace}/index.html`, "screen-port-ok\n");
  const sock = `${ctx.shortDir}/c/ssh.sock.1234567890123456`;
  log("socket path length (Linux limit 108)", Buffer.byteLength(sock) < 108 ? "pass" : "fail", { bytes: Buffer.byteLength(sock) });
  log("prerequisites", "info", { status: await part.status(ctx).catch((e) => String(e)) });

  // UC-001 Install.
  const install = await timed(() => part.install(ctx, downloads));
  log("UC-001 install (pins checked, VM created, Docker provisioned offline, VM stopped)", "pass", { seconds: install.ms / 1000 });
  log("status after install", "info", await part.status(ctx));
  log("disk after install", "info", { du: (await run("/usr/bin/du", ["-sh", ctx.dir, ctx.shortDir])).stdout.trim().split("\n") });

  // UC-003 first start through C-2.
  const start1 = await timed(() => part.actions.start(ctx, { json: { hostFolders } }));
  log("start (cold, from stopped)", "pass", { seconds: start1.ms / 1000, answer: start1.value });
  const again = await timed(() => part.actions.start(ctx, { json: { hostFolders } }));
  log("start while running answers at once", again.ms < 3000 ? "pass" : "fail", { seconds: again.ms / 1000 });
  connect(start1.value);
  const version = await docker(["version", "--format", "{{.Server.Version}} {{.Server.Os}}"]);
  log("Docker answers with only DOCKER_HOST/DOCKER_CONFIG", version.code === 0 ? "pass" : "fail", { version: version.stdout.trim() || version.stderr.trim() });
  const pull = await timed(() => docker(["pull", "busybox:1.37"]));
  log("pull ignores the user's ~/.docker (credsStore desktop)", pull.value.code === 0 ? "pass" : "fail", { seconds: pull.ms / 1000, stderr: pull.value.stderr.slice(0, 200) });

  // AC-003 in the VM: only the roots (9p, read-only) and the computers folder (9p, read-write).
  const mounts = (await vm("grep ' 9p ' /proc/mounts")).stdout.trim().split("\n");
  const mountOf = (p) => mounts.find((m) => m.split(" ")[1] === p) ?? null;
  const rootsRo = ROOTS.every((p) => mountOf(inVm(p))?.split(" ")[3].split(",").includes("ro"));
  const computersRw = mountOf(inVm(computers))?.split(" ")[3].split(",").includes("rw");
  log("AC-003 VM mounts: every exported top-level folder 9p ro, the computers folder 9p rw, nothing else", rootsRo && computersRw && mounts.length === ROOTS.length + 1 ? "pass" : "fail", { mounts });
  const vmRootWrite = await vmRoot(`touch ${inVm(ROOT)}/vm-root-write 2>&1; echo rc=$?; mount -o remount,rw ${inVm("/home")} 2>&1; touch ${inVm(ROOT)}/vm-root-write2 2>&1; echo rc2=$?`);
  const leaked = await Promise.all([`${ROOT}/vm-root-write`, `${ROOT}/vm-root-write2`].map((f) => fs.stat(f).then(() => f, () => null)));
  log("the VM's root cannot write into a root, even after remount rw (QEMU readonly=on)", leaked.every((f) => f === null) ? "pass" : "fail", { out: vmRootWrite.stdout.trim(), leaked });
  const hostList = (await vm("ls /host")).stdout.trim().split("\n");
  const secretsInVm = (await vm("ls /host/proc /host/run /host/sys /host/dev 2>&1 | head -4")).stdout.trim();
  log("the VM sees no /proc, /sys, /dev, /run of the host", hostList.every((d) => !EXCLUDED.has(`/${d}`)) ? "pass" : "fail", { hostList, secretsInVm });
  const profileHost = await sha("/home/ryan-ai/.profile").catch(() => null);
  const profileVm = (await vm("sha256sum /host/home/ryan-ai/.profile | cut -d' ' -f1")).stdout.trim();
  const hddVm = (await vm(`cat ${inVm(sharedHdd)}/note.txt`)).stdout.trim();
  log("files read through /home: on the SSD file system and on the HDD mount below it", profileVm === profileHost && hddVm === "shared-hdd" ? "pass" : "fail", { ssdFileMatches: profileVm === profileHost, hdd: hddVm });

  // A host loopback service, reached from a container as host.docker.internal.
  const hostPort = await freePort();
  const server = createServer((_, res) => res.end("host-ok")).listen(hostPort, "127.0.0.1");
  const screenPort = await freePort();
  const runArgs = ["run", "-d", "--name", "autobyteus-cmp_p2b", "--label", "autobyteus.computer=cmp_p2b", "--label", `autobyteus.computer.host=${NODE}`,
    "-p", `127.0.0.1:${screenPort}:8080`, "--memory", "6g", "--cpus", "4",
    "--mount", `type=bind,src=${inVm(workspace)},dst=/home/autobyteus/workspace`,
    "--mount", `type=bind,src=${inVm(sharedHdd)},dst=/home/autobyteus/shared/inputs,readonly`,
    "--mount", `type=bind,src=${inVm(sharedTmp)},dst=/home/autobyteus/shared/scratch,readonly`,
    "busybox:1.37", "httpd", "-f", "-p", "8080", "-h", "/home/autobyteus/workspace"];
  const started = await timed(() => docker(runArgs));
  log("docker run: labels, 127.0.0.1 port, limits, workspace rw, shared ro", started.value.code === 0 ? "pass" : "fail", { seconds: started.ms / 1000, stderr: started.value.stderr.slice(0, 300) });
  await new Promise((r) => setTimeout(r, 2000));
  const viaPort = await fetch(`http://127.0.0.1:${screenPort}/index.html`).then((r) => r.text()).catch((e) => String(e));
  log("published 127.0.0.1 port reaches the host's loopback", viaPort.includes("screen-port-ok") ? "pass" : "fail", { got: viaPort.trim() });

  // AC-003 in the container (CEL-03's terms): only shared/inputs (ro) and the workspace (rw) of the host.
  const cmounts = (await docker(["exec", "autobyteus-cmp_p2b", "sh", "-c", "grep -E ' /home/autobyteus' /proc/mounts"])).stdout.trim().split("\n");
  const hostView = (await docker(["exec", "autobyteus-cmp_p2b", "sh", "-c", "ls /home; ls /mnt /media /srv 2>&1 | head -5; ls /home/ryan-ai 2>&1"])).stdout.trim();
  log("AC-003 container mounts: workspace rw, shared folders ro, no root", cmounts.length === 3 && cmounts.some((m) => m.includes("/home/autobyteus/workspace") && m.split(" ")[3].startsWith("rw")) && cmounts.filter((m) => m.includes("/home/autobyteus/shared/")).every((m) => m.split(" ")[3].startsWith("ro")) && !hostView.includes("hdd_drive") ? "pass" : "fail", { cmounts, hostView });
  const write = await docker(["exec", "autobyteus-cmp_p2b", "sh", "-c", "echo owned > /home/autobyteus/workspace/owned.txt && id -u"]);
  const st = await fs.stat(`${workspace}/owned.txt`).catch(() => null);
  log("ownedByNodeUser: a file the container's root writes belongs to the node's user", st && st.uid === process.getuid() ? "pass" : "fail", { containerUid: write.stdout.trim(), fileUid: st?.uid, nodeUid: process.getuid() });
  for (const uid of ["1000", "1234"]) {
    const w = await docker(["exec", "-u", uid, "autobyteus-cmp_p2b", "sh", "-c", `echo x > /home/autobyteus/workspace/by-${uid}.txt; echo rc=$?`]);
    const s = await fs.stat(`${workspace}/by-${uid}.txt`).catch(() => null);
    log(`a non-root container user (uid ${uid}) writes into the workspace`, "info", { out: w.stdout.trim() || w.stderr.trim(), fileUid: s?.uid ?? null });
  }
  const roWrite = await docker(["exec", "autobyteus-cmp_p2b", "sh", "-c", "touch /home/autobyteus/shared/inputs/x"]);
  log("shared folder is read-only", roWrite.code !== 0 ? "pass" : "fail", { stderr: roWrite.stderr.trim() });
  const readShared = await docker(["exec", "autobyteus-cmp_p2b", "sh", "-c", "cat /home/autobyteus/shared/inputs/note.txt /home/autobyteus/shared/scratch/note.txt"]);
  log("shared folders readable (HDD below /home, tmpfs /tmp)", readShared.stdout.trim() === "shared-hdd\nshared-tmp" ? "pass" : "fail", { got: readShared.stdout.trim() });
  const hostReach = await docker(["exec", "autobyteus-cmp_p2b", "wget", "-qO-", "-T", "5", `http://host.docker.internal:${hostPort}/`]);
  log("host.docker.internal reaches a service on the host's 127.0.0.1", hostReach.stdout.trim() === "host-ok" ? "pass" : "fail", { got: hostReach.stdout.trim() || hostReach.stderr.trim() });
  const limits = await docker(["exec", "autobyteus-cmp_p2b", "sh", "-c", "cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/cpu.max"]);
  log("--memory 6g and --cpus 4 enforced", limits.stdout.includes("6442450944") && limits.stdout.includes("400000 100000") ? "pass" : "fail", { cgroup: limits.stdout.trim().split("\n") });
  const cpSource = `${ROOT}/package-src`;
  await fs.mkdir(cpSource, { recursive: true });
  await fs.writeFile(`${cpSource}/agent.md`, "pkg\n");
  await docker(["exec", "autobyteus-cmp_p2b", "mkdir", "-p", "/tmp/pkg"]);
  const cp = await docker(["cp", `${cpSource}/.`, "autobyteus-cmp_p2b:/tmp/pkg"]);
  log("docker cp (package import)", cp.code === 0 ? "pass" : "fail", { stderr: cp.stderr.trim() });
  const listed = await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "--format", '{{.Label "autobyteus.computer"}}']);
  log("ps by label lists the computer", listed.stdout.trim() === "cmp_p2b" ? "pass" : "fail", { got: listed.stdout.trim() });
  server.close();
  log("VM memory and CPU while one computer runs", "info", { top: (await run("/bin/sh", ["-c", `ps -o rss=,pcpu=,comm= -p $(pgrep -f "qemu-system.*${ROOT}" | head -1)`])).stdout.trim() });

  // UC-005: the last computer goes -> stop; a container left in the stopped engine is removed at the next start.
  const stop1 = await timed(() => part.actions.stop(ctx, { json: {} }));
  const left = (await ours()).stdout.trim();
  log("stop: VM, QEMU and limactl processes gone", left === "" ? "pass" : "fail", { seconds: stop1.ms / 1000, left });
  const start2 = await timed(() => part.actions.start(ctx, { json: { hostFolders } }));
  log("warm start", start2.ms <= 30_000 ? "pass" : "fail", { seconds: start2.ms / 1000 });
  connect(start2.value);
  const leftover = await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "--format", "{{.Names}} {{.State}}"]);
  log("leftover container after an engine stop", "info", { got: leftover.stdout.trim() });
  const gc = await docker(["rm", "-f", "-v", "autobyteus-cmp_p2b"]);
  const after = await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "-q"]);
  log("engine-start sweep removes it", gc.code === 0 && after.stdout.trim() === "" ? "pass" : "fail");
  const stop2 = await timed(() => part.stop(ctx));
  log("node-stop budget (server part stop ≤ 5 s)", stop2.ms <= 5000 ? "pass" : "fail", { seconds: stop2.ms / 1000 });
  await new Promise((r) => setTimeout(r, 2000));
  log("no process left after the node stop", (await ours()).stdout.trim() === "" ? "pass" : "fail", { left: (await ours()).stdout.trim() });

  // UC-007 Remove: ctx.dir and shortDir deleted; nothing of Lima elsewhere.
  log("disk used by the engine before Remove", "info", { du: (await run("/usr/bin/du", ["-sh", ctx.dir, ctx.shortDir])).stdout.trim().split("\n") });
  await limactl(ctx, ["delete", "--force", "c"], 60_000);
  await fs.rm(ctx.dir, { recursive: true, force: true });
  await fs.rm(ctx.shortDir, { recursive: true, force: true });
  const realHome = os.homedir();
  const strays = await Promise.all([`${realHome}/.lima`, `${realHome}/.cache/lima`].map((p) => fs.stat(p).then(() => p, () => null)));
  log("Remove leaves nothing of Lima outside ctx.dir / shortDir", strays.every((s) => s === null) ? "pass" : "fail", { strays });
} catch (error) {
  log("walk aborted", "fail", { error: String(error?.stack ?? error).slice(0, 1500) });
} finally {
  results.finished = new Date().toISOString();
  await fs.mkdir(path.dirname(evidenceFile), { recursive: true });
  await fs.writeFile(evidenceFile, JSON.stringify(results, null, 2));
}
