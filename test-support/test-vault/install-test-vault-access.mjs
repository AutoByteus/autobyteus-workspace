import fs from 'node:fs';
import path from 'node:path';
import { testSharedVaultTarget, testVaultAccessKeyPath } from '../../autobyteus-ts/dist/secrets/test-shared-vault.js';
import { vaultAccessKeyText } from '../../autobyteus-ts/dist/secrets/vault-access-key.js';

// Shared by Node browser probes and Vitest. Only call for a test-owned home.
// Install the validated access key, not provider keys. Never overwrite or clean up a caller's file.
export function installTestVaultAccess(home, address, sourceHome) {
  if (!home || !address) return;
  const file = testVaultAccessKeyPath(home);
  if (fs.existsSync(file)) {
    testSharedVaultTarget(address, home); // restart
    return;
  }
  const { access } = testSharedVaultTarget(address, sourceHome);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, vaultAccessKeyText(access), { flag: 'wx', mode: 0o600 });
  return () => fs.rmSync(file, { force: true });
}
