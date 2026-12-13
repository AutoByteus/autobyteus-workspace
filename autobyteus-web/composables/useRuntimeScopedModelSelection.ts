import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import type { ChatModelOption } from '~/composables/chat/useChatModelCatalog'
import { computed, ref, watch, type Ref } from 'vue'
import {
  DEFAULT_AGENT_RUNTIME_KIND,
  type AgentRuntimeKind,
} from '~/types/agent/AgentRunConfig'
import {
  useLLMProviderConfigStore,
  type ModelSourceStatus,
  type ProviderWithModels,
} from '~/stores/llmProviderConfig'
import { useRuntimeAvailabilityStore } from '~/stores/runtimeAvailabilityStore'
import { buildModelSelectionGroups } from '~/utils/modelSelectionOptions'
import { modelConfigSchemaFromProviderGroups, type UiModelConfigSchema } from '~/utils/llmConfigSchema'
import type { GroupedOption } from '~/components/agentTeams/SearchableGroupedSelect.vue'

const cloneProviderRows = (rows: ProviderWithModels[]): ProviderWithModels[] =>
  rows.map((row) => ({
    provider: { ...row.provider },
    models: row.models.map((model) => ({
      ...model,
      configSchema:
        model.configSchema && typeof model.configSchema === 'object' && !Array.isArray(model.configSchema)
          ? { ...model.configSchema }
          : model.configSchema ?? null,
    })),
  }))

export type RuntimeProviderSourceStatus = Readonly<{
  providerId: string
  providerName: string
  sources: ModelSourceStatus[]
}>

const cloneProviderSourceStatuses = (
  runtimeKind: string,
  llmStore: ReturnType<typeof useLLMProviderConfigStore>,
): RuntimeProviderSourceStatus[] => llmStore.providerSnapshots(runtimeKind).map((snapshot) => ({
  providerId: snapshot.ownerProvider.id,
  providerName: snapshot.ownerProvider.name,
  sources: snapshot.sources.map((source) => ({ ...source })),
}))

export const normalizeScopedRuntimeKind = (
  runtimeKind: string | null | undefined,
  allowBlankRuntime = false,
): string => {
  const normalized = (runtimeKind || '').trim()
  if (!normalized) {
    return allowBlankRuntime ? '' : DEFAULT_AGENT_RUNTIME_KIND
  }
  return normalized
}

export const resolveEffectiveScopedRuntimeKind = (
  runtimeKind: string | null | undefined,
): AgentRuntimeKind => {
  const normalized = (runtimeKind || '').trim()
  return (normalized || DEFAULT_AGENT_RUNTIME_KIND) as AgentRuntimeKind
}

export const loadRuntimeProviderGroupsForSelection = async (
  runtimeKind: AgentRuntimeKind,
  llmStore = useLLMProviderConfigStore(),
): Promise<ProviderWithModels[]> => {
  await llmStore.fetchProvidersWithModels(runtimeKind)
  await llmStore.ensureMissingDynamicProviders(runtimeKind)
  return cloneProviderRows(llmStore.providersWithModelsForSelection(runtimeKind))
}

export const useRuntimeScopedModelSelection = (params: {
  runtimeKind: Ref<string | null | undefined>
  allowed?: Readonly<Ref<readonly Pick<ChatModelOption, 'runtimeKind' | 'llmModelIdentifier'>[] | null | undefined>>
  inheritedRuntimeKind?: Ref<string | null | undefined>
  allowBlankRuntime?: boolean
  useDefaultRuntimeFallback?: boolean
}) => {
  const llmStore = useLLMProviderConfigStore()
  const runtimeAvailabilityStore = useRuntimeAvailabilityStore()
  const requestedCatalogKinds = ref<Record<string, boolean>>({})

  void runtimeAvailabilityStore.fetchRuntimeAvailabilities().catch((error) => {
    console.error('Failed to fetch runtime availabilities:', error)
  })

  const allowBlankRuntime = computed(() => params.allowBlankRuntime === true)
  const normalizedStoredRuntimeKind = computed(() =>
    normalizeScopedRuntimeKind(params.runtimeKind.value, allowBlankRuntime.value),
  )
  const effectiveRuntimeKind = computed<AgentRuntimeKind | null>(() => {
    const resolved = (params.runtimeKind.value || params.inheritedRuntimeKind?.value || '').trim()
    if (resolved) return resolved as AgentRuntimeKind
    return params.useDefaultRuntimeFallback === false ? null : DEFAULT_AGENT_RUNTIME_KIND
  })

  // Catalog acceptance/error ownership stays in the shared store. All consumers of
  // the selected runtime observe its current publication, including another scope's Retry.
  const selectedCatalog = computed(() => {
    const kind = effectiveRuntimeKind.value
    return kind && requestedCatalogKinds.value[kind] ? llmStore.catalogSnapshot(kind) : null
  })
  const modelLoadError = computed(() => selectedCatalog.value?.state === 'error'
    ? selectedCatalog.value.errorMessage : null)

  const ensureModelsForRuntime = async (runtimeKind: AgentRuntimeKind): Promise<void> => {
    const kind = resolveEffectiveScopedRuntimeKind(runtimeKind)
    requestedCatalogKinds.value[kind] = true
    await llmStore.fetchProvidersWithModels(kind)
    void llmStore.ensureMissingDynamicProviders(kind).catch((error) => {
      console.error(`Failed to discover dynamic models for '${kind}'.`, error)
    })
  }

  const reloadModelsForRuntime = async (runtimeKind: AgentRuntimeKind): Promise<void> => {
    const kind = resolveEffectiveScopedRuntimeKind(runtimeKind)
    requestedCatalogKinds.value[kind] = true
    try {
      await Promise.all([
        runtimeAvailabilityStore.fetchRuntimeAvailability(kind, true),
        llmStore.refreshCatalog(kind),
      ])
      await ensureModelsForRuntime(kind)
    } catch {
      // Each store publishes its own current failure; don't retain a caller-local
      // error that a later accepted catalog or capability response cannot recover.
    }
  }

  const modelListRefreshing = computed(() => selectedCatalog.value?.refreshing === true)
  const modelListRefreshFailed = computed(() => selectedCatalog.value?.refreshError != null)

  /** A model picker opened: the runtime's list is read again in the background; the list shown stays usable (REQ-010). */
  const refreshModelsOnOpen = (): void => {
    const kind = effectiveRuntimeKind.value
    if (kind) void llmStore.refreshCatalog(kind)
  }

  /** "Refresh models" (REQ-011): also re-discovers the AutoByteus runtime's discovered providers. */
  const refreshModels = (): void => {
    const kind = effectiveRuntimeKind.value
    if (kind) void llmStore.refreshModelList(kind)
  }

  watch(
    () => effectiveRuntimeKind.value,
    (runtimeKind) => {
      if (runtimeKind) void runtimeAvailabilityStore.fetchRuntimeAvailability(runtimeKind).catch(() => undefined)
      if (runtimeKind) void ensureModelsForRuntime(runtimeKind).catch(() => undefined)
    },
    { immediate: true },
  )

  const runtimeOptions = computed<Array<{
    value: string
    label: string
    enabled: boolean
  }>>(() => {
    const selectedRuntimeKind = effectiveRuntimeKind.value
    const optionByKind = new Map<string, { value: string; label: string; enabled: boolean }>()

    for (const availability of runtimeAvailabilityStore.availabilities) {
      optionByKind.set(availability.runtimeKind, {
        value: availability.runtimeKind,
        label: agentRuntimeName(availability.runtimeKind),
        enabled: runtimeAvailabilityStore.isRuntimeEnabled(availability.runtimeKind),
      })
    }

    if (selectedRuntimeKind && !optionByKind.has(selectedRuntimeKind)) {
      optionByKind.set(selectedRuntimeKind, {
        value: selectedRuntimeKind,
        label: agentRuntimeName(selectedRuntimeKind),
        enabled: runtimeAvailabilityStore.isRuntimeEnabled(selectedRuntimeKind),
      })
    }

    return Array.from(optionByKind.values()).filter(
      (option) => (option.enabled || selectedRuntimeKind === option.value)
        && (!params.allowed?.value || params.allowed.value.some(choice => choice.runtimeKind === option.value)),
    )
  })

  const isLoadingRuntime = computed(() => Boolean(effectiveRuntimeKind.value
    && runtimeAvailabilityStore.isRuntimePending(effectiveRuntimeKind.value)))
  const isLoadingModels = computed(() => selectedCatalog.value?.state === 'loading' || isLoadingRuntime.value)
  const selectedRuntimeUnavailableReason = computed(() => {
    const kind = effectiveRuntimeKind.value
    if (!kind || isLoadingRuntime.value) return null
    if (runtimeAvailabilityStore.isRuntimeEnabled(kind)) return null
    return runtimeAvailabilityStore.runtimeReason(kind) || 'Runtime is not available in current capabilities.'
  })

  const availableProviderGroups = computed<ProviderWithModels[]>(() => {
    const kind = selectedCatalog.value?.runtimeKind
    if (!kind) return []
    const groups = cloneProviderRows(llmStore.providersWithModelsForSelection(kind))
    if (!params.allowed?.value) return groups
    const ids = new Set(params.allowed.value.filter(choice => choice.runtimeKind === kind).map(choice => choice.llmModelIdentifier))
    return groups.map(group => ({ ...group, models: group.models.filter(model => ids.has(model.modelIdentifier)) }))
      .filter(group => group.models.length)
  })

  const providerSourceStatuses = computed<RuntimeProviderSourceStatus[]>(() =>
    selectedCatalog.value
      ? cloneProviderSourceStatuses(selectedCatalog.value.runtimeKind, llmStore)
      : [],
  )

  const groupedModelOptions = computed<GroupedOption[]>(() => {
    const runtimeKind = effectiveRuntimeKind.value
    if (!runtimeKind) return []
    return buildModelSelectionGroups(availableProviderGroups.value, runtimeKind)
  })

  const modelIdentifiers = computed(() =>
    availableProviderGroups.value.flatMap((providerGroup) =>
      providerGroup.models.map((model) => model.modelIdentifier),
    ),
  )

  const hasModelIdentifier = (modelIdentifier: string | null | undefined): boolean => {
    const normalizedIdentifier = (modelIdentifier || '').trim()
    if (!normalizedIdentifier) {
      return false
    }

    return modelIdentifiers.value.includes(normalizedIdentifier)
  }

  const modelConfigSchemaByIdentifier = (
    modelIdentifier: string | null | undefined,
  ): UiModelConfigSchema | null => modelConfigSchemaFromProviderGroups(
    availableProviderGroups.value, modelIdentifier,
  )

  return {
    availableProviderGroups,
    effectiveRuntimeKind,
    ensureModelsForRuntime,
    groupedModelOptions,
    hasModelIdentifier,
    isLoadingModels,
    isLoadingRuntime,
    modelLoadError,
    modelListRefreshFailed,
    modelListRefreshing,
    modelConfigSchemaByIdentifier,
    modelIdentifiers,
    normalizedStoredRuntimeKind,
    refreshModels,
    refreshModelsOnOpen,
    reloadModelsForRuntime,
    providerSourceStatuses,
    runtimeOptions,
    selectedRuntimeUnavailableReason,
  }
}
