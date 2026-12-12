// autobyteus-27 P-2d: does a 9p mount whose mount point holds a space (808's `~/AutoByteus Shared` at /host<path>)
// reach the VM on Linux (Lima 2.3.1, QEMU)? Lima repairs such fstab lines only for vz + virtiofs (05-lima-mounts.sh).
// Everything on the HDD under ROOT, deleted afterwards. Usage: node space-linux.mjs <downloads folder> <evidence json>
import fs from "node:fs/promises";
import path from "node:path";
import part, { limactl, run } from "./engine-part-linux.mjs";

const [downloads, evidenceFile] = process.argv.slice(2);
const ROOT = "/home/ryan-ai/hdd_drive/ab27/p2d";
const ctx = { dir: `${ROOT}/ce`, shortDir: `${ROOT}/vm`, platform: "linux-x64", log: () => {}, progress: () => {} };
const spacedRo = `${ROOT}/AutoByteus Shared`;      // as 808's master input folder, read-only here
const spacedRw = `${ROOT}/rw folder`;               // a writable listed folder with a space
const plain = `${ROOT}/plain`;                      // control: no space
const computers = `${ROOT}/computers`;
const results = { started: new Date().toISOString(), cases: {} };
const vm = (script) => limactl(ctx, ["shell", "--workdir", "/", "c", "sh", "-c", script], 30_000);
const q = (p) => `'${p.replace(/'/g, `'\\''`)}'`;

try {
  for (const dir of [spacedRo, spacedRw, plain, computers]) {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "note.txt"), `${path.basename(dir)}\n`);
  }
  await part.install(ctx, downloads);
  const hostFolders = [spacedRo, plain].map((p) => ({ path: p, writable: false }))
    .concat([spacedRw, computers].map((p) => ({ path: p, writable: true })));
  for (const boot of [1, 2]) {
    await part.actions.start(ctx, { json: { hostFolders } });
    const c = {};
    for (const f of hostFolders) {
      const inVm = `/host${f.path}`;
      const read = await vm(`cat ${q(`${inVm}/note.txt`)} 2>&1; echo rc=$?`);
      const mounted = await vm(`findmnt -rn -o TARGET,FSTYPE,OPTIONS --target ${q(inVm)} 2>&1`);
      c[f.path] = { inVm, read: read.stdout.trim(), findmnt: mounted.stdout.trim() };
    }
    c.fstab = (await vm("grep -n 'lima-' /etc/fstab | cat -A | cut -c1-220")).stdout.trim().split("\n");
    c.mountsLog = (await vm("sudo journalctl -b --no-pager 2>/dev/null | grep -iE 'fstab|host.*mount|lima-[0-9a-f]+' | tail -8")).stdout.trim().split("\n");
    results.cases[`boot${boot}`] = c;
    console.log(`boot${boot}: ${JSON.stringify(c, null, 1)}`);
    await part.actions.stop(ctx, { json: {} });
  }
} catch (error) {
  results.aborted = String(error?.stack ?? error).slice(0, 1500);
  console.log(`ABORTED ${results.aborted}`);
} finally {
  await limactl(ctx, ["stop", "--force", "c"], 30_000).catch(() => undefined);
  await limactl(ctx, ["delete", "--force", "c"], 60_000).catch(() => undefined);
  await fs.rm(ROOT, { recursive: true, force: true });
  results.cleanup = { left: (await run("/bin/sh", ["-c", `pgrep -af "${ROOT}" | grep -v space-linux.mjs || true`])).stdout.trim(), rootGone: !(await fs.stat(ROOT).catch(() => null)) };
  results.finished = new Date().toISOString();
  await fs.mkdir(path.dirname(evidenceFile), { recursive: true });
  await fs.writeFile(evidenceFile, JSON.stringify(results, null, 2));
  console.log(`cleanup ${JSON.stringify(results.cleanup)}`);
}
