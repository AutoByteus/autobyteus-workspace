/**
 * The archive installer (design-spec LS-1): a package file becomes a checked staged package or nothing at all, and the
 * folders it owns change only through swap, swap back and finalize. Crafted archives are real `.tar.gz` files.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  APPLICATION_PACKAGE_MAX_BYTES,
  ApplicationPackageArchiveInstaller,
} from "../../../src/application-packages/installers/application-package-archive-installer.js";
import type { ApplicationListingEntry } from "../../../src/application-packages/listing/application-listing-entry.js";
import { packTestApplication, packTestEntryNames, packTestPackageFile, sha256Of } from "../../helpers/application-package-archive.js";

let dataDir: string;
let installer: ApplicationPackageArchiveInstaller;
const listing = (files: Map<string, Buffer>): typeof fetch => async (url) => {
  const body = files.get(String(url));
  return body ? new Response(new Uint8Array(body)) : new Response("missing", { status: 404 });
};
const stagingDirs = async () => fs.readdir(path.join(dataDir, "application-packages", ".staging")).catch(() => [] as string[]);
const entryFor = (bytes: Buffer, overrides: Partial<ApplicationListingEntry> = {}): ApplicationListingEntry => ({
  id: "acme/todo", name: "Todo", description: "x", publisher: "Acme", version: "1.0.0", icon: "data:image/png;base64,AA==",
  translations: null, requires: {}, packageUrl: "https://acme.test/todo.tar.gz", sha256: sha256Of(bytes), ...overrides,
});

beforeEach(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-archive-installer-"));
  installer = new ApplicationPackageArchiveInstaller({ dataDir, fetchUrl: listing(new Map()) });
});
afterEach(async () => { await fs.rm(dataDir, { recursive: true, force: true }); });

describe("roots", () => {
  it("keep a listing application under its publisher and a file application under file/", () => {
    expect(installer.rootOfListing("autobyteus/lead-radar")).toBe(path.join(dataDir, "application-packages", "listing", "autobyteus", "lead-radar"));
    expect(installer.rootOfFile("todo")).toBe(path.join(dataDir, "application-packages", "file", "todo"));
  });
});

describe("staging a package file (AC-003, QR-001)", () => {
  it("stages exactly one application with its name, in a folder of its own", async () => {
    const staged = await installer.stageFile((await packTestApplication("todo", { name: "Todo List", extra: { "README.md": "hi" } })).bytes);
    expect(staged).toMatchObject({ applicationId: "todo", applicationName: "Todo List" });
    expect(await fs.readFile(path.join(staged.stagedRoot, "applications", "todo", "version.txt"), "utf8")).toBe("1.0.0");
    expect(await fs.readFile(path.join(staged.stagedRoot, "README.md"), "utf8")).toBe("hi");
    await installer.discard(staged);
    expect(await stagingDirs()).toEqual([]);
  });

  it("two files staged at once do not share a folder", async () => {
    const [first, second] = await Promise.all([
      installer.stageFile((await packTestApplication("todo")).bytes),
      installer.stageFile((await packTestApplication("notes")).bytes),
    ]);
    expect(first.stagingDir).not.toBe(second.stagingDir);
    expect(await stagingDirs()).toHaveLength(2);
    await installer.discard(first);
    expect(await stagingDirs()).toHaveLength(1);
    await installer.discard(second);
  });

  it("refuses, and leaves nothing behind, a link, an absolute path, a .. path, two applications, none, a stray file and a bad id", async () => {
    const refusals: [string, Buffer, RegExp][] = [
      ["link", (await packTestPackageFile({ files: { "applications/x/application.json": "{}" }, links: { "applications/x/link": "/etc/passwd" } })).bytes, /entry it may not have: applications\/x\/link/],
      ["absolute", packTestEntryNames(["/tmp/evil.txt"]).bytes, /entry it may not have/],
      ["dot-dot", packTestEntryNames(["applications/x/../../evil.txt"]).bytes, /entry it may not have/],
      ["two applications", (await packTestPackageFile({ files: { "applications/a/application.json": "{}", "applications/b/application.json": "{}" } })).bytes, /exactly one application/],
      ["none", (await packTestPackageFile({ files: { "README.md": "x" } })).bytes, /exactly one application/],
      ["a file under applications/", (await packTestPackageFile({ files: { "applications/a/application.json": "{}", "applications/notes.txt": "x" } })).bytes, /exactly one application/],
      ["bad id", (await packTestPackageFile({ files: { "applications/Bad_Id/application.json": "{}" } })).bytes, /not a valid application id/],
      ["underscore id (ignored by discovery)", (await packTestPackageFile({ files: { "applications/_x/application.json": "{}" } })).bytes, /not a valid application id/],
      ["not an archive", Buffer.from("this is not a tar.gz"), /could not be unpacked/],
    ];
    for (const [label, bytes, message] of refusals) {
      await expect(installer.stageFile(bytes), label).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringMatching(message) });
    }
    expect(await stagingDirs()).toEqual([]);
  });

  it("refuses a file over the size limit (QR-004) before unpacking it", async () => {
    await expect(installer.stageFile(Buffer.alloc(APPLICATION_PACKAGE_MAX_BYTES + 1)))
      .rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining("larger than 100 MiB") });
    expect(await stagingDirs()).toEqual([]);
  });

  it("removes staging folders an interrupted run left, before the first new one", async () => {
    const stale = path.join(dataDir, "application-packages", ".staging", "left-over");
    await fs.mkdir(stale, { recursive: true });
    const staged = await installer.stageFile((await packTestApplication("todo")).bytes);
    expect(await stagingDirs()).toEqual([path.basename(staged.stagingDir)]);
  });
});

describe("staging a listed package (AC-003)", () => {
  it("downloads it, checks the SHA-256 of the entry and that its application is the entry's", async () => {
    const { bytes } = await packTestApplication("todo");
    const web = new ApplicationPackageArchiveInstaller({ dataDir, fetchUrl: listing(new Map([["https://acme.test/todo.tar.gz", bytes]])) });
    expect(await web.stageListed(entryFor(bytes))).toMatchObject({ applicationId: "todo" });
  });

  it("refuses bytes that differ from the entry's SHA-256, a package of another application, and a missing download", async () => {
    const { bytes } = await packTestApplication("todo");
    const other = (await packTestApplication("notes")).bytes;
    const web = new ApplicationPackageArchiveInstaller({ dataDir, fetchUrl: listing(new Map([["https://acme.test/todo.tar.gz", bytes], ["https://acme.test/notes.tar.gz", other]])) });
    await expect(web.stageListed(entryFor(bytes, { sha256: "0".repeat(64) }))).rejects.toMatchObject({
      code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining("does not match the application listing (SHA-256). Nothing was installed."),
    });
    await expect(web.stageListed(entryFor(other, { packageUrl: "https://acme.test/notes.tar.gz" })))
      .rejects.toMatchObject({ message: expect.stringContaining("holds the application 'notes', not 'todo'") });
    await expect(web.stageListed(entryFor(bytes, { packageUrl: "https://acme.test/gone.tar.gz" })))
      .rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining("HTTP 404") });
    expect(await stagingDirs()).toEqual([]);
  });
});

describe("the folder it owns", () => {
  const writeTree = async (root: string, version: string) => {
    await fs.mkdir(root, { recursive: true });
    await fs.writeFile(path.join(root, "v"), version);
  };

  it("moves a staged package to <root>.new, swaps it in over the previous files, and finalizes by deleting them", async () => {
    const root = installer.rootOfFile("todo");
    await writeTree(root, "old");
    const staged = await installer.stageFile((await packTestApplication("todo", { version: "2.0.0" })).bytes);
    expect(await installer.moveToPending(staged, root)).toBe(`${root}.new`);
    const swapped = await installer.swapIn(root);
    expect(swapped).toEqual({ hadPrevious: true });
    expect(await fs.readFile(path.join(root, "applications", "todo", "version.txt"), "utf8")).toBe("2.0.0");
    expect(await fs.readFile(path.join(`${root}.old`, "v"), "utf8")).toBe("old");
    await installer.finalizeSwap(root);
    await installer.discard(staged);
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
  });

  it("swaps back after a failure: the previous files stand again and no .new or .old is left", async () => {
    const root = installer.rootOfFile("todo");
    await writeTree(root, "old");
    const staged = await installer.stageFile((await packTestApplication("todo")).bytes);
    await installer.moveToPending(staged, root);
    const swapped = await installer.swapIn(root);
    await installer.swapBack(root, swapped);
    expect(await fs.readFile(path.join(root, "v"), "utf8")).toBe("old");
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
  });

  it("swaps back a first install to nothing, and discards a pending package that was never swapped", async () => {
    const root = installer.rootOfFile("todo");
    const staged = await installer.stageFile((await packTestApplication("todo")).bytes);
    await installer.moveToPending(staged, root);
    const swapped = await installer.swapIn(root);
    expect(swapped).toEqual({ hadPrevious: false });
    await installer.swapBack(root, swapped);
    expect(await fs.readdir(path.dirname(root))).toEqual([]);

    const second = await installer.stageFile((await packTestApplication("todo")).bytes);
    await installer.moveToPending(second, root);
    await installer.swapBack(root, null);
    expect(await fs.readdir(path.dirname(root))).toEqual([]);
  });
});
