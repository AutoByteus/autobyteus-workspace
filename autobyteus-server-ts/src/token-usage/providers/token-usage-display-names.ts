import {
  getCustomLlmProviderStore,
  type CustomLlmProviderStore,
} from "../../llm-management/llm-providers/stores/custom-llm-provider-store.js";
import type { KeyNames } from "../../secret-management/keyrings/node-keyrings.js";
import { getSecretVaultRuntime } from "../../secret-management/secret-vault-runtime.js";
import type { RuntimeModelIdentity } from "../domain/runtime-model.js";
import type { NamedRuntimeModelFigures, RuntimeModelFigures, UsageKey } from "../domain/usage-figures.js";
import {
  EMPTY_TOKEN_USAGE_MODEL_DISPLAY_CONTEXT,
  isAutobyteusRuntime,
  parseTokenUsageCompositeModelValue,
  resolveTokenUsageModelDisplayName,
  resolveTokenUsageProviderDisplayName,
  type TokenUsageModelDisplayContext,
} from "../projections/token-usage-model-display-projection.js";

/** The names of today for the identities that rows are stored under. */
export type UsageNames = Readonly<{
  modelName(identity: RuntimeModelIdentity): string | null;
  providerName(identity: RuntimeModelIdentity): string;
  key(identity: RuntimeModelIdentity): UsageKey | null;
}>;

const UNREADABLE_KEYS: KeyNames = { labels: new Map(), complete: false };

/** Custom providers name themselves only in the settings; a call they served is stored under their ID. */
const needsCustomProviderName = (identity: RuntimeModelIdentity): boolean =>
  isAutobyteusRuntime(identity) && !identity.providerName
  && Boolean(parseTokenUsageCompositeModelValue(identity.modelIdentifier) ?? parseTokenUsageCompositeModelValue(identity.modelValue));

const keyOf = (keyId: string, { labels, complete }: KeyNames): UsageKey => {
  const label = labels.get(keyId);
  return label !== undefined ? { id: keyId, label, state: "named" }
    : { id: keyId, label: null, state: complete ? "removed" : "unreadable" };
};

/**
 * Names models, providers and keys. A read that fails costs a name, never a figure; the custom providers and the keys
 * are asked only when a row needs them.
 */
export class TokenUsageDisplayNames {
  constructor(private readonly sources: Readonly<{
    customProviders?: Pick<CustomLlmProviderStore, "listProviders">;
    keyNames?: () => Promise<KeyNames>;
  }> = {}) {}

  async namesOf(identities: readonly RuntimeModelIdentity[]): Promise<UsageNames> {
    const [context, keys] = await Promise.all([this.customProviders(identities), this.keyNames(identities)]);
    return {
      modelName: (identity) => resolveTokenUsageModelDisplayName(identity, context),
      providerName: (identity) => resolveTokenUsageProviderDisplayName(identity, context),
      key: ({ keyId }) => keyId ? keyOf(keyId, keys) : null,
    };
  }

  /** The figures with every runtime model named. */
  async named<T extends { runtime_models: RuntimeModelFigures[] }>(
    figures: T,
  ): Promise<Omit<T, "runtime_models"> & { runtime_models: NamedRuntimeModelFigures[] }> {
    const names = await this.namesOf(figures.runtime_models.map(({ identity }) => identity));
    return withNames(figures, names);
  }

  private async customProviders(identities: readonly RuntimeModelIdentity[]): Promise<TokenUsageModelDisplayContext> {
    if (!identities.some(needsCustomProviderName)) return EMPTY_TOKEN_USAGE_MODEL_DISPLAY_CONTEXT;
    try {
      const providers = await (this.sources.customProviders ?? getCustomLlmProviderStore()).listProviders();
      return { customProviderNames: new Map(providers.map(({ id, name }) => [id, name] as const)) };
    } catch {
      return { ...EMPTY_TOKEN_USAGE_MODEL_DISPLAY_CONTEXT, providerMapLoadFailed: true };
    }
  }

  private async keyNames(identities: readonly RuntimeModelIdentity[]): Promise<KeyNames> {
    if (!identities.some(({ keyId }) => keyId)) return UNREADABLE_KEYS;
    try {
      return await (this.sources.keyNames ?? (() => getSecretVaultRuntime().requireOwners().keyrings.keyNames()))();
    } catch {
      return UNREADABLE_KEYS;
    }
  }
}

export const withNames = <T extends { runtime_models: RuntimeModelFigures[] }>(
  figures: T,
  names: UsageNames,
): Omit<T, "runtime_models"> & { runtime_models: NamedRuntimeModelFigures[] } => ({
  ...figures,
  runtime_models: figures.runtime_models.map(({ identity, ...row }) => ({
    ...row,
    runtime_kind: identity.runtimeKind,
    model_display_name: names.modelName(identity),
    billing: identity.billing,
    key: names.key(identity),
  })),
});
