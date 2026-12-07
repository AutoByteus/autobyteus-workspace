/**
 * Install from the listing and from a file through the command service (design-spec SP-2, SP-3, SP-5, LS-1): what it
 * stages, in which order it takes busy, what a refusal or a failed transition leaves behind, and that only it runs the
 * catalog transition. Real archives and a real installer on a temp data folder; the registry, the bundle validation and
 * the transition are doubles that record what the service asks of them.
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
  finalizeAfterCommit?: (value: unknown, committed: { goneApplicationIds: readonly string[] }) => Promise<void>;
  rollbackSource: (value: unknown, cause: unknown) => Promise<void>;
};

let dataDir: string;
let records: Map<string, ApplicationPackageRecord>;
let roots: string[];
let transitions: { kind: string; packageId: string }[];
let failTransition: Error | null;
let validate: (root: string, packageId: string) => Promise<void>;
let beforeCommit: (() => Promise<void>) | null;

const buildService = (fetchUrl: typeof fetch = async () => new Response("no", { status: 404 })) => {
  const installer = new ApplicationPackageArchiveInstaller({ dataDir, fetchUrl });
  const upsert = (record: ApplicationPackageRecord) => {
    const existing = records.get(record.packageId);
    records.set(record.packageId, existing ? { ...record, createdAt: existing.createdAt } : record);
    return record;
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
    findRegistryEntryById: vi.fn(async (packageId: string) => records.has(packageId)
      ? { packageId, packageRootPath: records.get(packageId)!.rootPath, sourceKind: records.get(packageId)!.sourceKind, managedInstallPath: records.get(packageId)!.rootPath, isPlatformOwned: false, isRemovable: true }
      : null),
    listAdditionalRootPaths: vi.fn(() => roots),
  };
  const catalogTransition = {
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
      await mutation.finalizeAfterCommit?.(value, { goneApplicationIds: [] });
      return value;
    }),
  };
  const provider = { validatePackageRoot: vi.fn((root: string, packageId: string) => validate(root, packageId)) };
  const notifyChanged = vi.fn();
  const service = new ApplicationPackageCommandService({ registry, provider, catalogTransition, installer, definitionChanges: { notifyChanged }, linkTrust: { forgetApplications: vi.fn() } } as never);
  return { service, installer, registry, catalogTransition, provider, notifyChanged };
};

const stagingDirs = async () => fs.readdir(path.join(dataDir, "application-packages", ".staging")).catch(() => [] as string[]);
const versionOf = async (root: string, id: string) => fs.readFile(path.join(root, "applications", id, "version.txt"), "utf8");
const entryOf = (bytes: Buffer, overrides: Partial<ApplicationListingEntry> = {}): ApplicationListingEntry => ({
  id: "acme/todo", name: "Todo", description: "x", publisher: "Acme", version: "1.0.0", icon: "data:image/png;base64,AA==",
  translations: null, requires: {}, packageUrl: "https://acme.test/todo.tar.gz", sha256: sha256Of(bytes), ...overrides,
});
const web = (url: string, bytes: Buffer): typeof fetch => async (input) =>
  String(input) === url ? new Response(new Uint8Array(bytes)) : new Response("missing", { status: 404 });

beforeEach(async () => {
  dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-package-commands-"));
  records = new Map(); roots = []; transitions = []; failTransition = null; beforeCommit = null;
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

describe("install from a file (order of the design's steps 1–7)", () => {
  it("installs an application from the bytes under application-file:<id>, naming the application and the file", async () => {
    const { bytes } = await packTestApplication("todo", { name: "Todo List", version: "0.3.0" });
    const { service, installer, provider } = buildService();
    const result = await service.installPackageFile({ bytes, fileName: "todo-0.3.0.tar.gz", replace: false });
    const root = installer.rootOfFile("todo");
    expect(result).toEqual({ packageId: "application-file:todo", applicationName: "Todo List", replaced: false });
    expect(provider.validatePackageRoot).toHaveBeenCalledWith(`${root}.new`, "application-file:todo");
    expect(transitions).toEqual([{ kind: "import", packageId: "application-file:todo" }]);
    expect(records.get("application-file:todo")).toMatchObject({ sourceKind: "FILE", fileName: "todo-0.3.0.tar.gz", rootPath: root });
    expect(await versionOf(root, "todo")).toBe("0.3.0");
    expect(await stagingDirs()).toEqual([]);
  });

  it("answers APPLICATION_ALREADY_INSTALLED for a second file and leaves no staging folder and no <root>.new; replace=true updates", async () => {
    const first = (await packTestApplication("todo", { name: "Todo List", version: "0.3.0" })).bytes;
    const second = (await packTestApplication("todo", { name: "Todo List", version: "0.4.0" })).bytes;
    const { service, installer } = buildService();
    await service.installPackageFile({ bytes: first, fileName: "todo-0.3.0.tar.gz", replace: false });
    await expect(service.installPackageFile({ bytes: second, fileName: "todo-0.4.0.tar.gz", replace: false }))
      .rejects.toMatchObject({ code: "APPLICATION_ALREADY_INSTALLED", applicationName: "Todo List" });
    const root = installer.rootOfFile("todo");
    expect(await stagingDirs()).toEqual([]);
    expect(await fs.readdir(path.dirname(root))).toEqual(["todo"]);
    expect(await versionOf(root, "todo")).toBe("0.3.0");
    expect(service.isBusy("application-file:todo")).toBe(false);

    const replaced = await service.installPackageFile({ bytes: second, fileName: "todo-0.4.0.tar.gz", replace: true });
    expect(replaced).toEqual({ packageId: "application-file:todo", applicationName: "Todo List", replaced: true });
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
    const first = service.installPackageFile({ bytes, fileName: "a.tar.gz", replace: false });
    await vi.waitFor(() => expect(service.isBusy("application-file:todo")).toBe(true));
    await expect(service.installPackageFile({ bytes, fileName: "b.tar.gz", replace: true })).rejects.toMatchObject({ code: "APPLICATION_BUSY" });
    expect(await stagingDirs()).toHaveLength(1); // only the first install's own staging
    release();
    await first;
    expect(await stagingDirs()).toEqual([]);
  });

  it("two files of different applications at once do not collide", async () => {
    const todo = (await packTestApplication("todo")).bytes;
    const notes = (await packTestApplication("notes")).bytes;
    const { service } = buildService();
    const results = await Promise.all([
      service.installPackageFile({ bytes: todo, fileName: "todo.tar.gz", replace: false }),
      service.installPackageFile({ bytes: notes, fileName: "notes.tar.gz", replace: false }),
    ]);
    expect(results.map((result) => result.packageId).sort()).toEqual(["application-file:notes", "application-file:todo"]);
    expect(await stagingDirs()).toEqual([]);
  });

  it("refuses an unusable file before anything is taken: no busy, no record, no folder", async () => {
    const { service, catalogTransition } = buildService();
    const two = (await packTestPackageFile({ files: { "applications/a/application.json": "{}", "applications/b/application.json": "{}" } })).bytes;
    await expect(service.installPackageFile({ bytes: two, fileName: "x.tar.gz", replace: false })).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
    await expect(service.installPackageFile({ bytes: (await packTestApplication("todo")).bytes, fileName: "  ", replace: false })).rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED" });
    expect(catalogTransition.runPackageTransition).not.toHaveBeenCalled();
    expect(records.size).toBe(0);
    expect(await stagingDirs()).toEqual([]);
  });

  it("removes <root>.new and staging when the bundle validation refuses the package", async () => {
    validate = async () => { throw new Error("backend/bundle.json is missing"); };
    const { service, installer } = buildService();
    await expect(service.installPackageFile({ bytes: (await packTestApplication("todo")).bytes, fileName: "t.tar.gz", replace: false }))
      .rejects.toMatchObject({ code: "APPLICATION_PACKAGE_REFUSED", message: expect.stringContaining("bundle.json is missing") });
    await expect(fs.stat(`${installer.rootOfFile("todo")}.new`)).rejects.toThrow();
    expect(await stagingDirs()).toEqual([]);
    expect(records.size).toBe(0);
  });

  it("keeps only the base name of the file it records", async () => {
    const { service } = buildService();
    await service.installPackageFile({ bytes: (await packTestApplication("todo")).bytes, fileName: "C:/Users/me/../me/todo.tar.gz", replace: false });
    expect(records.get("application-file:todo")).toMatchObject({ fileName: "todo.tar.gz" });
  });
});
