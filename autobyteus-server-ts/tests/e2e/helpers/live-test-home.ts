import fs from "node:fs";
import path from "node:path";
import { testSharedVaultTarget, testVaultAccessKeyPath } from "autobyteus-ts/secrets/test-shared-vault.js";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";

/**
 * Gated suites sometimes give their server a separate, suite-owned HOME so that no CLI can
 * find a sign-in. Install only the C8 access file there, never a provider key. The suite
 * removes this home with its runtime. Restarts reuse the file; never overwrite a file.
 */
export function prepareLiveHome(home: string | undefined): void {
  const address = capturedTestVaultSetting();
  if (!address || !home) return;
  const target = testVaultAccessKeyPath(home);
  if (fs.existsSync(target)) return;
  testSharedVaultTarget(address); // enforce owner, mode and non-symlink before copying
  fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
  fs.copyFileSync(testVaultAccessKeyPath(), target, fs.constants.COPYFILE_EXCL);
}
