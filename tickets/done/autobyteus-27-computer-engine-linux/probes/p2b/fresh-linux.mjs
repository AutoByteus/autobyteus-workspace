// autobyteus-27 P-2c, asked by autobyteus-808 (REQ-010 "live"): how soon a running computer sees a host change in a
// shared folder through the /host/<dir> layout (9p, read-only), for the read-only mounts' 9p cache modes fscache
// (Lima's default), mmap and none; and the 100 MB read time for each. Everything on the HDD under ROOT.
// Usage: node fresh-linux.mjs <downloads folder> <evidence json> [modes, comma-separated]
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import part, { limactl, run } from "./engine-part-linux.mjs";

const [downloads, evidenceFile, modeList = "fscache,mmap,none"] = process.argv.slice(2);
const MODES = modeList.split(",");
const ROOT = "/home/ryan-ai/hdd_drive/ab27/p2c";
const ctx = { dir: `${ROOT}/ce`, shortDir: `${ROOT}/vm`, platform: "linux-x64", log: () => {}, progress: (p) => console.log(`  progress: ${p.message}`) };
const computers = `${ROOT}/computers`;
const workspace = `${computers}/cmp_p2c/workspace`;
const shared = `${ROOT}/shared`; // on the HDD mount below /home: reached through the /host/home export
const EXCLUDED = new Set(["/proc", "/sys", "/dev", "/run", "/boot", "/lost+found", "/root", "/cdrom"]);
const ROOTS = [];
for (const e of await fs.readdir("/", { withFileTypes: true })) {
  const p = `/${e.name}`;
  if (!e.isDirectory() || EXCLUDED.has(p)) continue;
  try { await fs.readdir(p); ROOTS.push(p); } catch { /* unreadable */ }
}
const hostFolders = [...ROOTS.map((p) => ({ path: p, writable: false })), { path: computers, writable: true }];
const inVm = (p) => `/host${p}`;
const NAME = "autobyteus-cmp_p2c";
const IN = "/home/autobyteus/shared/inputs";
const WS = "/home/autobyteus/workspace";
const POLL_MS = 500;
const LIMIT_MS = 30_000;
const results = { started: new Date().toISOString(), host: { kernel: os.release(), cpus: os.cpus().length }, modes: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let docker;
const connect = (endpoint) => {
  const env = { PATH: "/usr/bin:/bin", HOME: `${ROOT}/home`, DOCKER_HOST: endpoint.dockerHost, DOCKER_CONFIG: endpoint.dockerConfig };
  docker = (args, timeoutMs = 120_000) => run(endpoint.dockerCommand, args, { env, timeoutMs });
};
const inside = (script) => docker(["exec", NAME, "sh", "-c", script]);

/** Polls `script` in the container every 0.5 s until `ok(stdout)`; the seconds it took, or null after 30 s. */
const until = async (script, ok) => {
  const t0 = Date.now();
  let last = "";
  for (;;) {
    const r = await inside(script);
    last = r.stdout.trim();
    if (ok(last)) return { seconds: (Date.now() - t0) / 1000, polls: Math.ceil((Date.now() - t0) / POLL_MS) };
    if (Date.now() - t0 > LIMIT_MS) return { seconds: null, last: last.slice(0, 120) };
    await sleep(POLL_MS);
  }
};

const timedExec = async (script) => {
  const t0 = Date.now();
  const r = await inside(script);
  return { seconds: (Date.now() - t0) / 1000, code: r.code, out: r.stdout.trim().slice(0, 100), err: r.stderr.trim().slice(0, 200) };
};

try {
  await fs.mkdir(`${ROOT}/home`, { recursive: true });
  await fs.mkdir(workspace, { recursive: true });
  await fs.mkdir(shared, { recursive: true });
  const big = randomBytes(100 * 2 ** 20);
  await fs.writeFile(`${shared}/big.bin`, big);
  const bigSha = (await run("/usr/bin/sha256sum", [`${shared}/big.bin`])).stdout.split(" ")[0];

  const t = Date.now();
  await part.install(ctx, downloads);
  results.installSeconds = (Date.now() - t) / 1000;
  console.log(`install ${results.installSeconds} s`);

  for (const [index, mode] of MODES.entries()) {
    const m = { requested: mode };
    results.modes[`${index + 1}-${mode}`] = m;
    if (mode === "fscache") delete process.env.AB27_9P_RO_CACHE; // Lima's own default for a read-only mount
    else process.env.AB27_9P_RO_CACHE = mode;
    // The folder's state before the computer starts.
    for (const f of ["existing.txt", "same-size.txt", "replaced.txt", "deleted.txt"]) await fs.rm(`${shared}/${f}`, { force: true });
    for (const f of await fs.readdir(shared)) if (f.startsWith("new-")) await fs.rm(`${shared}/${f}`, { force: true });
    await fs.writeFile(`${shared}/existing.txt`, "v1\n");
    await fs.writeFile(`${shared}/same-size.txt`, "AAAA\n");
    await fs.writeFile(`${shared}/replaced.txt`, "old\n");
    await fs.writeFile(`${shared}/deleted.txt`, "here\n");

    const s0 = Date.now();
    const endpoint = await part.actions.start(ctx, { json: { hostFolders } });
    m.startSeconds = (Date.now() - s0) / 1000;
    connect(endpoint);
    const mountLine = (await limactl(ctx, ["shell", "c", "sh", "-c", `grep ' ${inVm("/home")} ' /proc/mounts`], 30_000)).stdout.trim();
    m.vmMountOfHome = mountLine;
    // What cloud-init wrote for the next boot (Lima writes the mounts into cloud-init's user-data at every start).
    m.vmFstabOfHome = (await limactl(ctx, ["shell", "c", "sh", "-c", `grep ' ${inVm("/home")} ' /etc/fstab`], 30_000)).stdout.trim();
    await docker(["rm", "-f", NAME]);
    const runR = await docker(["run", "-d", "--name", NAME, "--memory", "6g", "--cpus", "4",
      "--mount", `type=bind,src=${inVm(workspace)},dst=${WS}`,
      "--mount", `type=bind,src=${inVm(shared)},dst=${IN},readonly`,
      "busybox:1.37", "sleep", "3600"], 600_000);
    if (runR.code !== 0) throw new Error(`docker run: ${runR.stderr}`);

    // Warm the caches as a computer that already looked would: list the folder, read each file.
    await inside(`ls -la ${IN} ${WS} >/dev/null; cat ${IN}/*.txt >/dev/null`);
    await sleep(1000);

    // 1. A new file added on the host.
    await fs.writeFile(`${shared}/new-${mode}.txt`, "new\n");
    m.newFileListed = await until(`ls ${IN}`, (out) => out.split(/\s+/).includes(`new-${mode}.txt`));
    m.newFileRead = await until(`cat ${IN}/new-${mode}.txt 2>/dev/null`, (out) => out === "new");
    // 2. An existing file's contents changed in place (truncate and write, the size changes).
    await fs.writeFile(`${shared}/existing.txt`, `v2 changed for ${mode}\n`);
    m.changedContents = await until(`cat ${IN}/existing.txt`, (out) => out === `v2 changed for ${mode}`);
    // 3. The same size, rewritten in place (only the bytes and mtime change).
    await fs.writeFile(`${shared}/same-size.txt`, "BBBB\n");
    m.sameSizeChange = await until(`cat ${IN}/same-size.txt`, (out) => out === "BBBB");
    // 4. Replaced as editors save: a new file renamed over the old one.
    await fs.writeFile(`${shared}/.replaced.tmp`, "new contents\n");
    await fs.rename(`${shared}/.replaced.tmp`, `${shared}/replaced.txt`);
    m.renamedOver = await until(`cat ${IN}/replaced.txt`, (out) => out === "new contents");
    // 5. A file deleted on the host.
    await fs.rm(`${shared}/deleted.txt`);
    m.deletedGone = await until(`ls ${IN}`, (out) => !out.split(/\s+/).includes("deleted.txt"));
    // 6. The computers folder (read-write, Lima's mmap): a file the node writes into the workspace.
    await fs.writeFile(`${workspace}/from-node-${mode}.txt`, "node\n");
    m.workspaceNewFile = await until(`cat ${WS}/from-node-${mode}.txt 2>/dev/null`, (out) => out === "node");

    // 100 MB read: an empty exec for the exec overhead, then the first and a second read, then its checksum.
    m.execOverhead = await timedExec("true");
    m.read100MbFirst = await timedExec(`cat ${IN}/big.bin > /dev/null`);
    m.read100MbSecond = await timedExec(`cat ${IN}/big.bin > /dev/null`);
    const sum = await inside(`sha256sum ${IN}/big.bin`);
    m.read100MbChecksumMatches = sum.stdout.split(" ")[0] === bigSha;

    console.log(`${index + 1}-${mode}: ${JSON.stringify(m)}`);
    await docker(["rm", "-f", NAME]);
    await part.actions.stop(ctx, { json: {} });
  }
} catch (error) {
  results.aborted = String(error?.stack ?? error).slice(0, 1500);
  console.log(`ABORTED ${results.aborted}`);
} finally {
  await limactl(ctx, ["stop", "--force", "c"], 30_000).catch(() => undefined);
  await limactl(ctx, ["delete", "--force", "c"], 60_000).catch(() => undefined);
  await fs.rm(ROOT, { recursive: true, force: true });
  results.cleanup = { left: (await run("/bin/sh", ["-c", `pgrep -af "${ROOT}" | grep -v fresh-linux.mjs || true`])).stdout.trim(), rootGone: !(await fs.stat(ROOT).catch(() => null)) };
  results.finished = new Date().toISOString();
  await fs.mkdir(path.dirname(evidenceFile), { recursive: true });
  await fs.writeFile(evidenceFile, JSON.stringify(results, null, 2));
  console.log(`cleanup ${JSON.stringify(results.cleanup)}`);
}
