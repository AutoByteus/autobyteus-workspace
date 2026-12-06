import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildCanonicalApplicationId } from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const LEAD_RADAR = buildCanonicalApplicationId("local:/packages/lead-radar", "lead-radar");

describe("ApplicationPlatformStateStore (record A, autobyteus-732)", () => {
  let tempRoot: string;
  let storage: TestApplicationStorage;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-platform-state-"));
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: {
        getApplicationById: async (applicationId: string) => (
          applicationId === LEAD_RADAR ? { id: LEAD_RADAR, localApplicationId: "lead-radar" } : null
        ),
      } as never,
    });
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("knows only applications with a folder record, and never reads a folder it has no record of", async () => {
    // A folder on disk with a platform database but no record: current code does not look at it.
    await fs.mkdir(path.join(tempRoot, "applications", "app-with-db", "db"), { recursive: true });
    await fs.writeFile(path.join(tempRoot, "applications", "app-with-db", "db", "platform.sqlite"), "", "utf-8");

    await expect(storage.platformStateStore.listApplicationIdsWithPlatformState()).resolves.toEqual([]);
    await expect(storage.platformStateStore.getExistingStatePresence("app-with-db")).resolves.toBe("ABSENT");
    await expect(storage.platformStateStore.withExistingDatabase("app-with-db", () => "read")).resolves.toBeNull();
  });

  it("does not list an application with a folder record but no platform database as having platform state (SR-011)", async () => {
    // Install and a removal leave this shape: the folder record and its working folders, no db/platform.sqlite.
    await storage.storageLifecycleService.ensureWorkingDirectoriesPrepared(LEAD_RADAR);
    expect(storage.folderStore.find(LEAD_RADAR)).toBe("lead-radar");
    expect(storage.storageLifecycleService.listApplicationIds()).toEqual([LEAD_RADAR]);

    await expect(storage.platformStateStore.listApplicationIdsWithPlatformState()).resolves.toEqual([]);
    await expect(storage.platformStateStore.getExistingStatePresence(LEAD_RADAR)).resolves.toBe("ABSENT");

    await storage.platformStateStore.withDatabase(LEAD_RADAR, () => undefined);
    await expect(storage.platformStateStore.listApplicationIdsWithPlatformState()).resolves.toEqual([LEAD_RADAR]);
  });

  it("prepares an installed application in its short folder, records it once and lists it", async () => {
    await storage.platformStateStore.withDatabase(LEAD_RADAR, () => undefined);

    const layout = storage.storageLifecycleService.requireStorageLayout(LEAD_RADAR);
    expect(layout.rootPath).toBe(path.join(tempRoot, "applications", "lead-radar"));
    await expect(fs.stat(layout.platformDatabasePath)).resolves.toBeTruthy();
    await expect(storage.platformStateStore.listApplicationIdsWithPlatformState()).resolves.toEqual([LEAD_RADAR]);
    await expect(storage.platformStateStore.getExistingStatePresence(LEAD_RADAR)).resolves.toBe("PRESENT");
    expect(storage.folderStore.find(LEAD_RADAR)).toBe("lead-radar");
    expect(storage.folderStore.applicationIdOfPath(path.join(layout.rootPath, "workspace", "notes"))).toBe(LEAD_RADAR);
    expect(storage.folderStore.applicationIdOfPath(path.join(tempRoot, "applications", "other-app"))).toBeNull();
    expect(storage.folderStore.applicationIdOfPath(path.join(tempRoot, "applications"))).toBeNull();
    expect(storage.folderStore.applicationIdOfPath(path.join(tempRoot, "elsewhere"))).toBeNull();
  });
});
