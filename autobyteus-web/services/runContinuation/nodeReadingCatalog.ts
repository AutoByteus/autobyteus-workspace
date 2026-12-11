import { computed } from 'vue';
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts';
import {
  matchesModelQuery,
  toChatModelOption,
  type ChatCatalogState,
  type ChatModelCatalog,
  type ChatModelGroup,
  type ChatModelOption,
  type ChatRuntimeOption,
} from '~/composables/chat/useChatModelCatalog';
import type { AvailableAgentRuntimesReport, AvailableModel } from '~/types/availableAgentRuntimes';

/** The launch a turn failed on (autobyteus-83): never offered again by the picker. */
export interface FailedLaunch {
  runtimeKind: string;
  llmModelIdentifier: string;
}

const optionOf = (runtimeKind: string, providerName: string, model: AvailableModel): ChatModelOption => toChatModelOption({
  runtimeKind, llmModelIdentifier: model.id, providerName, catalogModel: { modelIdentifier: model.id, name: model.name },
});

/**
 * The models that can run now, as the model menu's rows (autobyteus-83 REQ-009, RI-1): the node's reading, without a model
 * it reports blocked, without the model the turn failed on, and without a runtime or provider whose models it could not read
 * ("unknown: …" holds none). A runtime with no model left is not listed at all.
 */
export const switchableModels = (report: AvailableAgentRuntimesReport, failed: FailedLaunch): ChatModelOption[] => {
  const options: ChatModelOption[] = [];
  for (const entry of report.agentRuntimes) {
    const pools = 'providers' in entry
      ? entry.providers.map((provider) => ({ providerName: provider.provider, models: provider.models }))
      : [{ providerName: agentRuntimeName(entry.runtime), models: entry.models }];
    for (const pool of pools) {
      if (typeof pool.models === 'string') continue;
      for (const model of pool.models) {
        if (model.blocked || (entry.runtime === failed.runtimeKind && model.id === failed.llmModelIdentifier)) continue;
        options.push(optionOf(entry.runtime, pool.providerName, model));
      }
    }
  }
  return options;
};

/**
 * The picker's source for the product's model menu (autobyteus-83 DS-008): the same shape the chat's own catalog has, over a
 * fixed list of models. Nothing is loaded or refreshed here; the list is the node's reading from when the picker opened.
 */
export const nodeReadingCatalog = (options: readonly ChatModelOption[]): ChatModelCatalog => {
  const runtimeKinds = [...new Set(options.map((option) => option.runtimeKind))];
  const runtimes = computed<ChatRuntimeOption[]>(() => runtimeKinds.map((runtimeKind) => ({
    runtimeKind, label: agentRuntimeName(runtimeKind), enabled: true, reason: null,
  })));
  const enabledRuntimeKinds = computed(() => runtimeKinds);
  const modelsOf = (runtimeKind: string) => options.filter((option) => option.runtimeKind === runtimeKind);
  const modelGroups = (runtimeKind: string): ChatModelGroup[] => {
    const groups = new Map<string, ChatModelOption[]>();
    for (const option of modelsOf(runtimeKind)) groups.set(option.providerName, [...(groups.get(option.providerName) ?? []), option]);
    return [...groups.entries()].map(([providerName, models]) => ({ providerName, models }));
  };
  const findModel = (runtimeKind: string, llmModelIdentifier: string): ChatModelOption | null =>
    modelsOf(runtimeKind).find((option) => option.llmModelIdentifier === llmModelIdentifier) ?? null;
  return {
    runtimes,
    enabledRuntimeKinds,
    ensureAvailability: async () => undefined,
    catalogState: (): ChatCatalogState => 'ready',
    ensureCatalog: () => undefined,
    refreshCatalog: () => undefined,
    refreshModelList: () => undefined,
    catalogRefreshing: () => false,
    catalogRefreshFailed: () => false,
    modelGroups,
    modelCount: (runtimeKind) => modelsOf(runtimeKind).length,
    findModel,
    modelLabel: (runtimeKind, llmModelIdentifier) => findModel(runtimeKind, llmModelIdentifier)?.label ?? llmModelIdentifier,
    schemaFor: () => null,
    search: (query, kinds) => {
      const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return terms.length ? options.filter((option) => kinds.includes(option.runtimeKind) && matchesModelQuery(option, terms)) : [];
    },
    isSearching: () => false,
  };
};
