import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readTestVaultSecret } from '../../../../src/secrets/vault/open-test-vault.js';
import { ReadOnlySecretVaultStore } from '../../../../src/secrets/vault/read-only-secret-vault-store.js';
import { createSyntheticTestVault } from '../../../../../test-support/test-vault/synthetic-test-vault.js';

describe('readTestVaultSecret', () => {
  let root: string;
  let directory: string;

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'single-test-secret-')));
    directory = path.join(root, 'vault');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('returns a redacted value and closes the vault before returning', async () => {
    createSyntheticTestVault(directory, { 'test.tavily.api-key': 'synthetic-tavily' });
    const close = vi.spyOn(ReadOnlySecretVaultStore.prototype, 'close');
    const value = await readTestVaultSecret(directory, 'test.tavily.api-key');
    expect(close).toHaveBeenCalledOnce();
    expect(String(value)).toBe('<redacted-secret>');
    expect(value.revealToTrustedConsumer()).toBe('synthetic-tavily');
  });

  it('closes the vault even when the entry is missing', async () => {
    createSyntheticTestVault(directory, {});
    const close = vi.spyOn(ReadOnlySecretVaultStore.prototype, 'close');
    await expect(readTestVaultSecret(directory, 'test.tavily.api-key')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(close).toHaveBeenCalledOnce();
  });

  it('reports a missing vault without creating it', async () => {
    await expect(readTestVaultSecret(directory, 'test.tavily.api-key')).rejects.toMatchObject({ code: 'TEST_VAULT_NOT_FOUND' });
    expect(fs.existsSync(directory)).toBe(false);
  });
});
