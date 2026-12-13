/**
 * autobyteus-808 REQ-002, REQ-004, REQ-014 (AC-002): which folders may be shared with computers, decided on real
 * temporary folders under every name they have (a symbolic link, `..`), and where "Read, write" is allowed.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { canBeWritable, checkShareable, FolderRefusal, isWithin, type ProtectedPlaces } from "../../../src/computers/computer-folder-refusals.js";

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

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "folder-refusals-")));
  home = make("home", "ann");
  places = { appDataDir: make("home", "ann", ".autobyteus", "server-data"), testVault: make("vault"), home, platform: "darwin" };
});
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

describe("checkShareable", () => {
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

  it("refuses the operating system's folders and, on macOS, hidden top-level folders; a missing path or a file is not a folder", async () => {
    expect(await reasonOf("/dev")).toBe("system");
    expect(await reasonOf("/System")).toBe("system");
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

describe("isWithin and canBeWritable", () => {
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
