import { SecretValue } from './secret-value.js';

export const VAULT_KEY_PREFIX = 'vak_';
export type VaultAccessKey = Readonly<{ bearer: SecretValue; fingerprint: string }>;

export const readVaultAccessKey = (text: string): VaultAccessKey | null => {
  const match = /^(vak_[\w-]{43})\.([\w-]{43})$/.exec(text.trim());
  return match ? { bearer: SecretValue.fromString(match[1]!), fingerprint: match[2]! } : null;
};

export const vaultAccessKeyText = (key: VaultAccessKey): string =>
  key.bearer.revealToTrustedConsumer() + '.' + key.fingerprint;
