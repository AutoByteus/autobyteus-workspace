import fs from 'node:fs/promises';
import { testSharedVault } from '../../autobyteus-ts/dist/secrets/test-shared-vault.js';
import { startLiveClaudeProvider } from './live-claude-provider.mjs';

// Select in the test caller's home. Neither the vault access file nor a provider key
// is needed by Claude. Keep the listener for the lifetime of the test, including restarts.
export async function startVaultClaude(address, home, configDir) {
  if (!address) throw new Error('Test-owned Claude requires AUTOBYTEUS_TEST_VAULT');
  const vault = testSharedVault(address);
  await fs.mkdir(home, { recursive: true, mode: 0o700 });
  await fs.mkdir(configDir, { recursive: true, mode: 0o700 });
  return startLiveClaudeProvider({
    home, configDir,
    getKey: async () => (await vault.resolve('provider.anthropic.api-key')).value,
  });
}
