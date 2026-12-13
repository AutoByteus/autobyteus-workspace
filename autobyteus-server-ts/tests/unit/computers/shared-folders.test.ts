/**
 * autobyteus-808 C-A, DS-001…DS-004, DS-018: the Shared folders list on real temporary folders and a real store, with a
 * scripted engine that says which folders its running virtual machine got. Covers AutoByteus-Shared (made, always
 * shared), adding with names, the limit and nesting, access, removal with its listeners, the folders the VM gets, how
 * an agent's and a kept computer's folders resolve (waiting, ambiguous, not listed), and an unreadable list.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hostFolderOf, type HostFolder } from "../../../src/computers/computer-folders.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";
import { SharedFolderRefusal, SharedFolders, MAX_ADDED_FOLDERS } from "../../../src/computers/shared-folders.js";
import { SharedFoldersStore } from "../../../src/computers/shared-folders-store.js";

let root = "";
let home = "";
let dataDir = "";
let applied: readonly HostFolder[] | null = null;
const make = (...parts: string[]) => {
  const dir = path.join(home, ...parts);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};
const listOf = () => new SharedFolders({
  store: new SharedFoldersStore(dataDir),
  engine: { applied: () => applied },
  places: { appDataDir: dataDir, testVault: null, home },
});
const refusalOf = async <T extends Error>(promise: Promise<unknown>, type: new (...args: never[]) => T) => {
  const error = await promise.then(() => null, (caught: unknown) => caught);
  expect(error).toBeInstanceOf(type);
  return error as T;
};
const sharedRoot = () => path.join(home, "AutoByteus-Shared");
const computers = () => path.join(dataDir, "computers");

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "shared-folders-")));
  home = path.join(root, "home", "ann");
  fs.mkdirSync(home, { recursive: true });
  dataDir = path.join(root, "home", "ann", ".autobyteus", "server-data");
  applied = null;
});
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

describe("the list (C-A)", () => {
  it("starts with AutoByteus-Shared, made in the home, Read; added folders are Read with their own name", async () => {
    const list = listOf();
    expect(await list.view()).toEqual({ sharedRoot: { path: sharedRoot(), writable: false, canBeWritable: true }, added: [], maxAdded: MAX_ADDED_FOLDERS });
    expect(fs.statSync(sharedRoot()).isDirectory()).toBe(true);
    const tax = make("Documents", "Tax 2025");
    expect(await list.add({ path: tax })).toEqual({ name: "Tax 2025", path: tax, writable: false, canBeWritable: true, missing: false, waiting: null });
    expect(await list.add({ path: make("Photos"), name: "Holiday pictures" })).toMatchObject({ name: "Holiday pictures" });
    expect(JSON.parse(fs.readFileSync(path.join(dataDir, "computer-lists", "shared-folders.json"), "utf8")).added.map((entry: { name: string }) => entry.name))
      .toEqual(["Tax 2025", "Holiday pictures"]);
  });

  it("refuses a never-shared folder with its reason, nesting with the folder it meets, and a taken or invalid name with a suggestion", async () => {
    const list = listOf();
    make(".ssh");
    const tax = make("Documents", "Tax");
    await list.add({ path: tax });
    const cases: Array<[Promise<unknown>, string, Record<string, unknown>]> = [
      [list.add({ path: path.join(home, ".ssh") }), "SHARED_FOLDER_REFUSED", { reason: "credentials" }],
      [list.add({ path: home }), "SHARED_FOLDER_REFUSED", { reason: "home" }],
      [list.add({ path: make("AutoByteus-Shared", "inside") }), "SHARED_FOLDER_REFUSED", { reason: "insideShared" }],
      [list.add({ path: make("Documents", "Tax", "2025") }), "SHARED_FOLDER_REFUSED", { reason: "insideAdded", entry: "Tax" }],
      [list.add({ path: path.join(home, "Documents") }), "SHARED_FOLDER_REFUSED", { reason: "containsAdded", entry: "Tax" }],
      [list.add({ path: tax, name: "Other" }), "SHARED_FOLDER_REFUSED", { reason: "listed", entry: "Tax" }],
      [list.add({ path: make("Work", "tax") }), "SHARED_FOLDER_NAME_TAKEN", { suggestedName: "tax 2" }],
      [list.add({ path: make("Work", "x"), name: "autobyteus shared" }), "SHARED_FOLDER_NAME_TAKEN", { suggestedName: "autobyteus shared 2" }],
      [list.add({ path: make("Work", "y"), name: "Q3/Q4 [final]" }), "SHARED_FOLDER_NAME_INVALID", { suggestedName: "Q3 Q4 final" }],
    ];
    for (const [promise, code, details] of cases) {
      const refusal = await refusalOf(promise, SharedFolderRefusal);
      expect(refusal.code).toBe(code);
      expect(refusal.details).toMatchObject(details);
    }
    expect((await list.view()).added.map((entry) => entry.name)).toEqual(["Tax"]);
  });

  it("holds at most 10 added folders, also when two adds race", async () => {
    const list = listOf();
    for (let index = 1; index < MAX_ADDED_FOLDERS; index += 1) await list.add({ path: make(`Folder ${index}`) });
    const racing = await Promise.allSettled([list.add({ path: make("Race A") }), list.add({ path: make("Race B") })]);
    expect(racing.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    const refused = racing.find((result) => result.status === "rejected") as PromiseRejectedResult;
    expect(refused.reason).toMatchObject({ code: "SHARED_FOLDER_LIMIT" });
    expect((await list.view()).added).toHaveLength(MAX_ADDED_FOLDERS);
  });

  it("sets access (Read, write only where allowed) and removes a folder, telling the listeners; the files stay", async () => {
    const list = listOf();
    const tax = make("Tax");
    await list.add({ path: tax });
    expect(await list.setAccess("Tax", true)).toMatchObject({ writable: true });
    expect(await list.setSharedRootAccess(true)).toMatchObject({ writable: true });
    const forgotten = vi.fn();
    const failing = vi.fn(() => { throw new Error("listener failed"); });
    list.onRemoved(failing);
    list.onRemoved(forgotten);
    await list.remove("Tax");
    expect(forgotten).toHaveBeenCalledWith("Tax");
    expect(fs.existsSync(tax)).toBe(true);
    expect((await refusalOf(list.remove("Tax"), SharedFolderRefusal)).code).toBe("SHARED_FOLDER_NOT_FOUND");
    expect((await refusalOf(list.setAccess("Tax", false), SharedFolderRefusal)).code).toBe("SHARED_FOLDER_NOT_FOUND");
  });

  it("a folder that is gone shows missing; the waiting state follows what the running VM got", async () => {
    const list = listOf();
    const tax = make("Tax");
    const gone = make("Gone");
    await list.add({ path: tax });
    await list.add({ path: gone });
    fs.rmSync(gone, { recursive: true });
    applied = [hostFolderOf(sharedRoot(), true)];
    expect((await list.view()).added.map((entry) => [entry.name, entry.missing, entry.waiting])).toEqual([["Tax", false, "add"], ["Gone", true, null]]);
    applied = [hostFolderOf(tax, true)];
    expect((await list.view()).added[0]!.waiting).toBe("access");
    applied = [hostFolderOf(tax, false)];
    expect((await list.view()).added[0]!.waiting).toBeNull();
  });

  it("an unreadable list file reads as the default list, and is kept until the list changes; a bad entry is left out", async () => {
    const file = path.join(dataDir, "computer-lists", "shared-folders.json");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "{ not json");
    const list = listOf();
    expect((await list.view()).added).toEqual([]);
    expect(fs.readFileSync(file, "utf8")).toBe("{ not json");
    const tax = make("Tax");
    fs.writeFileSync(file, JSON.stringify({ sharedRoot: { writable: true }, added: [{ name: "Tax", path: tax, writable: false }, { name: "bad/name", path: "x" }] }));
    expect(await list.view()).toMatchObject({ sharedRoot: { writable: true }, added: [{ name: "Tax" }] });
  });
});

describe("the folders the VM gets and how computers' folders resolve (DS-001, DS-002, DS-008)", () => {
  it("hostFolders: AutoByteus-Shared and the computers folder writable, each present added folder with its access", async () => {
    const list = listOf();
    const tax = make("Tax");
    const gone = make("Gone");
    await list.add({ path: tax });
    await list.add({ path: gone });
    await list.setAccess("Gone", true);
    fs.rmSync(gone, { recursive: true });
    expect(await list.hostFolders()).toEqual([
      { path: sharedRoot(), writable: true, mountPoint: `/host/w${sharedRoot()}` },
      { path: tax, writable: false, mountPoint: `/host/r${tax}` },
      { path: computers(), writable: true, mountPoint: `/host/w${computers()}` },
    ]);
    await list.setAccess("Tax", true);
    expect((await list.hostFolders())[1]).toEqual({ path: tax, writable: true, mountPoint: `/host/w${tax}` });
    await list.setAccess("Tax", false);
    expect((await list.hostFolders())[1]).toEqual({ path: tax, writable: false, mountPoint: `/host/r${tax}` });
  });

  it("an agent's {name}: an added folder, autobyteus-shared, or a folder directly in AutoByteus-Shared; ambiguous when both", async () => {
    const list = listOf();
    const tax = make("Documents", "Tax 2025");
    await list.add({ path: tax });
    await list.setSharedRootAccess(true);
    const articles = make("AutoByteus-Shared", "Articles");
    expect(await list.resolveForComputer([{ name: "tax 2025" }, { name: "autobyteus-shared" }, { name: "articles" }], null)).toEqual([
      { name: "tax-2025", vmPath: `/host/r${tax}`, writable: false },
      { name: "autobyteus-shared", vmPath: `/host/w${sharedRoot()}`, writable: true },
      { name: "articles", vmPath: `/host/w${articles}`, writable: true },
    ]);
    make("AutoByteus-Shared", "Tax 2025");
    const ambiguous = await refusalOf(list.resolveForComputer([{ name: "Tax 2025" }], null), ComputerRefusal);
    expect(ambiguous.code).toBe("COMPUTER_SHARED_FOLDER_AMBIGUOUS");
    expect(ambiguous.message).toContain("give {path, name} for the one you mean");
    const missing = await refusalOf(list.resolveForComputer([{ name: "Invoices" }], null), ComputerRefusal);
    expect(missing).toMatchObject({ code: "COMPUTER_SHARED_FOLDER_NOT_LISTED" });
    expect(missing.message).toBe("No shared folder is named 'Invoices'. Ask the user to add it in Settings → Extensions → Computer Engine → Shared folders.");
  });

  it("an agent's {path, name}: inside a listed folder at its VM path below it; pending while the running VM lacks it", async () => {
    const list = listOf();
    const tax = make("Documents", "Tax");
    const receipts = make("Documents", "Tax", "receipts");
    await list.add({ path: tax });
    expect(await list.resolveForComputer([{ path: receipts, name: "receipts" }], [hostFolderOf(tax, false)])).toEqual([
      { name: "receipts", vmPath: `/host/r${tax}/receipts`, writable: false },
    ]);
    const pending = await refusalOf(list.resolveForComputer([{ path: receipts, name: "receipts" }], [hostFolderOf(sharedRoot(), true)]), ComputerRefusal);
    expect(pending.code).toBe("COMPUTER_SHARED_FOLDER_PENDING");
    expect(pending.message).toContain("usable after the Computer Engine restarts");
    await list.setAccess("Tax", true);
    expect((await refusalOf(list.resolveForComputer([{ path: tax, name: "tax" }], [hostFolderOf(tax, false)]), ComputerRefusal)).code)
      .toBe("COMPUTER_SHARED_FOLDER_PENDING");
    expect((await refusalOf(list.resolveForComputer([{ path: make("Elsewhere"), name: "x" }], null), ComputerRefusal)).code)
      .toBe("COMPUTER_SHARED_FOLDER_NOT_LISTED");
  });

  it("a kept computer's names: listed and present ones with their access; gone, unlisted or waiting ones left out", async () => {
    const list = listOf();
    const tax = make("Tax");
    const gone = make("Gone");
    const fresh = make("Fresh");
    for (const folder of [tax, gone, fresh]) await list.add({ path: folder });
    fs.rmSync(gone, { recursive: true });
    const running = [hostFolderOf(sharedRoot(), true), hostFolderOf(tax, false)];
    expect(await list.resolveKept(["AutoByteus-Shared", "Tax", "Gone", "Fresh", "Removed"], running)).toEqual({
      folders: [
        { name: "autobyteus-shared", vmPath: `/host/w${sharedRoot()}`, writable: false },
        { name: "tax", vmPath: `/host/r${tax}`, writable: false },
      ],
      leftOut: ["Gone", "Fresh", "Removed"],
    });
    expect(await list.listedNames()).toEqual(["AutoByteus-Shared", "Tax", "Gone", "Fresh"]);
  });
});
