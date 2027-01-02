import {
  getCustomLlmProviderStore,
  type CustomLlmProviderStore,
} from "../../llm-management/llm-providers/stores/custom-llm-provider-store.js";
import type { OrganizationNames } from "../../secret-management/keyrings/node-keyrings.js";
import { getSecretVaultRuntime } from "../../secret-management/secret-vault-runtime.js";
import type { RuntimeModelIdentity } from "../domain/runtime-model.js";
import type { NamedRuntimeModelFigures, RuntimeModelFigures, UsageOrganization } from "../domain/usage-figures.js";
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
  organization(identity: RuntimeModelIdentity): UsageOrganization | null;
}>;

const UNREADABLE_ORGANIZATIONS: OrganizationNames = { labels: new Map(), complete: false };

/** Custom providers name themselves only in the settings; a call they served is stored under their ID. */
const needsCustomProviderName = (identity: RuntimeModelIdentity): boolean =>
  isAutobyteusRuntime(identity) && !identity.providerName
  && Boolean(parseTokenUsageCompositeModelValue(identity.modelIdentifier) ?? parseTokenUsageCompositeModelValue(identity.modelValue));

const organizationOf = (providerOrganizationId: string, { labels, complete }: OrganizationNames): UsageOrganization => {
  const label = labels.get(providerOrganizationId);
  return label !== undefined ? { id: providerOrganizationId, label, state: "named" }
    : { id: providerOrganizationId, label: null, state: complete ? "removed" : "unreadable" };
};

/**
 * Names models, providers and organizations. A read that fails costs a name, never a figure; the custom providers and the organizations
 * are asked only when a row needs them.
 */
export class TokenUsageDisplayNames {
  constructor(private readonly sources: Readonly<{
    customProviders?: Pick<CustomLlmProviderStore, "listProviders">;
    organizationNames?: () => Promise<OrganizationNames>;
  }> = {}) {}

  async namesOf(identities: readonly RuntimeModelIdentity[]): Promise<UsageNames> {
    const [context, organizations] = await Promise.all([this.customProviders(identities), this.organizationNames(identities)]);
    return {
      modelName: (identity) => resolveTokenUsageModelDisplayName(identity, context),
      providerName: (identity) => resolveTokenUsageProviderDisplayName(identity, context),
      organization: ({ providerOrganizationId }) => providerOrganizationId ? organizationOf(providerOrganizationId, organizations) : null,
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

  private async organizationNames(identities: readonly RuntimeModelIdentity[]): Promise<OrganizationNames> {
    if (!identities.some(({ providerOrganizationId }) => providerOrganizationId)) return UNREADABLE_ORGANIZATIONS;
    try {
      return await (this.sources.organizationNames ?? (() => getSecretVaultRuntime().requireOwners().keyrings.organizationNames()))();
    } catch {
      return UNREADABLE_ORGANIZATIONS;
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
    organization: names.organization(identity),
  })),
});
