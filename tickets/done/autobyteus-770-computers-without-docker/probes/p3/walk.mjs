// autobyteus-770 P-3: walks the business flows through data contract C-2, playing core's side. Core's Docker calls
// get only C-2's answer (DOCKER_HOST, DOCKER_CONFIG, the CLI path) and no other DOCKER_* setting; a user-style
// ~/.docker/config.json with Docker Desktop's credential helper sits in HOME to prove it is ignored.
// Usage: node walk.mjs <downloads folder> <evidence json>
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import { createServer } from "node:http";
import { createServer as netServer } from "node:net";
import path from "node:path";
import part from "./engine-part.mjs";

const [downloads, evidenceFile] = process.argv.slice(2);
const ROOT = "/private/tmp/ab770p3";
const DATA = `${ROOT}/server-data-pp`; // a node data folder as long as /Users/<name>/.autobyteus/server-data
const ctxDir = `${DATA}/extensions/computer-engine/data`;
const computers = `${DATA}/computers`;
const shared = `${ROOT}/shared`;
const userHome = `${ROOT}/user-home`;
const NODE = "node_p3";
const results = { started: new Date().toISOString(), steps: [] };
const log = (step, outcome, detail = {}) => {
  results.steps.push({ step, outcome, ...detail });
  console.log(`${outcome === "pass" ? "PASS" : outcome === "info" ? "INFO" : "FAIL"} ${step} ${JSON.stringify(detail)}`);
};
const timed = async (fn) => { const t = Date.now(); const value = await fn(); return { value, ms: Date.now() - t }; };
const ctx = { dir: ctxDir, platform: "darwin-arm64", log: () => {}, progress: (p) => console.log(`  progress: ${p.message}`) };

const run = (command, args, env) => new Promise((resolve) => {
  const child = spawn(command, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = ""; let stderr = "";
  child.stdout.on("data", (c) => { stdout += c; });
  child.stderr.on("data", (c) => { stderr += c; });
  child.on("close", (code) => resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() }));
});
const freePort = () => new Promise((resolve) => { const s = netServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); }); });

// What core's ComputerDocker would do with C-2's answer: the user's environment without any DOCKER_* key, plus two.
let docker;
const connect = (endpoint) => {
  const env = Object.fromEntries(Object.entries({ ...process.env, HOME: userHome }).filter(([k]) => !k.startsWith("DOCKER_")));
  Object.assign(env, { DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig });
  docker = (args) => run(endpoint.dockerCommand, args, env);
};
const hostFolders = [
  { path: "/Users", writable: false }, { path: "/Volumes", writable: false }, { path: "/private", writable: false },
  { path: computers, writable: true },
];

try {
  await fs.mkdir(`${userHome}/.docker`, { recursive: true });
  await fs.writeFile(`${userHome}/.docker/config.json`, JSON.stringify({ credsStore: "desktop", currentContext: "desktop-linux" }));
  await fs.mkdir(`${shared}`, { recursive: true });
  await fs.writeFile(`${shared}/note.txt`, "shared\n");
  await fs.mkdir(`${computers}/cmp_p3a/workspace`, { recursive: true });
  await fs.writeFile(`${computers}/cmp_p3a/workspace/index.html`, "screen-port-ok\n");
  log("socket path length", "info", { dockerSocket: `${ctxDir}/vm/ce/sock/docker.sock`.length, limit: 104 });

  // UC-001 Install.
  const install = await timed(() => part.install(ctx, downloads));
  log("UC-001 install (pinned files, VM created, Docker provisioned offline, VM stopped)", "pass", { seconds: install.ms / 1000 });
  log("status after install", "info", await part.status(ctx));

  // UC-002 first start through C-2.
  const start1 = await timed(() => part.actions.start(ctx, { json: { hostFolders }, bytes: null }));
  log("UC-002 start (cold from stopped)", "pass", { seconds: start1.ms / 1000, answer: start1.value });
  const again = await timed(() => part.actions.start(ctx, { json: { hostFolders }, bytes: null }));
  log("start while running answers at once", again.ms < 3000 ? "pass" : "fail", { seconds: again.ms / 1000 });
  connect(start1.value);
  const version = await docker(["version", "--format", "{{.Server.Version}} {{.Server.Os}}"]);
  log("Docker answers with only DOCKER_HOST/DOCKER_CONFIG", version.code === 0 ? "pass" : "fail", { version: version.stdout || version.stderr });
  const pull = await docker(["pull", "busybox:1.37"]);
  log("pull ignores the user's ~/.docker (credsStore desktop)", pull.code === 0 ? "pass" : "fail", { stderr: pull.stderr.slice(0, 200) });

  const mounts = await run(`${ctxDir}/lima/bin/limactl`, ["shell", "ce", "sh", "-c", "grep virtiofs /proc/mounts"], { PATH: "/usr/bin:/bin", HOME: `${ctxDir}/home`, LIMA_HOME: `${ctxDir}/vm` });
  log("VM sees only hostFolders (virtiofs mounts)", "info", { mounts: mounts.stdout.split("\n") });

  // A Mac loopback service, reached from a container as host.docker.internal.
  const hostPort = await freePort();
  const server = createServer((_, res) => res.end("host-ok")).listen(hostPort, "127.0.0.1");
  const screenPort = await freePort();
  const runArgs = ["run", "-d", "--name", "autobyteus-cmp_p3a", "--label", "autobyteus.computer=cmp_p3a", "--label", `autobyteus.computer.host=${NODE}`,
    "-p", `127.0.0.1:${screenPort}:8080`, "--memory", "6g", "--cpus", "4",
    "--mount", `type=bind,src=${computers}/cmp_p3a/workspace,dst=/home/autobyteus/workspace`,
    "--mount", `type=bind,src=${shared},dst=/home/autobyteus/shared/notes,readonly`,
    "busybox:1.37", "httpd", "-f", "-p", "8080", "-h", "/home/autobyteus/workspace"];
  const started = await timed(() => docker(runArgs));
  log("docker run with labels, published port, limits, nested writable mount, read-only shared", started.value.code === 0 ? "pass" : "fail", { seconds: started.ms / 1000, stderr: started.value.stderr.slice(0, 300) });
  await new Promise((r) => setTimeout(r, 2000));
  const viaPort = await fetch(`http://127.0.0.1:${screenPort}/index.html`).then((r) => r.text()).catch((e) => String(e));
  log("published 127.0.0.1 port reaches the Mac's loopback", viaPort.includes("screen-port-ok") ? "pass" : "fail", { got: viaPort.trim() });
  const write = await docker(["exec", "autobyteus-cmp_p3a", "sh", "-c", "echo result > /home/autobyteus/workspace/out.txt && id -u"]);
  const stat = await fs.stat(`${computers}/cmp_p3a/workspace/out.txt`).catch(() => null);
  log("container (root) writes into the computers folder; file owned by the Mac user", stat && stat.uid === process.getuid() ? "pass" : "fail", { containerUid: write.stdout, fileUid: stat?.uid, macUid: process.getuid() });
  const roWrite = await docker(["exec", "autobyteus-cmp_p3a", "sh", "-c", "touch /home/autobyteus/shared/notes/x"]);
  log("shared folder is read-only", roWrite.code !== 0 ? "pass" : "fail", { stderr: roWrite.stderr });
  const readShared = await docker(["exec", "autobyteus-cmp_p3a", "cat", "/home/autobyteus/shared/notes/note.txt"]);
  log("shared folder readable", readShared.stdout === "shared" ? "pass" : "fail");
  const hostReach = await docker(["exec", "autobyteus-cmp_p3a", "wget", "-qO-", "-T", "5", `http://host.docker.internal:${hostPort}/`]);
  log("host.docker.internal reaches a service on the Mac's 127.0.0.1", hostReach.stdout === "host-ok" ? "pass" : "fail", { got: hostReach.stdout || hostReach.stderr });
  const limits = await docker(["exec", "autobyteus-cmp_p3a", "sh", "-c", "cat /sys/fs/cgroup/memory.max /sys/fs/cgroup/cpu.max"]);
  log("--memory 6g and --cpus 4 enforced", limits.stdout.includes("6442450944") && limits.stdout.includes("400000 100000") ? "pass" : "fail", { cgroup: limits.stdout.split("\n") });
  const cpSource = `${ROOT}/package-src`;
  await fs.mkdir(cpSource, { recursive: true });
  await fs.writeFile(`${cpSource}/agent.md`, "pkg\n");
  await docker(["exec", "autobyteus-cmp_p3a", "mkdir", "-p", "/tmp/pkg"]);
  const cp = await docker(["cp", `${cpSource}/.`, "autobyteus-cmp_p3a:/tmp/pkg"]);
  log("docker cp (package import)", cp.code === 0 ? "pass" : "fail", { stderr: cp.stderr });
  const listed = await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "--format", '{{.Label "autobyteus.computer"}}']);
  log("ps by label lists the computer", listed.stdout === "cmp_p3a" ? "pass" : "fail", { got: listed.stdout });
  server.close();

  // UC-006: the last computer goes -> stop; a container left in the stopped engine is removed at the next start.
  const stop1 = await timed(() => part.actions.stop(ctx, { json: {}, bytes: null }));
  const vz = await run("/bin/sh", ["-c", `pgrep -fl "${ctxDir}" | grep -v walk.mjs || true`]);
  log("stop: VM and its processes gone", vz.stdout === "" ? "pass" : "fail", { seconds: stop1.ms / 1000, left: vz.stdout });
  const start2 = await timed(() => part.actions.start(ctx, { json: { hostFolders }, bytes: null }));
  log("warm start", "pass", { seconds: start2.ms / 1000 });
  connect(start2.value);
  const leftover = await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "--format", "{{.Names}} {{.State}}"]);
  log("leftover container after an engine stop", "info", { got: leftover.stdout });
  const gc = await docker(["rm", "-f", "-v", "autobyteus-cmp_p3a"]);
  const after = await docker(["ps", "-a", "--filter", `label=autobyteus.computer.host=${NODE}`, "-q"]);
  log("engine-start sweep removes it", gc.code === 0 && after.stdout === "" ? "pass" : "fail");
  const stop2 = await timed(() => part.stop(ctx));
  log("node-stop budget (server part stop)", stop2.ms <= 5000 ? "pass" : "fail", { seconds: stop2.ms / 1000 });

  // Refusal: a start that cannot start says why.
  const bad = await part.actions.start(ctx, { json: { hostFolders: [{ path: `${ROOT}/does-not-exist`, writable: false }] }, bytes: null }).then(() => "started", (e) => e.message);
  log("start that cannot start throws with the reason", bad !== "started" ? "pass" : "fail", { reason: String(bad).slice(0, 300) });
  await part.actions.stop(ctx, { json: {}, bytes: null });

  // UC-007 Remove: ctx.dir deleted; nothing of Lima elsewhere.
  const du = await run("/usr/bin/du", ["-sh", ctxDir]);
  log("disk used by the engine before Remove", "info", { du: du.stdout });
  await fs.rm(path.dirname(ctxDir), { recursive: true, force: true });
  const realHome = process.env.HOME;
  const strays = await Promise.all([`${realHome}/.lima`, `${realHome}/Library/Caches/lima`].map((p) => fs.stat(p).then(() => p, () => null)));
  log("Remove leaves nothing of Lima outside ctx.dir", strays.every((s) => s === null) ? "pass" : "fail", { strays });
} catch (error) {
  log("walk aborted", "fail", { error: String(error?.stack ?? error).slice(0, 1500) });
} finally {
  results.finished = new Date().toISOString();
  await fs.mkdir(path.dirname(evidenceFile), { recursive: true });
  await fs.writeFile(evidenceFile, JSON.stringify(results, null, 2));
}
