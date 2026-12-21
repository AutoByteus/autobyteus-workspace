import { LLMProvider } from 'autobyteus-ts/llm/providers.js';
import { keyProblemText } from 'autobyteus-ts/secrets/key-problem.js';
import { MissingApiKeyError } from 'autobyteus-ts/secrets/provider-api-key-error.js';
import type { ProviderApiKeyResolver, ProviderApiKeySlot } from 'autobyteus-ts/secrets/provider-api-key-resolver.js';
import type { ResolvedKey } from 'autobyteus-ts/secrets/resolved-key.js';
import type { SecretValue } from 'autobyteus-ts/secrets/secret-value.js';
import { SecretVaultError } from 'autobyteus-ts/secrets/vault/secret-vault-types.js';
import type { SecretConsumerIdentity } from '../domain/secret-id.js';
import type { RunKeys } from '../run-keys.js';
import type { SecretManagementService } from '../services/secret-management-service.js';

export type ProviderApiKeyResolverSubject =
  | { kind: 'llm' }
  | { kind: 'llmMetadata' }
  | { kind: 'media'; mediaKind: 'audio' | 'image' | 'video' };

/** A run keeps the key it took and learns why it has none (`RunKeys`); other calls take the key in use each time. */
export type ResolvingRun = Readonly<{ runId: string; keys: Pick<RunKeys, 'keyFor' | 'noteRefusedByProvider'> }>;

/** Called with or without a key: a missing one is no problem of the run. */
const worksWithoutKey = (providerId: string): boolean => providerId === LLMProvider.LMSTUDIO;

/**
 * The autobyteus-ts `ProviderApiKeyResolver` over a `SecretManagementService`.
 * It knows nothing about which vault the service reads: the server binds it to
 * its runtime (`runtime-provider-api-key-resolvers.ts`), test setups to the test vault.
 */
export class SecretManagementProviderApiKeyResolver implements ProviderApiKeyResolver {
  /** The key behind each value given out: its address, and which key a refusal means. */
  private readonly keys = new WeakMap<SecretValue, ResolvedKey>();

  constructor(
    private readonly subject: ProviderApiKeyResolverSubject,
    private readonly managementProvider: () => SecretManagementService,
    private readonly run: ResolvingRun | null = null,
  ) {}

  async resolve(providerId: string, slot: ProviderApiKeySlot = 'apiKey'): Promise<SecretValue> {
    try {
      const value = await this.valueFor(providerId, this.consumer(providerId, slot));
      if (!value.revealToTrustedConsumer().trim()) throw new MissingApiKeyError(providerId);
      return value;
    } catch (error) {
      if (!(error instanceof SecretVaultError)) throw error;
      if (error.keyProblem) throw new MissingApiKeyError(providerId, keyProblemText(error.keyProblem), { cause: error });
      if (error.code === 'NOT_FOUND') throw new MissingApiKeyError(providerId);
      throw error;
    }
  }

  baseUrlOf(value: SecretValue): string | undefined {
    return this.keys.get(value)?.baseUrl;
  }

  async noteRefused(value: SecretValue): Promise<void> {
    const key = this.keys.get(value);
    if (key && this.run) await this.run.keys.noteRefusedByProvider(this.run.runId, key);
  }

  private async valueFor(providerId: string, consumer: SecretConsumerIdentity): Promise<SecretValue> {
    const management = this.managementProvider();
    if (!management.keyringOf(consumer)) return management.resolveForUse(consumer);
    if (worksWithoutKey(providerId) && 'problem' in await management.describeKey(consumer)) {
      throw new MissingApiKeyError(providerId);
    }
    const key = this.run
      ? await this.run.keys.keyFor(this.run.runId, consumer)
      : await management.resolveKey(consumer);
    this.keys.set(key.value, key);
    return key.value;
  }

  private consumer(providerId: string, credentialSlot: ProviderApiKeySlot): SecretConsumerIdentity {
    switch (this.subject.kind) {
      case 'llm':
        return { kind: 'llm', providerId, credentialSlot };
      case 'llmMetadata':
        return { kind: 'llmMetadata', providerId, credentialSlot };
      case 'media':
        return {
          kind: 'media',
          mediaKind: this.subject.mediaKind,
          providerId,
          credentialSlot,
        };
    }
  }
}
