import { SearchClientFactory, SearchProvider, type SearchExecutor } from 'autobyteus-ts';
import { appConfigProvider } from '../../config/app-config-provider.js';
import { getSecretVaultRuntime } from '../../secret-management/secret-vault-runtime.js';
import type { SecretConsumerIdentity } from '../../secret-management/domain/secret-id.js';

const SEARCH_SERVICES = ['serper', 'serpapi', 'vertex_ai_search'] as const;
export type SearchService = (typeof SEARCH_SERVICES)[number];

const searchServiceOf = (value: string): SearchService | null =>
  SEARCH_SERVICES.find((service) => service === value.trim().toLowerCase()) ?? null;

/** Which web search service this node uses, and searching with that service's key in use. */
export class SearchProvisioningService implements SearchExecutor {
  async search(query: string, numResults: number): Promise<string> {
    const service = this.activeService();
    if (!service) throw new Error('SEARCH_PROVIDER_UNSUPPORTED');
    const { value: apiKey, servingConfig } = await getSecretVaultRuntime()
      .requireService()
      .resolveKey(this.consumer(service));
    const factory = SearchClientFactory.getInstance();
    if (service !== 'vertex_ai_search') {
      const provider = service === 'serper' ? SearchProvider.SERPER : SearchProvider.SERPAPI;
      return factory.createSearchClient({ provider, apiKey }).search(query, numResults);
    }
    if (!servingConfig) throw new Error('VERTEX_SEARCH_SERVING_CONFIG_REQUIRED');
    return factory.createSearchClient({ provider: SearchProvider.VERTEX_AI_SEARCH, apiKey, servingConfig })
      .search(query, numResults);
  }

  /** `null`: the owner has chosen none. */
  activeService(): SearchService | null {
    return searchServiceOf(appConfigProvider.config.get('DEFAULT_SEARCH_PROVIDER') ?? '');
  }

  /** Makes a service the active one; refused without a key in use. */
  async use(name: string): Promise<SearchService> {
    const service = searchServiceOf(name);
    if (!service) throw new Error('SEARCH_PROVIDER_UNSUPPORTED');
    const state = await getSecretVaultRuntime().requireService().getStatusForConsumer(this.consumer(service));
    if (state !== 'CONFIGURED') throw new Error('SEARCH_API_KEY_REQUIRED');
    appConfigProvider.config.set('DEFAULT_SEARCH_PROVIDER', service);
    return service;
  }

  /** A node without a chosen service takes this one; a choice stays. */
  async useWhenNoneChosen(service: SearchService): Promise<void> {
    if (this.activeService() === null) await this.use(service);
  }

  private consumer(provider: SearchService): SecretConsumerIdentity {
    return { kind: 'search', providerId: provider, credentialSlot: 'apiKey' };
  }
}

let singleton: SearchProvisioningService | null = null;
export const getSearchProvisioningService = (): SearchProvisioningService => {
  singleton ??= new SearchProvisioningService();
  return singleton;
};
