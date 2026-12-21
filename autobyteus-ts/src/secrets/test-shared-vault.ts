import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SharedVaultClient, type SharedVaultTarget } from './shared-vault-client.js';
import { vaultUrl } from './shared-vault-https.js';
import { readVaultAccessKey } from './vault-access-key.js';
import { assertWindowsExclusiveAcl } from './vault/windows-exclusive-acl.js';
import { SecretVaultError } from './vault/secret-vault-types.js';

export const testVaultAccessKeyPath = (home = os.homedir()): string =>
  path.join(home, '.autobyteus-test', 'vault-access-key');

/** C8: only the address is a setting. Read the access key from a private file, never from environment values. */
export const testSharedVaultTarget = (setting: string, home?: string): SharedVaultTarget => {
  const address = setting.trim();
  try { vaultUrl(address); }
  catch {
    throw new SecretVaultError('TEST_VAULT_ADDRESS_INVALID', false, 'TEST_VAULT_ADDRESS_INVALID',
      { detail: 'AUTOBYTEUS_TEST_VAULT needs the HTTPS address of a sharing node.' });
  }
  const file = testVaultAccessKeyPath(home);
  let fd: number | undefined;
  try {
    if (fs.lstatSync(file).isSymbolicLink()) throw new Error();
    if (process.platform === 'win32') assertWindowsExclusiveAcl(file);
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > 256 || (process.platform !== 'win32' &&
      ((stat.mode & 0o777) !== 0o600 || stat.uid !== process.getuid?.()))) throw new Error();
    const access = readVaultAccessKey(fs.readFileSync(fd, 'utf8'));
    if (!access) throw new Error();
    return { address, nodeName: new URL(address).host, access };
  } catch {
    throw new SecretVaultError('TEST_VAULT_ACCESS_KEY_INVALID', false, 'TEST_VAULT_ACCESS_KEY_INVALID',
      { detail: 'Save a complete vault access key in ~/.autobyteus-test/vault-access-key (owner only, mode 0600).' });
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
};

export const testSharedVault = (address: string): SharedVaultClient =>
  new SharedVaultClient(testSharedVaultTarget(address), async () => os.hostname());
