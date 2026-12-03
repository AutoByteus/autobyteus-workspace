import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationPackageRegistryStore } from "../../../src/application-packages/stores/application-package-registry-store.js";

describe("ApplicationPackageRegistryStore (design-spec C-3)", () => {
  let dataDir: string;
  let store: ApplicationPackageRegistryStore;
  beforeEach(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "application-package-registry-"));
    store = new ApplicationPackageRegistryStore({ getAppDataDir: () => dataDir });
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(dataDir, { recursive: true, force: true }).catch(() => undefined);
  });

  const writeRows = async (rows: unknown[]) => {
    await fs.mkdir(path.dirname(store.getRegistryPath()), { recursive: true });
    await fs.writeFile(store.getRegistryPath(), JSON.stringify(rows));
  };
  const readRows = async () => JSON.parse(await fs.readFile(store.getRegistryPath(), "utf8")) as Record<string, unknown>[];

  it("persists a folder, a listing and a file record with their contract fields only", async () => {
    const local = await store.upsertLinkedLocalPackageRecord("/tmp/local-application-package");
    expect(local.packageId).toBe(`application-local:${encodeURIComponent("/tmp/local-application-package")}`);
    const listed = await store.upsertListingPackageRecord({
      listingId: "autobyteus/lead-radar", rootPath: path.join(dataDir, "application-packages/listing/autobyteus/lead-radar"),
      name: "Lead Radar", version: "1.0.0",
    });
    expect(listed).toMatchObject({ packageId: "application-listing:autobyteus/lead-radar", sourceKind: "LISTING", listingId: "autobyteus/lead-radar", name: "Lead Radar", version: "1.0.0" });
    const filed = await store.upsertFilePackageRecord({ applicationId: "todo", rootPath: path.join(dataDir, "application-packages/file/todo"), fileName: "todo-0.3.0.tar.gz" });
    expect(filed).toMatchObject({ packageId: "application-file:todo", sourceKind: "FILE", fileName: "todo-0.3.0.tar.gz" });

    const rows = await readRows();
    expect(rows).toHaveLength(3);
    expect(Object.keys(rows.find((row) => row.sourceKind === "LOCAL_PATH")!).sort())
      .toEqual(["createdAt", "packageId", "rootPath", "sourceKind", "updatedAt"]);
    expect(Object.keys(rows.find((row) => row.sourceKind === "LISTING")!).sort())
      .toEqual(["createdAt", "listingId", "name", "packageId", "rootPath", "sourceKind", "updatedAt", "version"]);
    expect(Object.keys(rows.find((row) => row.sourceKind === "FILE")!).sort())
      .toEqual(["createdAt", "fileName", "packageId", "rootPath", "sourceKind", "updatedAt"]);
  });

  it("updates a listing record in place: same package ID, new version, first creation date kept", async () => {
    const rootPath = path.join(dataDir, "application-packages/listing/acme/todo");
    const first = await store.upsertListingPackageRecord({ listingId: "acme/todo", rootPath, name: "Todo", version: "1.0.0" });
    const second = await store.upsertListingPackageRecord({ listingId: "acme/todo", rootPath, name: "Todo", version: "1.1.0" });
    expect(second.packageId).toBe(first.packageId);
    expect(second.createdAt).toBe(first.createdAt);
    const rows = await store.listPackageRecords();
    expect(rows).toEqual([expect.objectContaining({ version: "1.1.0" })]);
  });

  it("restores a record exactly as it was, and removes one by package ID", async () => {
    const rootPath = path.join(dataDir, "application-packages/file/todo");
    const filed = await store.upsertFilePackageRecord({ applicationId: "todo", rootPath, fileName: "todo-0.3.0.tar.gz" });
    await store.removePackageRecord(filed.packageId);
    expect(await store.findPackageById(filed.packageId)).toBeNull();
    await store.restorePackageRecord(filed);
    expect(await store.findPackageById(filed.packageId)).toEqual(filed);
  });

  it("reads a row the released version wrote for a folder (it carries source fields), and drops those fields on the next write", async () => {
    await writeRows([{
      packageId: "application-local:%2Ftmp%2Fdev", rootPath: "/tmp/dev", sourceKind: "LOCAL_PATH",
      source: "/tmp/dev", normalizedSource: "/tmp/dev", managedInstallPath: null, createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-02T00:00:00.000Z",
    }]);
    expect(await store.listPackageRecords()).toEqual([{
      packageId: "application-local:%2Ftmp%2Fdev", rootPath: "/tmp/dev", sourceKind: "LOCAL_PATH",
      createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-02T00:00:00.000Z",
    }]);
    await store.upsertFilePackageRecord({ applicationId: "todo", rootPath: path.join(dataDir, "f"), fileName: "t.tar.gz" });
    expect((await readRows()).find((row) => row.sourceKind === "LOCAL_PATH")).not.toHaveProperty("normalizedSource");
  });

  it("does not read a GitHub row, names it in a warning, and keeps reading the others", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await writeRows([
      { packageId: "application-github:acme/apps", rootPath: "/tmp/gh", sourceKind: "GITHUB_REPOSITORY", source: "https://github.com/acme/apps", normalizedSource: "acme/apps", managedInstallPath: "/tmp/gh", createdAt: "x", updatedAt: "x" },
      { packageId: "application-local:a", rootPath: "/tmp/a", sourceKind: "LOCAL_PATH", createdAt: "x", updatedAt: "x" },
      { packageId: "application-listing:acme/broken", rootPath: "/tmp/b", sourceKind: "LISTING", createdAt: "x", updatedAt: "x" },
    ]);
    expect((await store.listPackageRecords()).map((record) => record.packageId)).toEqual(["application-local:a"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("application-github:acme/apps"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("application-listing:acme/broken"));
  });
});
