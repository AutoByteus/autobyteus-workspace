import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppConfig } from "../../../../src/config/app-config.js";
import { ApplicationDatabaseLocation } from "../../../../src/config/application-database-location.js";

/*
 * autobyteus-779 SR-009 (DI-001, AR-008): the test-vault edit setting comes only from the launch environment. The
 * intake takes it before AppConfig copies the data folder's `.env` into process.env, so a `.env` line never turns
 * editing on and never fails startup.
 */

const NAME = "AUTOBYTEUS_EDIT_TEST_VAULT";
const SELECTOR = "AUTOBYTEUS_TEST_VAULT";
const serverSource = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "src");

const loadIntake = async (launchValue: string | undefined) => {
  vi.resetModules();
  if (launchValue === undefined) delete process.env[NAME];
  else process.env[NAME] = launchValue;
  return import("../../../../src/secret-management/test-vault/test-vault-edit-intake.js");
};

afterEach(() => {
  delete process.env[NAME];
  delete process.env[SELECTOR];
});

describe("test-vault edit intake", () => {
  it("captures the launch value when it loads, trims it and deletes it from process.env", async () => {
    const intake = await loadIntake(" true ");
    expect(process.env[NAME]).toBeUndefined();
    expect(intake.launchTestVaultEditSetting()).toBe("true");
    expect(intake.TEST_VAULT_EDIT_SETTING_NAME).toBe(NAME);
  });

  it("holds undefined for an absent or blank launch value", async () => {
    expect((await loadIntake(undefined)).launchTestVaultEditSetting()).toBeUndefined();
    expect((await loadIntake("   ")).launchTestVaultEditSetting()).toBeUndefined();
    expect(process.env[NAME]).toBeUndefined();
  });

  it("is imported by app.ts second, right after the launch credential intake and before AppConfig", () => {
    const imports = fs.readFileSync(path.join(serverSource, "app.ts"), "utf8")
      .split("\n")
      .filter((line) => line.startsWith("import "));
    expect(imports.slice(0, 2)).toEqual([
      'import "./node-access/launch-credential-intake.js";',
      'import "./secret-management/test-vault/test-vault-edit-intake.js";',
    ]);
  });

  it("is the only reader of the setting: server-runtime passes launchTestVaultEditSetting(), nothing else reads it", () => {
    expect(fs.readFileSync(path.join(serverSource, "server-runtime.ts"), "utf8"))
      .toContain("testVaultEditSetting: launchTestVaultEditSetting(),");
    // A read from process.env or a config getter, by the literal name or the constant.
    const read = /(process\.env|env\[|\.get\()[^\n]*(AUTOBYTEUS_EDIT_TEST_VAULT|TEST_VAULT_EDIT_SETTING_NAME)/;
    const readers: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(file);
        else if (file.endsWith(".ts") && !file.endsWith("test-vault-edit-intake.ts")) {
          if (read.test(fs.readFileSync(file, "utf8"))) readers.push(path.relative(serverSource, file));
        }
      }
    };
    walk(serverSource);
    expect(readers).toEqual([]);
  });
});

describe("DI-001 regression: a data-folder .env line never decides editing", () => {
  let root: string;

  /** A non-real data folder whose `.env` holds `lines`, loaded by AppConfig after the intake ran (startup order). */
  const startWithDotenv = async (launchValue: string | undefined, lines: string[]) => {
    const intake = await loadIntake(launchValue);
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "edit-intake-di001-")));
    fs.writeFileSync(
      path.join(root, ".env"),
      ["AUTOBYTEUS_SERVER_HOST=http://localhost:8000", "APP_ENV=test", ...lines, ""].join("\n"),
    );
    const config = new AppConfig({ appDataDir: root });
    config.initialize();
    const { selectSecretVaultSource } = await import("../../../../src/secret-management/secret-vault-source.js");
    const databaseLocation = ApplicationDatabaseLocation.fromAbsoluteFileUrl(
      pathToFileURL(path.join(root, "db", "production.db")).href,
    );
    // As server-runtime.ts calls it.
    const select = () => selectSecretVaultSource({
      savedKeyFacts: {},
      testVaultSetting: config.get(SELECTOR),
      testVaultEditSetting: intake.launchTestVaultEditSetting(),
      appDataDir: config.getAppDataDir(),
      databaseLocation,
    });
    return { intake, select, databaseLocation };
  };

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("a .env line with no launch value gives undefined, although AppConfig copied it into process.env", async () => {
    const { intake } = await startWithDotenv(undefined, [`${NAME}=true`]);
    // The DI-001 probe's finding still holds for AppConfig; the intake is why it no longer matters.
    expect(process.env[NAME]).toBe("true");
    expect(intake.launchTestVaultEditSetting()).toBeUndefined();
  });

  it("a selector-only start with the .env line stays read-only", async () => {
    const { select } = await startWithDotenv(undefined, [`${SELECTOR}=/srv/vault`, `${NAME}=true`]);
    expect(select()).toEqual({ kind: "test", savedKeyFacts: {}, directory: "/srv/vault", access: "read-only" });
  });

  it("a node without a selector still starts on the application vault with the .env line (any value)", async () => {
    for (const value of ["true", "yes"]) {
      const { select, databaseLocation } = await startWithDotenv(undefined, [`${NAME}=${value}`]);
      expect(select(), value).toEqual({ kind: "application", location: databaseLocation });
      fs.rmSync(root, { recursive: true, force: true });
      delete process.env[NAME];
    }
  });

  it("the launch value still makes a selected start editable (the .env plays no part)", async () => {
    const { select } = await startWithDotenv("true", [`${SELECTOR}=/srv/vault`]);
    expect(select()).toEqual({ kind: "test", savedKeyFacts: {}, directory: "/srv/vault", access: "editable" });
  });
});
