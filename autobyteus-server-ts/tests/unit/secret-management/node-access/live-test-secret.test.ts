import { SecretValue } from '../../../../../autobyteus-ts/src/secrets/secret-value.js';
import { SecretVaultError } from '../../../../../autobyteus-ts/src/secrets/vault/secret-vault-types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readLiveTestSecret } from '../../../../../test-support/test-vault/live-test-secret.js';
const resolve = vi.hoisted(() => vi.fn());
vi.mock('../../../../../autobyteus-ts/src/secrets/test-shared-vault.js', () => ({ testSharedVault: () => ({ resolve }) }));
import { captureTestVaultSelection, capturedTestVaultSetting } from '../../../../../test-support/test-vault/test-vault-selection.js';

describe('live-test secret policy', () => {
  const id = 'test.github.token';
  const address = 'https://other.invalid';
  let previous: string | undefined;

  beforeEach(() => {
    previous = capturedTestVaultSetting();
    captureTestVaultSelection({ AUTOBYTEUS_TEST_VAULT: address });
    resolve.mockRejectedValue(new SecretVaultError('NOT_FOUND', false, 'VAULT_NOT_REACHABLE'));
    vi.stubEnv('AUTOBYTEUS_LIVE_STRICT', '0');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    captureTestVaultSelection({ AUTOBYTEUS_TEST_VAULT: previous });
  });

  it('still returns a wrapped GitHub token', async (context) => {
    resolve.mockResolvedValueOnce({ value: SecretValue.fromString('synthetic-github') });
    const value = await readLiveTestSecret(context, id);
    expect(value.revealToTrustedConsumer()).toBe('synthetic-github');
  });

  it('skips an absent entry with setup guidance', async (context) => {
    resolve.mockRejectedValueOnce(new SecretVaultError('NOT_FOUND', false, 'NO_KEY_IN_USE'));
    const skip = vi.spyOn(context, 'skip').mockImplementation(() => { throw new Error('skipped'); });
    await expect(readLiveTestSecret(context, id)).rejects.toThrow('skipped');
    expect(skip).toHaveBeenCalledWith(expect.stringContaining(`missing capability ${id} (shared vault ${address}: NO_KEY_IN_USE); choose it in Settings`));
  });

  it('fails instead of skipping an unavailable vault in strict mode', async (context) => {
    vi.stubEnv('AUTOBYTEUS_LIVE_STRICT', '1');
    await expect(readLiveTestSecret(context, id)).rejects.toThrow(/LIVE_TEST_SECRET_UNAVAILABLE: .*VAULT_NOT_REACHABLE/);
  });
});
