import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildApplicationStorageLayout } from "../../../src/application-storage/utils/application-storage-paths.js";

describe("application storage paths", () => {
  it("lays an application out under its recorded folder name, with runtime/ and workspace/ beside each other", () => {
    const layout = buildApplicationStorageLayout({ getAppDataDir: () => "/tmp/autobyteus-app-data" }, "bundle-app__x__y", "lead-radar");

    expect(layout.rootPath).toBe(path.join("/tmp/autobyteus-app-data", "applications", "lead-radar"));
    expect(layout.appDatabasePath).toBe(path.join(layout.rootPath, "db", "app.sqlite"));
    expect(layout.platformDatabasePath).toBe(path.join(layout.rootPath, "db", "platform.sqlite"));
    expect(layout.runtimeDir).toBe(path.join(layout.rootPath, "runtime"));
    expect(layout.workspaceDir).toBe(path.join(layout.rootPath, "workspace"));
    expect(layout.engineStatusPath).toBe(path.join(layout.runtimeDir, "engine-status.json"));
  });
});
