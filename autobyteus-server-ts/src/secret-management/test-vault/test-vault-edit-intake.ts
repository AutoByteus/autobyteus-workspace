/**
 * The test-vault edit setting's intake (autobyteus-779 SR-009, DI-001). The isolated launcher puts
 * `AUTOBYTEUS_EDIT_TEST_VAULT=true` in this node process's launch environment only (`pnpm isolated-app start
 * --edit-test-vault`). This module is imported by `src/app.ts` right after the launch credential's intake: ES modules
 * evaluate in import order, so its body runs before `AppConfig` copies the data folder's `.env` into `process.env`.
 * It takes the launch value and deletes it, so a `.env` line (written by generic Settings or by hand) never turns
 * editing on, and no program the node starts later (agent shells, runtimes) inherits it. Validation belongs to
 * `selectSecretVaultSource`. Imports nothing.
 */
export const TEST_VAULT_EDIT_SETTING_NAME = "AUTOBYTEUS_EDIT_TEST_VAULT";

const held: string | undefined = process.env[TEST_VAULT_EDIT_SETTING_NAME]?.trim() || undefined;
delete process.env[TEST_VAULT_EDIT_SETTING_NAME];

/** The edit setting this process was launched with (trimmed; `undefined` when absent or blank). */
export const launchTestVaultEditSetting = (): string | undefined => held;
