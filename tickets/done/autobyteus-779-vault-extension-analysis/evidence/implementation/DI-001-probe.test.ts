/*
 * PROBE (autobyteus-779 IR-001, not committed as a test): does a value in the data folder's `.env` reach
 * `process.env` before `server-runtime.ts` reads AUTOBYTEUS_EDIT_TEST_VAULT? Also: can generic Settings write it?
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it } from "vitest";
import { AppConfig } from "../../../src/config/app-config.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { ServerSettingsService } from "../../../src/services/server-settings-service.js";
import { TEST_VAULT_EDIT_SETTING_NAME } from "../../../src/secret-management/secret-vault-source.js";

afterEach(() => {
  delete process.env[TEST_VAULT_EDIT_SETTING_NAME];
  appConfigProvider.resetForTests();
});

it("a data folder .env value reaches process.env at AppConfig.initialize (before server-runtime reads it)", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "probe-779-"));
  await fs.writeFile(path.join(root, ".env"), `AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n${TEST_VAULT_EDIT_SETTING_NAME}=true\n`);
  expect(process.env[TEST_VAULT_EDIT_SETTING_NAME]).toBeUndefined();
  new AppConfig({ appDataDir: root }).initialize();
  console.log(`PROBE-1 process.env.${TEST_VAULT_EDIT_SETTING_NAME} after AppConfig.initialize = ${process.env[TEST_VAULT_EDIT_SETTING_NAME]}`);
  expect(process.env[TEST_VAULT_EDIT_SETTING_NAME]).toBe("true");
  await fs.rm(root, { recursive: true, force: true });
});

it("generic Settings (updateServerSetting) accepts the name as a custom setting and writes it to the .env", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "probe-779-"));
  await fs.writeFile(path.join(root, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
  appConfigProvider.initialize({ appDataDir: root }).initialize();
  const [ok, message] = new ServerSettingsService().updateSetting(TEST_VAULT_EDIT_SETTING_NAME, "true");
  const envFile = await fs.readFile(path.join(root, ".env"), "utf8");
  console.log(`PROBE-2 updateSetting ok=${ok} message=${message}; .env has the line: ${envFile.includes(`${TEST_VAULT_EDIT_SETTING_NAME}=true`)}`);
  expect(ok).toBe(true);
  expect(envFile).toContain(`${TEST_VAULT_EDIT_SETTING_NAME}=true`);
  await fs.rm(root, { recursive: true, force: true });
});
