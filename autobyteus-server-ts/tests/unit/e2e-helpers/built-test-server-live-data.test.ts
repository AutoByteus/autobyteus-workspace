import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const spawn = vi.hoisted(() => vi.fn());
vi.mock("node:child_process", async (importOriginal) => ({ ...(await importOriginal<object>()), spawn }));

import {
  assertOutsideAccountDataFolder,
  persistentTestRuntimeRoot,
  startBuiltTestServer,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";

// autobyteus-623 REQ-003, REQ-008 (AC-004): a built test server is refused before anything is materialized or spawned
// when its runtime root, database or a data-root override is inside `<account home>/.autobyteus`. The account home is
// a temp folder here; the real home's `.autobyteus` is never read.
describe("startBuiltTestServer: the app's own data folder", () => {
  let root: string;
  let accountHome: string;
  let appFolder: string;

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "built-test-server-live-")));
    accountHome = path.join(root, "home");
    appFolder = path.join(accountHome, ".autobyteus");
    spawn.mockClear();
  });

  afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

  const refused = async (options: Parameters<typeof startBuiltTestServer>[0]) => {
    await expect(startBuiltTestServer({ ...options, accountHome })).rejects.toMatchObject({ code: "TEST_SERVER_LIVE_DATA_REFUSED" });
    expect(spawn).not.toHaveBeenCalled();
    expect(fs.existsSync(appFolder)).toBe(false);
  };

  it("refuses a runtime root inside the folder", async () => {
    await refused({ runtimeRoot: path.join(appFolder, "server-data") });
  });

  it.each(["AUTOBYTEUS_MEMORY_DIR", "AUTOBYTEUS_DATA_DIR", "AUTOBYTEUS_LOG_DIR", "AUTOBYTEUS_TEMP_WORKSPACE_DIR"])(
    "refuses environment.%s inside the folder",
    async (name) => { await refused({ environment: { [name]: path.join(appFolder, "server-data", "x") } }); },
  );

  it("refuses a database inside the folder, given as an override or in the environment", async () => {
    const live = pathToFileURL(path.join(appFolder, "server-data", "db", "production.db")).href;
    await refused({ databaseUrlOverride: live });
    await refused({ environment: { DATABASE_URL: live } });
  });
});

describe("assertOutsideAccountDataFolder", () => {
  let root: string;
  beforeEach(() => { root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "account-folder-"))); });
  afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

  it("accepts the default test runtime and a sibling `.autobyteus-test` folder", () => {
    const accountHome = path.join(root, "home");
    expect(() => assertOutsideAccountDataFolder(
      [persistentTestRuntimeRoot, path.join(accountHome, ".autobyteus-test", "vault"), undefined], { accountHome },
    )).not.toThrow();
  });

  it("refuses a path that reaches the folder through a symlink", () => {
    const accountHome = path.join(root, "home");
    fs.mkdirSync(path.join(accountHome, ".autobyteus", "server-data"), { recursive: true });
    fs.symlinkSync(path.join(accountHome, ".autobyteus", "server-data"), path.join(root, "link"));
    expect(() => assertOutsideAccountDataFolder([path.join(root, "link", "memory")], { accountHome }))
      .toThrow(expect.objectContaining({ code: "TEST_SERVER_LIVE_DATA_REFUSED" }));
  });
});
