import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readLiveTestSecret } from '../../../../../test-support/test-vault/live-test-secret.js';
import { createSyntheticTestVault } from '../../../../../test-support/test-vault/synthetic-test-vault.js';
import { captureTestVaultSelection, capturedTestVaultSetting } from '../../../../../test-support/test-vault/test-vault-selection.js';

describe('live-test secret policy', () => {
  const id = 'test.github.token';
  let root: string;
  let directory: string;
  let previous: string | undefined;

  beforeEach(() => {
    previous = capturedTestVaultSetting();
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'live-test-secret-')));
    directory = path.join(root, 'vault');
    captureTestVaultSelection({ AUTOBYTEUS_TEST_VAULT: directory });
    vi.stubEnv('AUTOBYTEUS_LIVE_STRICT', '0');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    captureTestVaultSelection({ AUTOBYTEUS_TEST_VAULT: previous });
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('still returns a wrapped GitHub token', async (context) => {
    createSyntheticTestVault(directory, { [id]: 'synthetic-github' });
    const value = await readLiveTestSecret(context, id);
    expect(value.revealToTrustedConsumer()).toBe('synthetic-github');
  });

  it('skips an absent entry with setup guidance', async (context) => {
    createSyntheticTestVault(directory, {});
    const skip = vi.spyOn(context, 'skip').mockImplementation(() => { throw new Error('skipped'); });
    await expect(readLiveTestSecret(context, id)).rejects.toThrow('skipped');
    expect(skip).toHaveBeenCalledWith(expect.stringContaining(`missing capability ${id} (test vault ${directory}); add it with pnpm test-vault setup`));
  });

  it('fails instead of skipping an unavailable vault in strict mode', async (context) => {
    vi.stubEnv('AUTOBYTEUS_LIVE_STRICT', '1');
    await expect(readLiveTestSecret(context, id)).rejects.toThrow(/LIVE_TEST_SECRET_UNAVAILABLE: .*TEST_VAULT_NOT_FOUND/);
  });
});
