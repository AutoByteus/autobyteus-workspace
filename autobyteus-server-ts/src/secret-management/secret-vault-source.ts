import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { testSharedVaultTarget } from "autobyteus-ts/secrets/test-shared-vault.js";
import type { SharedVaultTarget } from "autobyteus-ts/secrets/shared-vault-client.js";
import type { ApplicationDatabaseLocation } from "../config/application-database-location.js";

type Policy = { homeDir: string; platform: NodeJS.Platform };
const currentPolicy = (): Policy => ({ homeDir: os.homedir(), platform: process.platform });

const caseInsensitive = (platform: NodeJS.Platform): boolean =>
  platform === "darwin" || platform === "win32";

/** Resolves symlinks in the longest existing ancestor and keeps the rest of the path as given. */
const realpathOfExistingAncestor = (candidate: string): string => {
  const missing: string[] = [];
  let current = path.resolve(candidate);
  for (;;) {
    try {
      return path.join(fs.realpathSync.native(current), ...missing.reverse());
    } catch {
      const parent = path.dirname(current);
      if (parent === current) return path.join(current, ...missing.reverse());
      missing.push(path.basename(current));
      current = parent;
    }
  }
};

/**
 * A path in the form used to compare locations on `platform`: symlinks of the
 * existing ancestor resolved, and case-folded where the file system ignores case.
 */
const comparablePath = (value: string, platform: NodeJS.Platform): string => {
  const resolved = realpathOfExistingAncestor(value);
  return caseInsensitive(platform) ? resolved.toLowerCase() : resolved;
};

export const TEST_VAULT_IGNORED_ON_REAL_APP_DATA = "TEST_VAULT_IGNORED_ON_REAL_APP_DATA";

/** True when `dataDir` is the real desktop app's server data folder, `~/.autobyteus/server-data`. */
export const isRealAppServerDataDir = (
  dataDir: string,
  policy: Policy = currentPolicy(),
): boolean => comparablePath(dataDir, policy.platform)
  === comparablePath(path.join(policy.homeDir, ".autobyteus", "server-data"), policy.platform);

/** Always the app database. A test address changes only the source of provider keyrings. */
export type SecretVaultSource = Readonly<{
  kind: "application";
  location: ApplicationDatabaseLocation;
  testTarget?: SharedVaultTarget;
  notice?: typeof TEST_VAULT_IGNORED_ON_REAL_APP_DATA;
}>;

export const selectSecretVaultSource = (input: {
  testVaultSetting: string | undefined;
  appDataDir: string;
  databaseLocation: ApplicationDatabaseLocation;
}, policy: Policy = currentPolicy()): SecretVaultSource => {
  const local = { kind: "application", location: input.databaseLocation } as const;
  const address = input.testVaultSetting?.trim();
  if (!address) return local;
  if (isRealAppServerDataDir(input.appDataDir, policy)) return { ...local, notice: TEST_VAULT_IGNORED_ON_REAL_APP_DATA };
  return { ...local, testTarget: testSharedVaultTarget(address, policy.homeDir) };
};
