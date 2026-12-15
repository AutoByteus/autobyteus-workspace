import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

/** Join the live 9p mount tags to host paths. Guest "source" is only a tag, not the host directory. */
export function qemuShares(shortDir: string, machineProcesses: string[]) {
  const processes = machineProcesses.filter((line) => /^\d+\s+(?:\S*\/)?qemu-system-x86_64\s/.test(line)
    && line.includes(path.join(shortDir, "c") + path.sep));
  assert.equal(processes.length, 1, "expected exactly one QEMU for this machine");
  const pid = processes[0]!.split(/\s+/)[0];
  const proc = `/proc/${pid}`;
  assert.equal(fs.statSync(proc).uid, process.getuid!());
  const argv = fs.readFileSync(path.join(proc, "cmdline"), "utf8").split("\0");
  assert.ok(argv.some((arg) => arg.includes(path.join(shortDir, "c") + path.sep)));
  const options = (flag: string) => argv.flatMap((arg, i): Record<string, string>[] => {
    if (arg !== flag) return [];
    const value = argv[i + 1]!;
    if (value.startsWith("{")) return [JSON.parse(value)];
    return [Object.fromEntries(value.split(",").filter((part) => part.includes("=")).map((part) => {
      const sep = part.indexOf("=");
      return [part.slice(0, sep), part.slice(sep + 1)];
    }))];
  });
  const shares = new Map<string, string>();
  const devices = options("-device");
  for (const share of [...options("-virtfs"), ...options("-fsdev")]) {
    const tag = share.mount_tag ?? devices.find((d) => share.id && d.fsdev === share.id)?.mount_tag;
    assert.ok(tag && share.path && path.isAbsolute(share.path) && !shares.has(tag), "missing or ambiguous QEMU mount");
    shares.set(tag, share.path);
  }
  return shares;
}
