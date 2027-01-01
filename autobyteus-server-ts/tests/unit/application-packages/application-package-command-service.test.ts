import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApplicationPackageCommandService } from "../../../src/application-packages/services/application-package-command-service.js";

const tempRoots: string[] = [];
afterEach(async () => {
  await Promise.all(tempRoots.splice(0).map((root) =>
    fs.rm(root, { recursive: true, force: true })));
});

describe("ApplicationPackageCommandService catalog-transition boundary", () => {
  it("links once, reloads the same folder with recovery and reports its current problem", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "package-command-"));
    tempRoots.push(root);
    await fs.mkdir(path.join(root, "applications"));
    let linked = false;
    const registry = {
      getBuiltInRootPath: () => "", getBundledSourceRootPath: () => "",
      findRegistryEntryById: async (packageId: string) => linked ? { packageId } : null,
      findRegistryEntryByRootPath: async (rootPath: string) => linked
        ? { packageId: `application-local:${encodeURIComponent(rootPath)}` } : null,
      addAdditionalRootPath: vi.fn(),
      upsertLinkedLocalPackage: async () => { linked = true; },
      listApplicationPackages: async () => [],
    };
    const catalogTransition = {
      runPackageTransition: vi.fn(async (change: { applyBeforeStage(): Promise<void> }) => change.applyBeforeStage()),
      packageProblem: vi.fn().mockResolvedValueOnce("Unknown tool").mockResolvedValueOnce(null),
    };
    const service = new ApplicationPackageCommandService({
      registry, provider: { validatePackageRoot: vi.fn() }, catalogTransition, definitionChanges: { notifyChanged: vi.fn() },
    } as never);
    await expect(service.installOrReloadFolder(root)).resolves.toEqual({ done: "installed", problem: "Unknown tool" });
    await expect(service.installOrReloadFolder(root)).resolves.toEqual({ done: "reloaded", problem: null });
    const [first, second] = catalogTransition.runPackageTransition.mock.calls;
    expect(first[0]).not.toHaveProperty("recoverPreviouslyInactive");
    expect(second[0]).toMatchObject({ kind: "reload", recoverPreviouslyInactive: true });
    expect(registry.addAdditionalRootPath).toHaveBeenCalledOnce();
    const file = path.join(root, "unchecked.tgz");
    await fs.writeFile(file, "not a package");
    await expect(service.installOrReloadFolder(file)).rejects.toThrow("not a package file");
  });

  it("gives local-import source mutation and rollback to the catalog transition owner", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "package-command-"));
    tempRoots.push(root);
    await fs.mkdir(path.join(root, "applications"));
    const order: string[] = [];
    const registry = {
      getBuiltInRootPath: () => path.join(root, "built-in"),
      getBundledSourceRootPath: () => path.join(root, "bundled"),
      findRegistryEntryByRootPath: vi.fn(async () => null),
      addAdditionalRootPath: vi.fn(() => order.push("root.add")),
      upsertLinkedLocalPackage: vi.fn(async () => { order.push("record.upsert"); }),
      listApplicationPackages: vi.fn(async () => []),
      removeAdditionalRootPath: vi.fn(() => order.push("root.remove")),
      removePackageRecord: vi.fn(async () => { order.push("record.remove"); }),
    };
    const provider = {
      validatePackageRoot: vi.fn(async () => { order.push("provider.validate"); }),
    };
    const catalogTransition = {
      runPackageTransition: vi.fn(async (mutation: {
        kind: string;
        applyBeforeStage: () => Promise<unknown>;
        rollbackSource: (value: unknown, cause: unknown) => Promise<void>;
      }) => {
        expect(mutation.kind).toBe("import");
        order.push("transition.begin");
        const value = await mutation.applyBeforeStage();
        order.push("transition.stage.fail");
        const failure = new Error("stage failed");
        await mutation.rollbackSource(value, failure);
        order.push("transition.rollback.staged");
        throw failure;
      }),
    };
    const service = new ApplicationPackageCommandService({
      registry,
      provider,
      catalogTransition,
    } as never);

    await expect(service.importApplicationPackage({ source: root })).rejects.toThrow("stage failed");
    expect(order).toEqual([
      "provider.validate",
      "transition.begin",
      "root.add",
      "record.upsert",
      "transition.stage.fail",
      "root.remove",
      "record.remove",
      "transition.rollback.staged",
    ]);
  });

  it("deletes the folder of a listing package only from the transition finalizer after commit", async () => {
    const managedInstallPath = await fs.mkdtemp(path.join(os.tmpdir(), "managed-package-"));
    tempRoots.push(managedInstallPath);
    const order: string[] = [];
    const target = {
      packageId: "application-listing:acme/todo",
      packageRootPath: managedInstallPath,
      sourceKind: "LISTING",
      managedInstallPath,
      isPlatformOwned: false,
      isRemovable: true,
    };
    const registry = {
      findRegistryEntryById: vi.fn(async () => target),
      findPackageRecord: vi.fn(async () => ({ packageId: target.packageId })),
      listAdditionalRootPaths: vi.fn(() => [managedInstallPath]),
      removeAdditionalRootPath: vi.fn(() => order.push("root.remove")),
      removePackageRecord: vi.fn(async () => { order.push("record.remove"); }),
      listApplicationPackages: vi.fn(async () => {
        order.push("list");
        return [];
      }),
    };
    const catalogTransition = {
      runPackageTransition: vi.fn(async (mutation: {
        kind: string;
        applyBeforeStage: () => Promise<unknown>;
        finalizeAfterCommit?: (value: unknown) => Promise<void>;
      }) => {
        expect(mutation.kind).toBe("remove");
        const value = await mutation.applyBeforeStage();
        await expect(fs.stat(managedInstallPath)).resolves.toBeDefined();
        order.push("transition.commit");
        await mutation.finalizeAfterCommit?.(value);
        order.push("transition.finalized");
        return value;
      }),
    };
    const service = new ApplicationPackageCommandService({
      registry,
      provider: {} as never,
      catalogTransition,
      definitionChanges: { notifyChanged: vi.fn() },
    } as never);

    await expect(service.removeApplicationPackage(target.packageId)).resolves.toEqual([]);
    expect(order).toEqual([
      "root.remove",
      "record.remove",
      "transition.commit",
      "transition.finalized",
      "list",
    ]);
    await expect(fs.stat(managedInstallPath)).rejects.toThrow();
  });

  it("restores removed registry state through the transition rollback callback", async () => {
    const packageRootPath = "/tmp/linked-package";
    const order: string[] = [];
    const target = {
      packageId: "local:linked",
      packageRootPath,
      sourceKind: "LOCAL_PATH",
      managedInstallPath: null,
      isPlatformOwned: false,
      isRemovable: true,
    };
    const record = { packageId: target.packageId };
    const registry = {
      findRegistryEntryById: vi.fn(async () => target),
      findPackageRecord: vi.fn(async () => record),
      listAdditionalRootPaths: vi.fn(() => [packageRootPath]),
      removeAdditionalRootPath: vi.fn(() => order.push("root.remove")),
      removePackageRecord: vi.fn(async () => { order.push("record.remove"); }),
      addAdditionalRootPath: vi.fn(() => order.push("root.restore")),
      restorePackageRecord: vi.fn(async () => { order.push("record.restore"); }),
    };
    const catalogTransition = {
      runPackageTransition: vi.fn(async (mutation: {
        applyBeforeStage: () => Promise<unknown>;
        rollbackSource: (value: unknown, cause: unknown) => Promise<void>;
      }) => {
        const value = await mutation.applyBeforeStage();
        order.push("transition.stage.fail");
        const failure = new Error("stage failed");
        await mutation.rollbackSource(value, failure);
        order.push("transition.rollback.staged");
        throw failure;
      }),
    };
    const service = new ApplicationPackageCommandService({
      registry,
      provider: {} as never,
      catalogTransition,
    } as never);

    await expect(service.removeApplicationPackage(target.packageId))
      .rejects.toThrow("stage failed");
    expect(order).toEqual([
      "root.remove",
      "record.remove",
      "transition.stage.fail",
      "root.restore",
      "record.restore",
      "transition.rollback.staged",
    ]);
  });

  it("signals an agent definition change after a committed import, reload or removal, and never after a failed one", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "package-command-signal-"));
    tempRoots.push(root);
    await fs.mkdir(path.join(root, "applications"));
    const notifyChanged = vi.fn();
    const target = {
      packageId: "local:pkg",
      packageRootPath: root,
      sourceKind: "LOCAL_PATH",
      managedInstallPath: null,
      isPlatformOwned: false,
      isRemovable: true,
    };
    const registry = {
      getBuiltInRootPath: () => path.join(root, "built-in"),
      getBundledSourceRootPath: () => path.join(root, "bundled"),
      findRegistryEntryByRootPath: vi.fn(async () => null),
      addAdditionalRootPath: vi.fn(),
      upsertLinkedLocalPackage: vi.fn(async () => undefined),
      listApplicationPackages: vi.fn(async () => []),
      removeAdditionalRootPath: vi.fn(),
      removePackageRecord: vi.fn(async () => undefined),
      findRegistryEntryById: vi.fn(async () => target),
      findPackageRecord: vi.fn(async () => null),
      listAdditionalRootPaths: vi.fn(() => [root]),
      ensureBuiltInMaterialized: vi.fn(async () => undefined),
    };
    let fail = false;
    const catalogTransition = {
      runPackageTransition: vi.fn(async (mutation: { applyBeforeStage: () => Promise<unknown> }) => {
        await mutation.applyBeforeStage();
        if (fail) throw new Error("transition failed");
      }),
    };
    const service = new ApplicationPackageCommandService({
      registry,
      provider: { validatePackageRoot: vi.fn(async () => undefined) },
      catalogTransition,
      definitionChanges: { notifyChanged },
    } as never);

    await service.importApplicationPackage({ source: root });
    await service.reloadApplicationPackage("local:pkg");
    await service.removeApplicationPackage("local:pkg");
    expect(notifyChanged).toHaveBeenCalledTimes(3);

    fail = true;
    await expect(service.reloadApplicationPackage("local:pkg")).rejects.toThrow("transition failed");
    expect(notifyChanged).toHaveBeenCalledTimes(3);
  });
});
