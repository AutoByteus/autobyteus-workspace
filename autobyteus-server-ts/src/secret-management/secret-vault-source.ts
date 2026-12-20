import path from "node:path";
import {
  comparablePath,
  currentPathPolicyEnvironment,
  parseTestVaultSetting,
  type PathPolicyEnvironment,
} from "autobyteus-ts/secrets/vault/test-vault-location.js";
import { TEST_VAULT_SETTING_NAME } from "autobyteus-ts/secrets/test-vault-setting.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import type { ApplicationDatabaseLocation } from "../config/application-database-location.js";
import type { SavedKeyFacts } from "./keyrings/keyring-index.js";
import { TEST_VAULT_EDIT_SETTING_NAME } from "./test-vault/test-vault-edit-intake.js";

export const TEST_VAULT_IGNORED_ON_REAL_APP_DATA = "TEST_VAULT_IGNORED_ON_REAL_APP_DATA";

/** True when `dataDir` is the real desktop app's server data folder, `~/.autobyteus/server-data`. */
export const isRealAppServerDataDir = (
  dataDir: string,
  policy: Pick<PathPolicyEnvironment, "platform" | "homeDir"> = currentPathPolicyEnvironment(),
): boolean => comparablePath(dataDir, policy.platform)
  === comparablePath(path.join(policy.homeDir, ".autobyteus", "server-data"), policy.platform);

/**
 * Where a server's key lookups read from, chosen once at startup:
 * - `application`: the vault inside the server's own database (the default);
 * - `test`: the test vault in `directory`, selected by `AUTOBYTEUS_TEST_VAULT`;
 *   `read-only` for every test server, `editable` only for a server started
 *   with `AUTOBYTEUS_EDIT_TEST_VAULT=true` (an editable isolated instance).
 */
export type SecretVaultSource =
  | {
      kind: "application";
      location: ApplicationDatabaseLocation;
      notice?: typeof TEST_VAULT_IGNORED_ON_REAL_APP_DATA;
    }
  | {
      kind: "test";
      directory: string;
      access: "read-only" | "editable";
      /** What the instance's settings say about keys the folder holds without labels. */
      savedKeyFacts: SavedKeyFacts;
    };

export type SecretVaultSourceInput = Readonly<{
  /** The `AUTOBYTEUS_TEST_VAULT` value, if any. */
  testVaultSetting: string | undefined;
  /**
   * The `AUTOBYTEUS_EDIT_TEST_VAULT` launch value. Only the isolated launcher sets it
   * (`pnpm isolated-app start --edit-test-vault`); `test-vault-edit-intake.ts` captures it before
   * `AppConfig` loads the data folder's `.env`, and `server-runtime.ts` passes
   * `launchTestVaultEditSetting()`. `undefined` where editing never applies. The name avoids the
   * `AUTOBYTEUS_TEST_` prefix: the server test setup keeps those names as test knobs, and this one
   * must never reach a test server.
   */
  testVaultEditSetting: string | undefined;
  savedKeyFacts: SavedKeyFacts;
  appDataDir: string;
  databaseLocation: ApplicationDatabaseLocation;
}>;

/**
 * The only place that decides a server's vault source, in this order:
 * 1. a blank selector with no edit setting gives the application vault;
 * 2. on the real desktop app data (`~/.autobyteus/server-data`) the selector
 *    and the edit setting are both ignored (application vault, with a notice),
 *    even when the edit value is invalid, so the desktop never fails to start;
 * 3. a non-blank edit value other than `true` is refused
 *    (`TEST_VAULT_EDIT_SETTING_INVALID`);
 * 4. `true` without a selector is refused (`TEST_VAULT_EDIT_WITHOUT_SELECTOR`);
 * 5. otherwise the selector names the test vault, editable or read-only.
 * Whether the vault can be opened is decided when the runtime opens it.
 */
export const selectSecretVaultSource = (
  input: SecretVaultSourceInput,
  policy: Pick<PathPolicyEnvironment, "platform" | "homeDir"> = currentPathPolicyEnvironment(),
): SecretVaultSource => {
  const setting = input.testVaultSetting?.trim();
  const editSetting = input.testVaultEditSetting?.trim();
  if (!setting && !editSetting) return { kind: "application", location: input.databaseLocation };
  if (isRealAppServerDataDir(input.appDataDir, policy)) {
    return {
      kind: "application",
      location: input.databaseLocation,
      notice: TEST_VAULT_IGNORED_ON_REAL_APP_DATA,
    };
  }
  if (editSetting && editSetting !== "true") {
    throw new SecretVaultError("TEST_VAULT_EDIT_SETTING_INVALID", false, "TEST_VAULT_EDIT_SETTING_INVALID", {
      detail: `${TEST_VAULT_EDIT_SETTING_NAME} accepts only true`,
    });
  }
  if (!setting) {
    throw new SecretVaultError("TEST_VAULT_EDIT_WITHOUT_SELECTOR", false, "TEST_VAULT_EDIT_WITHOUT_SELECTOR", {
      detail: `${TEST_VAULT_EDIT_SETTING_NAME} needs ${TEST_VAULT_SETTING_NAME}`,
    });
  }
  return {
    kind: "test",
    directory: setting,
    access: editSetting ? "editable" : "read-only",
    savedKeyFacts: input.savedKeyFacts,
  };
};

/**
 * The selected test vault's directory, which agent file tools must not reach
 * (the server's own vault files are denied the same way). Empty for the
 * application source, and for an invalid selector, which fails startup when
 * the runtime opens it.
 */
export const selectedTestVaultPaths = (
  source: SecretVaultSource,
  homeDir?: string,
): string[] => {
  if (source.kind !== "test") return [];
  try {
    return [parseTestVaultSetting(source.directory, homeDir)];
  } catch {
    return [];
  }
};
