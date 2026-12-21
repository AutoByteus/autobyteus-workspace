import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { encryptSecretEntry, SECRET_VAULT_DOMAIN_ID_BYTES, SECRET_VAULT_ROOT_KEY_BYTES } from '../../../../src/secrets/vault/secret-vault-crypto.js';
import type { SecretVaultStore } from '../../../../src/secrets/vault/secret-vault-store.js';
import type { SecretVaultMetadataRecord } from '../../../../src/secrets/vault/secret-vault-records.js';
import { readSecretEntry } from '../../../../src/secrets/vault/read-secret-entry.js';
import { secretId } from '../../../../src/secrets/vault/secret-id.js';

const SYNTHETIC = 'synthetic-read-secret-entry-value';
const DEEPSEEK = secretId('provider.deepseek.api-key');

describe('readSecretEntry error contract', () => {
  const rootKey = randomBytes(SECRET_VAULT_ROOT_KEY_BYTES);
  const domain = randomBytes(SECRET_VAULT_DOMAIN_ID_BYTES);
  const read = async (id = DEEPSEEK, damage?: 'nonce' | 'authenticationTag' | 'ciphertext') => {
    const payload = encryptSecretEntry(rootKey, domain, DEEPSEEK, Buffer.from(SYNTHETIC));
    const store = {
      readEntry: async () => id === DEEPSEEK ? { ...payload, secretId: id, ...(damage && { [damage]: Buffer.alloc(1) }) } : null,
    } as SecretVaultStore;
    return readSecretEntry(store, rootKey, { encryptionDomainId: domain } as SecretVaultMetadataRecord, id);
  };

  it('decrypts a stored entry', async () => {
    await expect(read().then((value) => value.revealToTrustedConsumer())).resolves.toBe(SYNTHETIC);
  });

  it('reports an absent entry as NOT_FOUND / SECRET_NOT_FOUND', async () => {
    await expect(read(secretId('provider.openai.api-key')))
      .rejects.toMatchObject({ code: 'NOT_FOUND', instructionCode: 'SECRET_NOT_FOUND' });
  });

  it.each(['nonce', 'authenticationTag', 'ciphertext'] as const)('reports an invalid %s as CORRUPT_VAULT', async field => {
    await expect(read(DEEPSEEK, field)).rejects.toMatchObject({ code: 'CORRUPT_VAULT', instructionCode: 'SECRET_VAULT_CORRUPT' });
  });
});
