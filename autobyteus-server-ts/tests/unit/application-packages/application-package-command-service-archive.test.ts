/**
 * Install from the listing, and from one path on the node, through the command service: what it
 * stages, in which order it takes busy, what a refusal or a failed transition leaves behind, and that only it runs the
 * catalog transition. A package file is asked about before it is read. Real archives, files and folders and a real
 * installer on a temp data folder; the registry, the bundle validation and the transition are doubles that record what
 * the service asks of them.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationPackageArchiveInstaller } from "../../../src/application-packages/installers/application-package-archive-installer.js";
import type { ApplicationListingEntry } from "../../../src/application-packages/listing/application-listing-entry.js";
import { ApplicationPackageCommandService } from "../../../src/application-packages/services/application-package-command-service.js";
import type { ApplicationPackageRecord } from "../../../src/application-packages/types.js";
import { packTestApplication, packTestPackageFile, sha256Of } from "../../helpers/application-package-archive.js";

type Mutation = {
  kind: string; packageId: string;
  applyBeforeStage: () => Promise<unknown>;
  finalizeAfterCommit?: (value: unknown) => Promise<void>;
  rollbackSource: (value: unknown, cause: unknown) => Promise<void>;
};

let dataDir: string;
let records: Map<string, ApplicationPackageRecord>;
let roots: string[];
let transitions: { kind: string; packageId: string }[];
let failTransition: Error | null;
let validate: (root: string, packageId: string) => Promise<void>;
let beforeCommit: (() => Promise<void>) | null;
/** The installed package whose folder someone installs again. */
let installedFolder: { packageId: string; displayName: string; packageRootPath: string; isPlatformOwned: boolean } | null;

const buildService = (fetchUrl: typeof fetch = async () => new Response("no", { status: 404 })) => {
  const installer = new ApplicationPackageArchiveInstaller({ dataDir, fetchUrl });
  const upsert = (record: ApplicationPackageRecord) => {
    const existing = records.get(record.packageId);
    records.set(record.packageId, existing ? { ...record, createdAt: existing.createdAt } : record);
  };
  const registry = {
    findPackageRecord: vi.fn(async (packageId: string) => records.get(packageId) ?? null),
    addAdditionalRootPath: vi.fn((root: string) => { roots.push(root); }),
    removeAdditionalRootPath: vi.fn((root: string) => { roots = roots.filter((value) => value !== root); }),
    upsertListingPackage: vi.fn(async (input: { listingId: string; rootPath: string; name: string; version: string }) => upsert({
      packageId: `application-listing:${input.listingId}`, sourceKind: "LISTING", createdAt: "t0", updatedAt: "t1", ...input,
    })),
    upsertFilePackage: vi.fn(async (input: { applicationId: string; rootPath: string; fileName: string }) => upsert({
      packageId: `application-file:${input.applicationId}`, sourceKind: "FILE", createdAt: "t0", updatedAt: "t1",
      rootPath: input.rootPath, fileName: input.fileName,
    })),
    restorePackageRecord: vi.fn(async (record: ApplicationPackageRecord) => { records.set(record.packageId, record); }),
    removePackageRecord: vi.fn(async (packageId: string) => { records.delete(packageId); }),
    listApplicationPackages: vi.fn(async () => []),
    findRegistryEntryById: vi.fn(async (packageId: string) => installedFolder?.packageId === packageId ? installedFolder : records.has(packageId)
      ? { packageId, packageRootPath: records.get(packageId)!.rootPath, sourceKind: records.get(packageId)!.sourceKind, managedInstallPath: records.get(packageId)!.rootPath, isPlatformOwned: false, isRemovable: true }
      : null),
    findRegistryEntryByRootPath: vi.fn(async (rootPath: string) => installedFolder?.packageRootPath === rootPath ? installedFolder : null),
    listAdditionalRootPaths: vi.fn(() => roots),
    getBuiltInRootPath: () => path.join(dataDir, "built-in"),
    getBundledSourceRootPath: () => path.join(dataDir, "bundled"),
    upsertLinkedLocalPackage: vi.fn(async (rootPath: string) => { roots.push(`linked:${rootPath}`); }),
  };
  const catalogTransition = {
    packageProblem: vi.fn(async () => null),
    runPackageTransition: vi.fn(async (mutation: Mutation) => {
      transitions.push({ kind: mutation.kind, packageId: mutation.packageId });
      let value: unknown;
      try {
        value = await mutation.applyBeforeStage();
        await beforeCommit?.();
        if (failTransition) throw failTransition;
      } catch (cause) {
        await mutation.rollbackSource(value, cause);
        throw cause;
      }
      await mutation.finalizeAfterCommit?.(value);
      return value;
    }),
  };
  const provider = { validatePackageRoot: vi.fn((root: string, packageId: string) => validate(root, packageId)) };
  const notifyChanged = vi.fn();
  const service = new ApplicationPackageCommandService({ registry, provider, catalogTransition, installer, definitionChanges: { notifyChanged } } as never);
  return { service, installer, registry, catalogTransition, provider, notifyChanged };
};

/** A package file as someone puts it on the node's machine. */
const fileAt = async (bytes: Buffer, name: string) => {
  const file = path.join(await fs.mkdtemp(path.join(dataDir, "incoming-")), name);
  await fs.writeFile(file, bytes);
  return file;
};
const importPath = (service: ApplicationPackageCommandService, source: string, answers: { acceptUncheckedFile?: boolean; replace?: boolean } = {}) =>
  service.importApplicationPackage({ source, ...answers });
/** The owner has agreed to the unchecked file; `replace` when they also agreed to replace. */
const installFile = async (service: ApplicationPackageCommandService, bytes: Buffer, name: string, replace = false) =>
  importPath(service, await fileAt(bytes, name), { acceptUncheckedFile: true, replace });
const stagingDirs = async () => fs.readdir(path.join(dataDir, "application-packages", ".staging")).catch(() => [] as string[]);
const versionOf = async (root: string, id: string) => fs.readFile(path.join(root, "applications", id, "version.txt"), "utf8");
const entryOf = (bytes: Buffer, overrides: Partial<ApplicationListingEntry> = {}): ApplicationListingEntry => ({
  id: "acme/todo", name: "Todo", description: "x", publisher: "Acme", version: "1.0.0", icon: "data:image/png;base64,AA==",
  translations: null, minimumAutoByteus: null, requires: {}, packageUrl: "https://acme.test/todo.tar.gz", sha256: sha256Of(bytes), ...overrides,
});
const web = (url: string, bytes: Buffer): typeof fetch => async (input) =>
  String(input) === url ? new Response(new Uint8Array(bytes)) : new Response("missing", { status: 404 });

beforeEach(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-package-commands-"));
  records = new Map(); roots = []; transitions = []; failTransition = null; beforeCommit = null; installedFolder = null;
  validate = async () => undefined;
});
afterEach(async () => { await fs.rm(dataDir, { recursive: true, force: true }); });

describe("install from the listing", () => {
  it("stages the entry's package, validates it as the stable package ID, and commits it as an import", async () => {
    const { bytes } = await packTestApplication("todo", { version: "1.0.0" });
    const { service, provider, notifyChanged, installer } = buildService(web("https://acme.test/todo.tar.gz", bytes));
    await service.installListedPackage(entryOf(bytes));
    const root = installer.rootOfListing("acme/todo");
    expect(provider.validatePackageRoot).toHaveBeenCalledWith(`${root}.new`, "application-listing:acme/todo");
    expect(transitions).toEqual([{ kind: "import", packageId: "application-listing:acme/todo" }]);
    expect(roots).toEqual([root]);
    expect(records.get("application-listing:acme/todo")).toMatchObject({ sourceKind: "LISTING", listingId: "acme/todo", name: "Todo", version: "1.0.0", rootPath: root });
    expect(await versionOf(root, "todo")).toBe("1.0.0");
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
    expect(await stagingDirs()).toEqual([]);
    expect(notifyChanged).toHaveBeenCalledTimes(1);
    expect(service.isBusy("application-listing:acme/todo")).toBe(false);
  });

  it("takes busy before the download: a second action on the same entry is refused while the first downloads", async () => {
    const { bytes } = await packTestApplication("todo");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const slow: typeof fetch = async () => { await gate; return new Response(new Uint8Array(bytes)); };
    const { service } = buildService(slow);
    const first = service.installListedPackage(entryOf(bytes));
    await vi.waitFor(() => expect(service.isBusy("application-listing:acme/todo")).toBe(true));
    await expect(service.installListedPackage(entryOf(bytes))).rejects.toMatchObject({ code: "APPLICATION_BUSY" });
    release();
    await first;
    expect(service.isBusy("application-listing:acme/todo")).toBe(false);
  });

  it("refuses Remove and Reload of a package while an action on it runs, and removes the folder AutoByteus owns after a committed Remove", async () => {
    const { bytes } = await packTestApplication("todo");
    const { service, installer } = buildService(web("https://acme.test/todo.tar.gz", bytes));
    await service.installListedPackage(entryOf(bytes));
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    beforeCommit = () => gate;
    const reloading = service.reloadApplicationPackage("application-listing:acme/todo");
    await vi.waitFor(() => expect(service.isBusy("application-listing:acme/todo")).toBe(true));
    await expect(service.removeApplicationPackage("application-listing:acme/todo")).rejects.toMatchObject({ code: "APPLICATION_BUSY" });
    await expect(service.reloadApplicationPackage("application-listing:acme/todo")).rejects.toMatchObject({ code: "APPLICATION_BUSY" });
    release();
    await reloading;
    beforeCommit = null;
    await service.removeApplicationPackage("application-listing:acme/todo");
    expect(records.size).toBe(0);
    expect(roots).toEqual([]);
    await expect(fs.stat(installer.rootOfListing("acme/todo"))).rejects.toThrow();
  });

  it("refuses an application that is already installed, and installs nothing on a failed check", async () => {
    const { bytes } = await packTestApplication("todo");
    const { service, installer } = buildService(web("https://acme.test/todo.tar.gz", bytes));
    await service.installListedPackage(entryOf(bytes));
    await expect(service.installListedPackage(entryOf(bytes))).rejects.toMatchObject({ code: "APPLICATION_ALREADY_INSTALLED" });

    const second = buildService(web("https://acme.test/todo.tar.gz", bytes));
    await expect(second.service.installListedPackage(entryOf(bytes, { id: "acme/notes", sha256: "1".repeat(64) }))).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
    expect(records.has("application-listing:acme/notes")).toBe(false);
    await expect(fs.stat(installer.rootOfListing("acme/notes"))).rejects.toThrow();
    expect(await stagingDirs()).toEqual([]);
  });

  it("refuses a package the bundle validation refuses, removing <root>.new, and never runs the transition", async () => {
    const { bytes } = await packTestApplication("todo");
    validate = async () => { throw new Error("Application bundle is invalid: ui.entryHtml missing"); };
    const { service, installer, catalogTransition } = buildService(web("https://acme.test/todo.tar.gz", bytes));
    await expect(service.installListedPackage(entryOf(bytes))).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining("ui.entryHtml missing") });
    expect(catalogTransition.runPackageTransition).not.toHaveBeenCalled();
    const root = installer.rootOfListing("acme/todo");
    await expect(fs.stat(`${root}.new`)).rejects.toThrow();
    expect(await stagingDirs()).toEqual([]);
    expect(service.isBusy("application-listing:acme/todo")).toBe(false);
  });

  it("puts everything back when the transition fails on an install: no root, no setting, no record, no folder", async () => {
    const { bytes } = await packTestApplication("todo");
    failTransition = new Error("readiness failed");
    const { service, installer } = buildService(web("https://acme.test/todo.tar.gz", bytes));
    await expect(service.installListedPackage(entryOf(bytes))).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: "readiness failed" });
    expect(roots).toEqual([]);
    expect(records.size).toBe(0);
    await expect(fs.stat(installer.rootOfListing("acme/todo"))).rejects.toThrow();
    expect(await fs.readdir(path.dirname(installer.rootOfListing("acme/todo")))).toEqual([]);
  });
});

describe("update from the listing", () => {
  const installV1 = async (service: ReturnType<typeof buildService>["service"], v1: Buffer) => service.installListedPackage(entryOf(v1));

  it("replaces the files under the same package ID and root, records the new version, and drops the previous files", async () => {
    const v1 = (await packTestApplication("todo", { version: "1.0.0" })).bytes;
    const v2 = (await packTestApplication("todo", { version: "1.1.0" })).bytes;
    const files = new Map([["https://acme.test/todo.tar.gz", v1], ["https://acme.test/todo-1.1.0.tar.gz", v2]]);
    const fetchUrl: typeof fetch = async (input) => files.has(String(input)) ? new Response(new Uint8Array(files.get(String(input))!)) : new Response("x", { status: 404 });
    const { service, installer } = buildService(fetchUrl);
    await installV1(service, v1);
    await service.updateListedPackage(entryOf(v2, { version: "1.1.0", packageUrl: "https://acme.test/todo-1.1.0.tar.gz" }));
    const root = installer.rootOfListing("acme/todo");
    expect(transitions).toEqual([{ kind: "import", packageId: "application-listing:acme/todo" }, { kind: "update", packageId: "application-listing:acme/todo" }]);
    expect(roots).toEqual([root]);
    expect(records.get("application-listing:acme/todo")).toMatchObject({ version: "1.1.0", createdAt: "t0" });
    expect(await versionOf(root, "todo")).toBe("1.1.0");
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
  });

  it("keeps the previous version, record and files when the update's transition fails", async () => {
    const v1 = (await packTestApplication("todo", { version: "1.0.0" })).bytes;
    const v2 = (await packTestApplication("todo", { version: "1.1.0" })).bytes;
    const fetchUrl: typeof fetch = async (input) => new Response(new Uint8Array(String(input).includes("1.1.0") ? v2 : v1));
    const { service, installer } = buildService(fetchUrl);
    await installV1(service, v1);
    failTransition = new Error("the new version does not start");
    await expect(service.updateListedPackage(entryOf(v2, { version: "1.1.0", packageUrl: "https://acme.test/todo-1.1.0.tar.gz" })))
      .rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: "the new version does not start" });
    const root = installer.rootOfListing("acme/todo");
    expect(records.get("application-listing:acme/todo")).toMatchObject({ version: "1.0.0" });
    expect(await versionOf(root, "todo")).toBe("1.0.0");
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
    expect(roots).toEqual([root]);
  });

  it("takes busy for an Update too: a second Update, and an Install, of the same entry are refused while the first downloads (AR-006)", async () => {
    const v1 = (await packTestApplication("todo", { version: "1.0.0" })).bytes;
    const v2 = (await packTestApplication("todo", { version: "1.1.0" })).bytes;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const fetchUrl: typeof fetch = async (input) => {
      if (!String(input).includes("1.1.0")) return new Response(new Uint8Array(v1));
      await gate;
      return new Response(new Uint8Array(v2));
    };
    const { service } = buildService(fetchUrl);
    await installV1(service, v1);
    const update = entryOf(v2, { version: "1.1.0", packageUrl: "https://acme.test/todo-1.1.0.tar.gz" });
    const first = service.updateListedPackage(update);
    await vi.waitFor(() => expect(service.isBusy("application-listing:acme/todo")).toBe(true));
    await expect(service.updateListedPackage(update)).rejects.toMatchObject({ code: "APPLICATION_BUSY" });
    await expect(service.installListedPackage(update)).rejects.toMatchObject({ code: "APPLICATION_BUSY" });
    release();
    await first;
    expect(service.isBusy("application-listing:acme/todo")).toBe(false);
    expect(records.get("application-listing:acme/todo")).toMatchObject({ version: "1.1.0" });
  });

  it("refuses an update of an application that is not installed from the listing", async () => {
    const { bytes } = await packTestApplication("todo");
    const { service } = buildService(web("https://acme.test/todo.tar.gz", bytes));
    await expect(service.updateListedPackage(entryOf(bytes))).rejects.toMatchObject({ code: "APPLICATION_NOT_INSTALLED" });
  });
});

describe("install from a file on the node", () => {
  it("asks about a package file it has not checked before reading it, and installs nothing", async () => {
    const source = await fileAt((await packTestApplication("todo")).bytes, "todo-0.3.0.tar.gz");
    const { service, installer, catalogTransition } = buildService();
    const stage = vi.spyOn(installer, "stageFile");
    const read = vi.spyOn(fs, "readFile");
    await expect(importPath(service, source)).rejects.toMatchObject({
      code: "APPLICATION_FILE_NOT_CHECKED",
      message: "todo-0.3.0.tar.gz is not from the list, so AutoByteus has not checked it. Install it only if you trust who sent it.",
      application: null,
    });
    // `replace` alone is not the consent.
    await expect(importPath(service, source, { replace: true })).rejects.toMatchObject({ code: "APPLICATION_FILE_NOT_CHECKED" });
    expect(read).not.toHaveBeenCalled();
    expect(stage).not.toHaveBeenCalled();
    expect(catalogTransition.runPackageTransition).not.toHaveBeenCalled();
    expect(records.size).toBe(0);
    read.mockRestore();
  });

  it("refuses a path that cannot be installed without asking about it", async () => {
    const { service } = buildService();
    await expect(importPath(service, path.join(dataDir, "nothing.tar.gz"))).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
    await expect(importPath(service, await fileAt(Buffer.from("x"), "todo.zip"))).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
  });

  it("installs under application-file:<id> once the owner agreed, records the file's name and leaves the original", async () => {
    const { bytes } = await packTestApplication("todo", { name: "Todo List", version: "0.3.0" });
    const source = await fileAt(bytes, "todo-0.3.0.tar.gz");
    const { service, installer, provider, registry } = buildService();
    await expect(importPath(service, `  ${source}  `, { acceptUncheckedFile: true })).resolves.toEqual([]);
    const root = installer.rootOfFile("todo");
    expect(registry.listApplicationPackages).toHaveBeenCalledTimes(1);
    expect(provider.validatePackageRoot).toHaveBeenCalledWith(`${root}.new`, "application-file:todo");
    expect(transitions).toEqual([{ kind: "import", packageId: "application-file:todo" }]);
    expect(records.get("application-file:todo")).toMatchObject({ sourceKind: "FILE", fileName: "todo-0.3.0.tar.gz", rootPath: root });
    expect(await versionOf(root, "todo")).toBe("0.3.0");
    expect(await stagingDirs()).toEqual([]);
    expect(await fs.readFile(source)).toEqual(bytes);
  });

  it("installs a .tgz file as well", async () => {
    const { service } = buildService();
    await installFile(service, (await packTestApplication("todo")).bytes, "todo.tgz");
    expect(records.get("application-file:todo")).toMatchObject({ fileName: "todo.tgz" });
  });

  it("answers APPLICATION_ALREADY_INSTALLED for a second file, naming what it would replace, and leaves no staging folder and no <root>.new; replace updates", async () => {
    const first = (await packTestApplication("todo", { name: "Todo List", version: "0.3.0" })).bytes;
    const second = (await packTestApplication("todo", { name: "Todo List", version: "0.4.0" })).bytes;
    const { service, installer } = buildService();
    await installFile(service, first, "todo-0.3.0.tar.gz");
    await expect(installFile(service, second, "todo-0.4.0.tar.gz")).rejects.toMatchObject({
      code: "APPLICATION_ALREADY_INSTALLED",
      message: "Todo List is already installed from a file.",
      application: { packageId: "application-file:todo", name: "Todo List" },
    });
    const root = installer.rootOfFile("todo");
    expect(await stagingDirs()).toEqual([]);
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
    expect(await versionOf(root, "todo")).toBe("0.3.0");
    expect(service.isBusy("application-file:todo")).toBe(false);

    await installFile(service, second, "todo-0.4.0.tar.gz", true);
    expect(transitions.at(-1)).toEqual({ kind: "update", packageId: "application-file:todo" });
    expect(records.get("application-file:todo")).toMatchObject({ fileName: "todo-0.4.0.tar.gz", createdAt: "t0" });
    expect(await versionOf(root, "todo")).toBe("0.4.0");
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
  });

  it("refuses with APPLICATION_BUSY once the application id is known, discarding the staging folder", async () => {
    const bytes = (await packTestApplication("todo")).bytes;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    beforeCommit = () => gate;
    const { service } = buildService();
    const first = installFile(service, bytes, "a.tar.gz");
    await vi.waitFor(() => expect(service.isBusy("application-file:todo")).toBe(true));
    await expect(installFile(service, bytes, "b.tar.gz", true)).rejects.toMatchObject({ code: "APPLICATION_BUSY" });
    expect(await stagingDirs()).toHaveLength(1); // only the first install's own staging
    release();
    await first;
    expect(await stagingDirs()).toEqual([]);
  });

  it("two files of different applications at once do not collide", async () => {
    const todo = (await packTestApplication("todo")).bytes;
    const notes = (await packTestApplication("notes")).bytes;
    const { service } = buildService();
    await Promise.all([installFile(service, todo, "todo.tar.gz"), installFile(service, notes, "notes.tar.gz")]);
    expect([...records.keys()].sort()).toEqual(["application-file:notes", "application-file:todo"]);
    expect(await stagingDirs()).toEqual([]);
  });

  it("refuses an unusable file before anything is taken: no busy, no record, no folder", async () => {
    const { service, catalogTransition } = buildService();
    const two = (await packTestPackageFile({ files: { "applications/a/application.json": "{}", "applications/b/application.json": "{}" } })).bytes;
    await expect(installFile(service, two, "x.tar.gz")).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
    await expect(installFile(service, Buffer.from("not an archive"), "y.tar.gz")).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
    expect(catalogTransition.runPackageTransition).not.toHaveBeenCalled();
    expect(records.size).toBe(0);
    expect(await stagingDirs()).toEqual([]);
  });

  it("removes <root>.new and staging when the bundle validation refuses the package", async () => {
    validate = async () => { throw new Error("backend/bundle.json is missing"); };
    const { service, installer } = buildService();
    await expect(installFile(service, (await packTestApplication("todo")).bytes, "t.tar.gz"))
      .rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining("bundle.json is missing") });
    await expect(fs.stat(`${installer.rootOfFile("todo")}.new`)).rejects.toThrow();
    expect(await stagingDirs()).toEqual([]);
    expect(records.size).toBe(0);
  });
});

describe("install from a folder path", () => {
  const packageFolder = async () => {
    const folder = await fs.mkdtemp(path.join(dataDir, "folder-"));
    await fs.mkdir(path.join(folder, "applications"));
    return folder;
  };
  const installedAt = (packageRootPath: string) => ({
    packageId: `application-local:${encodeURIComponent(packageRootPath)}`, displayName: path.basename(packageRootPath), packageRootPath, isPlatformOwned: false,
  });

  it("asks before it replaces a folder that is already installed, and changes nothing", async () => {
    const folder = await packageFolder();
    installedFolder = installedAt(folder);
    const { service, registry } = buildService();
    await expect(importPath(service, folder)).rejects.toMatchObject({
      code: "APPLICATION_ALREADY_INSTALLED",
      message: `${installedFolder.displayName} is already installed.`,
      application: { packageId: installedFolder.packageId, name: installedFolder.displayName },
    });
    expect(transitions).toEqual([]);
    expect(registry.removeAdditionalRootPath).not.toHaveBeenCalled();
    expect(registry.removePackageRecord).not.toHaveBeenCalled();
  });

  it("replaces an installed folder by taking its package from the folder again", async () => {
    const folder = await packageFolder();
    installedFolder = installedAt(folder);
    const { service, registry } = buildService();
    await importPath(service, folder, { replace: true });
    expect(transitions).toEqual([{ kind: "reload", packageId: installedFolder.packageId }]);
    expect(registry.addAdditionalRootPath).not.toHaveBeenCalled();
  });

  it("recovers a blocked application when it replaces the folder, as Reload does", async () => {
    const folder = await packageFolder();
    installedFolder = installedAt(folder);
    const { service, catalogTransition } = buildService();
    await importPath(service, folder, { replace: true });
    expect(catalogTransition.runPackageTransition.mock.calls[0]![0]).toMatchObject({ recoverPreviouslyInactive: true });
  });

  it("reloads for the application tool the package that keeps the folder, under that package's ID", async () => {
    const folder = await packageFolder();
    installedFolder = { ...installedAt(folder), packageId: "application-file:todo" };
    const { service, registry } = buildService();
    await expect(service.installOrReloadFolder(folder)).resolves.toEqual({ done: "reloaded", problem: null });
    expect(transitions).toEqual([{ kind: "reload", packageId: "application-file:todo" }]);
    expect(registry.addAdditionalRootPath).not.toHaveBeenCalled();
  });

  it("refuses the application tool AutoByteus's own package folder, with nothing reloaded", async () => {
    const folder = path.join(dataDir, "built-in");
    await fs.mkdir(path.join(folder, "applications"), { recursive: true });
    installedFolder = { ...installedAt(folder), packageId: "built-in", isPlatformOwned: true };
    const { service } = buildService();
    await expect(service.installOrReloadFolder(folder)).rejects.toThrow("already the built-in application package root");
    expect(transitions).toEqual([]);
  });

  it("refuses an installed folder whose application is broken, with nothing replaced", async () => {
    const folder = await packageFolder();
    installedFolder = installedAt(folder);
    validate = async () => { throw new Error("The manifest is broken."); };
    const { service } = buildService();
    await expect(importPath(service, folder, { replace: true })).rejects.toThrow("The manifest is broken.");
    expect(transitions).toEqual([]);
  });

  it("rolls back only what the install added: a folder that is in the settings already stays there", async () => {
    const folder = await packageFolder();
    const { service, registry } = buildService();
    registry.addAdditionalRootPath.mockImplementationOnce(() => { throw new Error("Application package already exists."); });
    await expect(importPath(service, folder)).rejects.toThrow("Application package already exists.");
    expect(registry.removeAdditionalRootPath).not.toHaveBeenCalled();
    expect(registry.removePackageRecord).not.toHaveBeenCalled();
  });

  it("links the folder where it is, whatever the two answers say, and copies nothing", async () => {
    const folder = await fs.mkdtemp(path.join(dataDir, "folder-"));
    await fs.mkdir(path.join(folder, "applications"));
    const { service, registry, installer } = buildService();
    const stage = vi.spyOn(installer, "stageFile");
    await importPath(service, folder, { replace: true });
    expect(registry.addAdditionalRootPath).toHaveBeenCalledWith(folder);
    expect(registry.upsertLinkedLocalPackage).toHaveBeenCalledWith(folder);
    expect(transitions).toEqual([{ kind: "import", packageId: `application-local:${encodeURIComponent(folder)}` }]);
    expect(stage).not.toHaveBeenCalled();
  });

  it("refuses a folder without applications/, saying it is not an application package", async () => {
    const folder = await fs.mkdtemp(path.join(dataDir, "plain-"));
    const { service, catalogTransition } = buildService();
    await expect(importPath(service, folder)).rejects.toThrow(`${folder} is not an application package: it has no 'applications' folder.`);
    expect(catalogTransition.runPackageTransition).not.toHaveBeenCalled();
  });
});
