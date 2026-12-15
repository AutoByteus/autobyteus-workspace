/** Allocate the real socket paths, not a short symlink to a long test runtime. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { testRuntimeRoot } from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { ENGINE_TEST_PLATFORM } from "./engine-test-platform.js";

export function ownedDirectory(dir: string): string {
  const stat = fs.lstatSync(dir);
  if (!path.isAbsolute(dir) || !stat.isDirectory() || fs.realpathSync(dir) !== dir || stat.uid !== process.getuid!()) {
    throw new Error(`Expected an owned, non-redirected test directory: ${dir}`);
  }
  return dir;
}

export function allocateRuntime(name: string): string {
  fs.mkdirSync(testRuntimeRoot, { recursive: true, mode: 0o700 });
  ownedDirectory(testRuntimeRoot);
  const prefix = ENGINE_TEST_PLATFORM?.id === "linux-x64" ? "" : `${name}-`;
  return ownedDirectory(fs.mkdtempSync(testRuntimeRoot + path.sep + prefix));
}

export function checkMachinePaths(data: string, short: string) {
  const linux = ENGINE_TEST_PLATFORM?.id === "linux-x64";
  const limit = linux ? 108 : 104;
  ownedDirectory(testRuntimeRoot);
  ownedDirectory(data);
  if (path.dirname(data) !== testRuntimeRoot || (linux && !/^[a-zA-Z0-9]{6}$/.test(path.basename(data)))) {
    throw new Error("Machine runtime must be a direct child of tests/.tmp with a short, exclusive name");
  }
  const instance = path.join(short, "c");
  const sockets = [path.join(instance, "ssh.sock.1234567890123456"), path.join(instance, "sock", "docker.sock")];
  const bytes = sockets.map((socket) => Buffer.byteLength(socket));
  for (const dir of [path.dirname(short), short, instance, path.join(instance, "sock")]) {
    if (fs.lstatSync(dir, { throwIfNoEntry: false })) ownedDirectory(dir);
  }
  if (Buffer.byteLength(data) > (linux ? 69 : 65) || bytes.some((length) => length >= limit)) {
    throw new Error(`Machine socket paths do not fit: ${bytes.join(", ")} bytes, limit <${limit}`);
  }
  return { data, dataBytes: Buffer.byteLength(data), sockets, bytes, limit };
}

/** A different mount name is insufficient: compare the backing block devices with the OS disk. */
export function linuxTestDisk(folder: string) {
  const identify = (target: string) => {
    const [device, fsType, majorMinor] = execFileSync("findmnt", ["-rn", "-T", target, "-o", "SOURCE,FSTYPE,MAJ:MIN"],
      { encoding: "utf8" }).trim().split(/\s+/);
    if (!device?.startsWith("/dev/") || !majorMinor) throw new Error("Expected a local test disk");
    const parent = execFileSync("lsblk", ["-ndo", "PKNAME", device], { encoding: "utf8" }).trim();
    if (!parent || /\s/.test(parent)) throw new Error("No unambiguous backing disk");
    return { target, device, fsType, majorMinor, parent };
  };
  const os = identify("/");
  const test = identify(ownedDirectory(folder));
  if (test.parent === os.parent || test.majorMinor === os.majorMinor) throw new Error("Test disk must differ from OS disk");
  return { os, test };
}
