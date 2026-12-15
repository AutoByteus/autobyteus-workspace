import { computed } from 'vue';
import { agentRuntimeName, switchableModels } from '@autobyteus/agent-presentation-contracts';
import {
  matchesModelQuery,
  toChatModelOption,
  type ChatCatalogState,
  type ChatModelCatalog,
  type ChatModelGroup,
  type ChatModelOption,
  type ChatRuntimeOption,
} from '~/composables/chat/useChatModelCatalog';
import type { AvailableAgentRuntimesReport } from '~/types/availableAgentRuntimes';

/** The launch a turn failed on (autobyteus-83): never offered again by the picker. */
export interface FailedLaunch {
  runtimeKind: string;
  llmModelIdentifier: string;
}

/** The shared rule supplies the rows. Labels and menu metadata are the web's. */
export const switchableChatOptions = (report: AvailableAgentRuntimesReport, failed: FailedLaunch): ChatModelOption[] =>
  switchableModels(report, failed).map(({ runtimeKind, llmModelIdentifier, providerName, name }) => toChatModelOption({
    runtimeKind, llmModelIdentifier, providerName, catalogModel: { modelIdentifier: llmModelIdentifier, name },
  }));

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
