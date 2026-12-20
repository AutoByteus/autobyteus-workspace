import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SecretValue } from 'autobyteus-ts';
import { secretId } from 'autobyteus-ts/secrets/vault/secret-id.js';
import { resolveTestVaultLocation } from 'autobyteus-ts/secrets/vault/test-vault-location.js';
import type { SecretConsumerIdentity } from '../../../../src/secret-management/domain/secret-id.js';
import { SecretVaultRuntime } from '../../../../src/secret-management/secret-vault-runtime.js';
import { openEditableTestVault } from '../../../../src/secret-management/test-vault/editable-test-vault.js';
import { openReadOnlyTestVault } from '../../../../src/secret-management/test-vault/read-only-test-vault.js';
import { createSyntheticTestVault } from '../../../../../test-support/test-vault/synthetic-test-vault.js';

/*
 * autobyteus-779 (REQ-003, UC-005): an editable test instance saves provider keys into the test vault; per-instance
 * secrets and mixed batch writes stay refused. Every vault here is synthetic, in a temp folder, with made-up values.
 */

const SYNTHETIC_DEEPSEEK = 'synthetic-deepseek-vault-value';
const SYNTHETIC_DEEPSEEK_REPLACEMENT = 'synthetic-deepseek-replacement-value';
const SYNTHETIC_OPENAI = 'synthetic-openai-new-value';
const SYNTHETIC_CUSTOM = 'synthetic-custom-provider-value';

const deepseek: SecretConsumerIdentity = { kind: 'llm', providerId: 'DEEPSEEK', credentialSlot: 'apiKey' };
const openai: SecretConsumerIdentity = { kind: 'llm', providerId: 'OPENAI', credentialSlot: 'apiKey' };
const customProvider: SecretConsumerIdentity = { kind: 'llm', providerId: 'provider_synthetic_one', credentialSlot: 'apiKey' };

const digest = (file: string): string => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const readBack = async (directory: string, consumer: SecretConsumerIdentity): Promise<string | 'MISSING'> => {
  const vault = await openReadOnlyTestVault(directory);
  try {
    if (await vault.owners.service.getStatusForConsumer(consumer) === 'MISSING') return 'MISSING';
    return (await vault.owners.service.resolveForUse(consumer)).revealToTrustedConsumer();
  } finally {
    vault.close();
  }
};

describe('editable test vault', () => {
  let root: string;
  let vaultDirectory: string;

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'test-vault-editable-')));
    vaultDirectory = path.join(root, 'vault');
    createSyntheticTestVault(vaultDirectory, { 'provider.deepseek.api-key': SYNTHETIC_DEEPSEEK });
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('saves a new and a replaced provider key; a separate read-only open reads them back', async () => {
    const location = resolveTestVaultLocation(vaultDirectory);
    const keyBefore = digest(location.rootKeyPath);
    const vault = await openEditableTestVault(vaultDirectory);
    try {
      await vault.owners.keyrings.addKey('provider.openai.api-key', { label: 'Work', value: SecretValue.fromString(SYNTHETIC_OPENAI) });
      const current = await vault.owners.service.resolveKey(deepseek);
      await vault.owners.keyrings.changeKey(current.keyring, current.keyId, {
        value: SecretValue.fromString(SYNTHETIC_DEEPSEEK_REPLACEMENT),
      });
      // Settings reads the configured state through the same service (its read-only connection).
      expect(await vault.owners.service.getStatusForConsumer(openai)).toBe('CONFIGURED');
      expect((await vault.owners.service.resolveForUse(deepseek)).revealToTrustedConsumer()).toBe(SYNTHETIC_DEEPSEEK_REPLACEMENT);
    } finally {
      vault.close();
    }
    expect(await readBack(vaultDirectory, openai)).toBe(SYNTHETIC_OPENAI);
    expect(await readBack(vaultDirectory, deepseek)).toBe(SYNTHETIC_DEEPSEEK_REPLACEMENT);
    // No journal left behind, the key file is untouched and both files keep their owner-only mode.
    expect(fs.readdirSync(vaultDirectory).sort()).toEqual(['test-vault.db', 'test-vault.db.secret.key']);
    expect(digest(location.rootKeyPath)).toBe(keyBefore);
    if (process.platform !== 'win32') {
      expect(fs.statSync(location.databasePath).mode & 0o777).toBe(0o600);
      expect(fs.statSync(location.rootKeyPath).mode & 0o777).toBe(0o600);
    }
  });

  it('a reader that holds the vault open (another worktree) sees the saved key', async () => {
    const reader = await openReadOnlyTestVault(vaultDirectory);
    const vault = await openEditableTestVault(vaultDirectory);
    try {
      expect(await reader.owners.service.getStatusForConsumer(openai)).toBe('MISSING');
      await vault.owners.keyrings.addKey('provider.openai.api-key', { label: 'Work', value: SecretValue.fromString(SYNTHETIC_OPENAI) });
      expect((await reader.owners.service.resolveForUse(openai)).revealToTrustedConsumer()).toBe(SYNTHETIC_OPENAI);
    } finally {
      vault.close();
      reader.close();
    }
  });

  it('removes a custom provider key (custom-provider delete and save rollbacks)', async () => {
    const vault = await openEditableTestVault(vaultDirectory);
    try {
      await vault.owners.service.saveForConsumer({ consumer: customProvider, value: SecretValue.fromString(SYNTHETIC_CUSTOM) });
      expect(await readBack(vaultDirectory, customProvider)).toBe(SYNTHETIC_CUSTOM);
      await vault.owners.service.removeForConsumer(customProvider);
    } finally {
      vault.close();
    }
    expect(await readBack(vaultDirectory, customProvider)).toBe('MISSING');
    expect(await readBack(vaultDirectory, deepseek)).toBe(SYNTHETIC_DEEPSEEK);
  });

  it('refuses per-instance secrets and mixed batch writes with SECRET_VAULT_READ_ONLY; the database bytes never change', async () => {
    const location = resolveTestVaultLocation(vaultDirectory);
    const refused: SecretConsumerIdentity[] = [
      { kind: 'mcpServer', vaultSecretId: secretId('mcp.00000000-0000-4000-8000-000000000001') },
      { kind: 'applicationConfiguration', vaultSecretId: secretId('app-config.00000000-0000-4000-8000-000000000002') },
      { kind: 'integration', integrationId: 'github' },
    ];
    const vault = await openEditableTestVault(vaultDirectory);
    const before = digest(location.databasePath);
    try {
      for (const consumer of refused) {
        await expect(vault.owners.service.saveForConsumer({ consumer, value: SecretValue.fromString('synthetic-refused') }), consumer.kind)
          .rejects.toMatchObject({ code: 'READ_ONLY', instructionCode: 'SECRET_VAULT_READ_ONLY' });
        await expect(vault.owners.service.removeForConsumer(consumer), consumer.kind)
          .rejects.toMatchObject({ code: 'READ_ONLY', instructionCode: 'SECRET_VAULT_READ_ONLY' });
      }
      await expect(vault.owners.entries.write({ save: [
        { id: secretId('app-config.00000000-0000-4000-8000-000000000002'), value: SecretValue.fromString('refused') },
        { id: secretId('provider.openai.api-key'), value: SecretValue.fromString('synthetic-batch') },
      ] })).rejects.toMatchObject({ code: 'READ_ONLY', instructionCode: 'SECRET_VAULT_READ_ONLY' });
    } finally {
      vault.close();
    }
    expect(digest(location.databasePath)).toBe(before);
  });

  it('opens editable at runtime initialization and announces it (location and access only)', async () => {
    const lines: string[] = [];
    const runtime = new SecretVaultRuntime({ info: (line) => lines.push(line), warn: (line) => lines.push(line) });
    await runtime.initialize({ kind: 'test', savedKeyFacts: {}, directory: vaultDirectory, access: 'editable' });
    try {
      expect(await runtime.getHealth()).toEqual({ state: 'READY' });
      await runtime.requireOwners().keyrings.addKey('provider.openai.api-key', { label: 'Work', value: SecretValue.fromString(SYNTHETIC_OPENAI) });
      expect(lines).toEqual([`Secret vault: test vault ${vaultDirectory} (editable: provider keys)`]);
    } finally {
      await runtime.close();
    }
    expect(await readBack(vaultDirectory, openai)).toBe(SYNTHETIC_OPENAI);
    expect(lines.join('\n')).not.toContain(SYNTHETIC_OPENAI);
    expect(lines.join('\n')).not.toContain(SYNTHETIC_DEEPSEEK);
  });
});
