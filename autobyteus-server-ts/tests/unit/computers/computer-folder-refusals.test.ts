/**
 * autobyteus-808 REQ-002, REQ-004, REQ-014 (AC-002): which folders may be shared with computers, decided on real
 * temporary folders under every name they have (a symbolic link, `..`), and where "Read, write" is allowed.
 * System paths and mount aliases use simulated directory identities, not the host's mount table.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canBeWritable, checkShareable, FolderRefusal, isWithin, type ProtectedPlaces } from "../../../src/computers/computer-folder-refusals.js";

// Only the platform-policy cases use this map. Other cases still resolve and stat real files and links.
let inodes: Map<string, bigint> | undefined;
vi.mock("node:fs/promises", async (original) => {
  const real = await original<typeof import("node:fs/promises")>();
  return {
    ...real,
    realpath: async (folder: string) => inodes ? folder : real.realpath(folder),
    readdir: async (folder: string) => inodes ? [] : real.readdir(folder),
    stat: async (folder: string, options?: { bigint: true }) => {
      if (!inodes) return real.stat(folder, options);
      if (!inodes.has(folder)) inodes.set(folder, BigInt(inodes.size + 1));
      return { isDirectory: () => true, dev: folder.startsWith("/media/") ? 2n : 1n, ino: inodes.get(folder) };
    },
  };
});

let root = "";
let home = "";
let places: ProtectedPlaces;
const make = (...parts: string[]) => {
  const dir = path.join(root, ...parts);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};
const reasonOf = async (given: unknown, at: ProtectedPlaces = places) => {
  const error = await checkShareable(given, at).then(() => null, (caught: unknown) => caught);
  expect(error).toBeInstanceOf(FolderRefusal);
  return (error as FolderRefusal).reason;
};

const useTemporaryFolders = () => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "folder-refusals-")));
  home = make("home", "ann");
  places = { appDataDir: make("home", "ann", ".autobyteus", "server-data"), testCredentialsDir: make("vault"), home };
};
const removeTemporaryFolders = () => { fs.rmSync(root, { recursive: true, force: true }); };

describe("checkShareable", () => {
  beforeEach(useTemporaryFolders);
  afterEach(removeTemporaryFolders);

  it("accepts a folder in the home and answers its real path, also when given through a link or `..`", async () => {
    const tax = make("home", "ann", "Documents", "Tax 2025");
    fs.symlinkSync(tax, path.join(root, "tax-link"));
    expect((await checkShareable(tax, places)).path).toBe(tax);
    expect((await checkShareable(path.join(root, "tax-link"), places)).path).toBe(tax);
    expect((await checkShareable(path.join(home, "Documents", "..", "Documents", "Tax 2025"), places)).path).toBe(tax);
  });

  it("refuses the home, a folder containing it, and every credential, Library or app-data folder under any of its names", async () => {
    make("home", "ann", ".ssh", "keys");
    make("home", "ann", "Library", "Mail");
    make("home", "ann", ".autobyteus-test");
    fs.symlinkSync(path.join(home, ".ssh"), path.join(root, "innocent"));
    fs.symlinkSync(home, path.join(root, "home-link"));
    expect(await reasonOf(home)).toBe("home");
    expect(await reasonOf(path.join(root, "home-link"))).toBe("home");
    expect(await reasonOf(path.join(root, "home"))).toBe("containsHome");
    expect(await reasonOf("/")).toBe("containsHome");
    expect(await reasonOf(path.join(home, ".ssh", "keys"))).toBe("credentials");
    expect(await reasonOf(path.join(root, "innocent"))).toBe("credentials");
    expect(await reasonOf(path.join(home, "Library", "Mail"))).toBe("library");
    expect(await reasonOf(path.join(home, ".autobyteus"))).toBe("appData");
    expect(await reasonOf(path.join(home, ".autobyteus-test"))).toBe("appData");
    expect(await reasonOf(path.join(root, "vault"))).toBe("appData");
  });

  it("refuses a copy of a credential folder anywhere, and AutoByteus's data folder wherever it is", async () => {
    expect(await reasonOf(make("disk", "backup", ".aws"))).toBe("credentials");
    const elsewhere = { ...places, appDataDir: make("disk", "autobyteus-data") };
    expect(await reasonOf(path.join(root, "disk"), elsewhere)).toBe("appData");
    expect(await reasonOf(make("disk", "autobyteus-data", "computers"), elsewhere)).toBe("appData");
  });

  it("refuses /dev; a missing path or a file is not a folder", async () => {
    expect(await reasonOf("/dev")).toBe("system");
    if (process.platform === "darwin") expect(await reasonOf("/System")).toBe("system");
    fs.writeFileSync(path.join(root, "file.txt"), "x");
    expect(await reasonOf(path.join(root, "file.txt"))).toBe("notAFolder");
    expect(await reasonOf(path.join(root, "missing"))).toBe("notAFolder");
    expect(await reasonOf("relative/path")).toBe("notAFolder");
    expect(await reasonOf(42)).toBe("notAFolder");
  });

  it("gives each refusal a sentence an agent can act on", async () => {
    const error = await checkShareable(home, places).catch((caught: FolderRefusal) => caught);
    expect((error as FolderRefusal).message).toBe("it is the user's home folder: pick a folder inside it.");
    expect(new FolderRefusal("insideAdded", "/x", "Tax 2025").message).toBe("it is inside Tax 2025, which is already shared.");
  });
});

describe("platform policy on simulated folders", () => {
  const testHome = "/home/runner/drive/fx/home";
  const linux = { home: testHome, platform: "linux", appDataDir: "/home/runner/drive/data", testCredentialsDir: "/private-vault" } as const;
  // The bind alias has /proc's identity; the USB disk has the same inode on a different device.
  beforeEach(() => { inodes = new Map([["/proc", 1n], ["/mnt/alias", 1n], ["/media/usb", 1n]]); });
  afterEach(() => { inodes = undefined; });

  it("distinguishes readable Linux folders from eligible write locations (DEC-013)", async () => {
    const readOnly = ["/opt/my app", "/tmp/input", "/home/runner/drive/fx/ro", "/media", "/mnt", "/mnt-extra/data",
      "/media2/data", "/mnt/disk/.settings", `${testHome}/Applications/Tool`];
    const writable = [`${testHome}/projects`, "/mnt/disk/Tax 2025", "/media/usb/files"];
    for (const candidate of [...readOnly, ...writable]) {
      const checked = await checkShareable(candidate, linux);
      expect(checked.path).toBe(candidate);
      expect(canBeWritable(checked.path, testHome, "linux"), candidate).toBe(writable.includes(candidate));
    }
  });

  it("refuses Linux system roots and their descendants, including an alias by device and inode", async () => {
    for (const system of ["/proc", "/sys", "/dev", "/run", "/boot", "/root", "/lost+found", "/cdrom"]) {
      expect(await reasonOf(system, linux), system).toBe("system");
      expect(await reasonOf(`${system}/child`, linux), system).toBe("system");
    }
    expect(await reasonOf("/mnt/alias/child", linux)).toBe("system");
    expect(await reasonOf("/mnt/disk/.ssh/keys", linux)).toBe("credentials");
    expect(await reasonOf("/media/disk/.autobyteus-backup", linux)).toBe("appData");
  });

  it("keeps the macOS exclusions independent of the test host", async () => {
    const mac = { ...linux, platform: "darwin", home: "/Users/ann", appDataDir: "/Users/ann/.autobyteus" } as const;
    for (const system of ["/System", "/dev", "/cores", "/home", "/net", "/.hidden"]) {
      expect(await reasonOf(system, mac), system).toBe("system");
    }
  });
});

describe("isWithin and canBeWritable", () => {
  beforeEach(useTemporaryFolders);
  afterEach(removeTemporaryFolders);

  it("isWithin holds for a folder and its parent under any name", async () => {
    const inner = make("home", "ann", "Projects", "a");
    fs.symlinkSync(path.join(home, "Projects"), path.join(root, "projects-link"));
    const outer = await checkShareable(path.join(root, "projects-link"), places);
    expect(isWithin(await checkShareable(inner, places), outer)).toBe(true);
    expect(isWithin(outer, await checkShareable(inner, places))).toBe(false);
  });

  it("allows Read, write in the home and on another disk, never in a hidden folder or ~/Applications", () => {
    expect(canBeWritable("/Users/ann/Documents", "/Users/ann", "darwin")).toBe(true);
    expect(canBeWritable("/Volumes/Backup/Photos", "/Users/ann", "darwin")).toBe(true);
    expect(canBeWritable("/Volumes", "/Users/ann", "darwin")).toBe(false);
    expect(canBeWritable("/opt/data", "/Users/ann", "darwin")).toBe(false);
    expect(canBeWritable("/Users/ann/.local/share", "/Users/ann", "darwin")).toBe(false);
    expect(canBeWritable("/Users/ann/Applications/Tool", "/Users/ann", "darwin")).toBe(false);
    expect(canBeWritable("/media/usb/files", "/home/ann", "linux")).toBe(true);
    expect(canBeWritable("/srv/files", "/home/ann", "linux")).toBe(false);
  });
});
