// The phone file rule's own answers (`src/node-files/phone-file-access.ts`; node access model NA-7, NAS-98;
// autobyteus-782). The routes that ask the rule are covered by the node access suites; process information needs Linux,
// so it is in the gated Docker suite.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { isClosedToPhone, SERVER_PACKAGES_FOLDER } from "../../../src/node-files/phone-file-access.js";

const STARTER_PATHS_MODULE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../docker/starter/starter-paths.mjs");

describe("isClosedToPhone (autobyteus-782)", () => {
  let root: string;
  let report: string;

  const useDataFolder = (dataFolder: string) => vi.spyOn(appConfigProvider, "config", "get").mockReturnValue({
    getAppDataDir: () => dataFolder,
    getTempWorkspaceDir: () => path.join(root, "data", "temp_workspace"),
  } as never);

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "phone-file-access-")));
    for (const folder of ["data", "data/db", "data/temp_workspace", "outside"]) fs.mkdirSync(path.join(root, folder));
    report = path.join(root, "outside", "report.md");
    fs.writeFileSync(report, "report\n");
    fs.writeFileSync(path.join(root, "outside", "other.md"), "other\n");
    useDataFolder(path.join(root, "data"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("NAS-98 names the server packages folder as the Docker and WSL starter does", async () => {
    const { STARTER_PATHS } = await import(pathToFileURL(STARTER_PATHS_MODULE).href);
    expect(SERVER_PACKAGES_FOLDER).toBe(STARTER_PATHS.packagesRoot);
  });

  it("NAS-39 NAS-96 on a node without a server packages folder, opens an outside file and closes the data folder", () => {
    expect(isClosedToPhone(report)).toBe(false);
    expect(isClosedToPhone(path.join(root, "data", "db"))).toBe(true);
  });

  // Each look for a missing name under `/home` takes about 20 ms on macOS and stops the node meanwhile.
  it.skipIf(fs.existsSync(SERVER_PACKAGES_FOLDER))("NAS-98 does not look for a missing server packages folder again for each file", () => {
    const stat = vi.spyOn(fs, "statSync");
    for (let file = 0; file < 3; file += 1) expect(isClosedToPhone(report)).toBe(false);
    expect(stat.mock.calls.filter(([given]) => given === SERVER_PACKAGES_FOLDER).length).toBeLessThanOrEqual(1);
  });

  it("leaves a path that names nothing to the caller's 'not found'", () => {
    expect(isClosedToPhone(path.join(root, "outside", "missing.md"))).toBe(false);
    expect(isClosedToPhone(path.join(report, "below-a-file"))).toBe(false);
  });

  it("NAS-98 closes a file that opens but whose real path is missing or names another file", () => {
    const realPath = vi.spyOn(fs.realpathSync, "native");
    realPath.mockImplementationOnce(() => { throw Object.assign(new Error("no real path"), { code: "ENOENT" }); });
    expect(isClosedToPhone(report)).toBe(true);
    realPath.mockImplementationOnce(() => path.join(root, "outside", "deleted.md"));
    expect(isClosedToPhone(report)).toBe(true);
    realPath.mockImplementationOnce(() => path.join(root, "outside", "other.md"));
    expect(isClosedToPhone(report)).toBe(true);
    expect(isClosedToPhone(report)).toBe(false);
  });

  it("NAS-96 opens an application's memory and workspace, and keeps its database, logs and runtime closed (autobyteus-978 AC-010)", () => {
    const application = path.join(root, "data", "applications", "brief-studio");
    const files = ["memory/agents/run-1/context_files/brief.pdf", "memory/semantic/writer/notes.md", "workspace/report.md",
      "db/app.sqlite", "logs/app.log", "runtime/engine.json", "manifest.json", "memory-old/notes.md"];
    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(application, file)), { recursive: true });
      fs.writeFileSync(path.join(application, file), "made up\n");
    }
    const closed = files.filter((file) => isClosedToPhone(path.join(application, file)));
    expect(closed).toEqual(["db/app.sqlite", "logs/app.log", "runtime/engine.json", "manifest.json", "memory-old/notes.md"]);
    // A link in the memory to the database opens the database, so it is closed.
    fs.symlinkSync(path.join(application, "db", "app.sqlite"), path.join(application, "memory", "linked.sqlite"));
    expect(isClosedToPhone(path.join(application, "memory", "linked.sqlite"))).toBe(true);
  });

  it("closes a file it cannot judge, also when what is missing is not the file", () => {
    useDataFolder(path.join(root, "no-data-folder"));
    expect(isClosedToPhone(report)).toBe(true);
  });
});
