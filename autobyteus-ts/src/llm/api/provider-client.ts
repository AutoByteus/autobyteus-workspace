import type { ProviderApiKeyResolver } from '../../secrets/provider-api-key-resolver.js';
import type { SecretValue } from '../../secrets/secret-value.js';

/** What a call needs: the key it uses, what else the client depends on, and how to make the client. */
export type ProviderClientPlan<T> = Readonly<{
  /** `null`: the provider is called without a key. */
  key: SecretValue | null;
  /** The other values the client is made from; another value makes another client. */
  settings: readonly (string | boolean | undefined)[];
  create(): T;
}>;

/**
 * One native provider client per key and address. Each call asks the resolver again, so a key that changed is used
 * from the next call on, and neither a failed lookup nor a client for an old key is kept.
 */
export class ProviderClient<T> {
  private built: { plan: ProviderClientPlan<T>; client: T } | null = null;
  private usedKey: SecretValue | null = null;

  constructor(
    private readonly resolver: ProviderApiKeyResolver,
    private readonly plan: (singleAttempt: boolean) => Promise<ProviderClientPlan<T>>,
  ) {}

  async get(singleAttempt = false): Promise<T> {
    const plan = await this.plan(singleAttempt);
    this.usedKey = plan.key;
    if (!this.built || !sameClient(this.built.plan, plan)) this.built = { plan, client: plan.create() };
    return this.built.client;
  }

  /** The provider refused the key of the last call: the resolver hands out no refused key again. */
  async noteRefusedKey(): Promise<void> {
    const key = this.usedKey;
    this.usedKey = null;
    this.built = null;
    if (key) await this.resolver.noteRefused?.(key);
  }
}

const sameClient = <T>(left: ProviderClientPlan<T>, right: ProviderClientPlan<T>): boolean =>
  left.key?.revealToTrustedConsumer() === right.key?.revealToTrustedConsumer()
  && left.settings.length === right.settings.length
  && left.settings.every((value, index) => value === right.settings[index]);
