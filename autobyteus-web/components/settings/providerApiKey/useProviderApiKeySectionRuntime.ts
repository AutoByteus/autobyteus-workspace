import { storeToRefs } from 'pinia'
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { useLocalization } from '~/composables/useLocalization'
import {
  PROVIDER_SETTINGS_RUNTIME_KIND,
  useLLMProviderConfigStore,
  type CustomLlmProviderDraftInput,
  type CustomLlmProviderProbeResult,
  type ProviderCredentialSetting,
} from '~/stores/llmProviderConfig'

export interface ProviderSummary {
  id: string
  label: string
  isCustom: boolean
  isDraft?: boolean
  baseUrl?: string | null
  apiKeyConfigured: boolean
  catalogMode: ProviderCredentialSetting['provider']['catalogMode']
}

export interface ProviderSectionNotification {
  type: 'success' | 'warning' | 'error'
  message: string
}

const NEW_CUSTOM_PROVIDER_ID = '__new_custom_provider__'

export function useProviderApiKeySectionRuntime() {
  const store = useLLMProviderConfigStore()
  const { t } = useLocalization()
  const {
    providerCredentialSettings,
  } = storeToRefs(store)

  const loading = ref(true)
  const credentialError = ref(false)
  const notification = ref<ProviderSectionNotification | null>(null)
  const selectedProviderId = ref('')
  const customProviderDraft = reactive<CustomLlmProviderDraftInput>({ name: '', baseUrl: '', apiKey: '' })
  const isProbingCustomProvider = ref(false)
  const isSavingCustomProvider = ref(false)
  const isDeletingCustomProvider = ref(false)
  const customProviderProbeResult = ref<CustomLlmProviderProbeResult | null>(null)
  const customProviderError = ref<string | null>(null)
  let draftRevision = 0
  let notificationTimer: ReturnType<typeof setTimeout> | null = null

  const catalog = computed(() => store.catalogSnapshot(PROVIDER_SETTINGS_RUNTIME_KIND))
  const selectedCatalog = computed(() =>
    store.providerSnapshot(PROVIDER_SETTINGS_RUNTIME_KIND, selectedProviderId.value))
  const selectedSources = computed(() => selectedCatalog.value?.sources ?? [])
  const isLoadingModels = computed(() => selectedSources.value.some(source => source.state === 'LOADING')
    || (!selectedCatalog.value && catalog.value.state === 'loading'))
  const isRefreshingModels = computed(() =>
    selectedSources.value.some(source => source.state === 'REFRESHING'))
  const modelErrorMessage = computed(() => selectedSources.value
    .find(source => source.safeMessage)?.safeMessage ?? catalog.value.errorMessage)
  // A discovered provider has one model source (a static provider none): its state alone says partial, stale or unavailable.
  const hasPartialModelResult = computed(() => selectedSources.value.some(source => source.state === 'PARTIAL'))
  const hasStaleModelResult = computed(() => selectedSources.value.some(source =>
    source.state === 'STALE_ERROR' && source.modelCount > 0))
  const hasUnavailableModelSource = computed(() => selectedSources.value.some(source =>
    source.state === 'ERROR' || (source.state === 'STALE_ERROR' && source.modelCount === 0)))
  const selectedCatalogHasTerminalPayload = computed(() => Boolean(selectedCatalog.value)
    && (selectedSources.value.length === 0
      || selectedSources.value.every(source =>
        source.state === 'READY' || source.state === 'PARTIAL' || source.state === 'STALE_ERROR')))
  const selectedRequestKey = computed(() =>
    `${PROVIDER_SETTINGS_RUNTIME_KIND}:${selectedProviderId.value}`)
  const isReloadingSelectedProvider = computed(() =>
    store.providerRequestModeByKey[selectedRequestKey.value] === 'reload')

  const getDraftProviderLabel = () => t('settings.components.settings.ProviderAPIKeyManager.new_custom_provider')
  const modelsForProvider = (providerId: string, kind: 'llm' | 'audio' | 'image' | 'video') => {
    const snapshot = store.providerSnapshot(PROVIDER_SETTINGS_RUNTIME_KIND, providerId)
    if (!snapshot) return []
    if (kind === 'llm') return snapshot.llmModels
    if (kind === 'audio') return snapshot.audioModels
    if (kind === 'image') return snapshot.imageModels
    return snapshot.videoModels
  }
  const allProvidersWithModels = computed<ProviderSummary[]>(() => {
    const providers: ProviderSummary[] = providerCredentialSettings.value.map(setting => ({
      id: setting.provider.id,
      label: setting.provider.name,
      isCustom: setting.provider.isCustom,
      baseUrl: setting.provider.baseUrl ?? null,
      apiKeyConfigured: setting.apiKeyConfigured,
      catalogMode: setting.provider.catalogMode,
    })).sort((left, right) => left.label.localeCompare(right.label))
    providers.push({
      id: NEW_CUSTOM_PROVIDER_ID,
      label: getDraftProviderLabel(),
      isCustom: true,
      isDraft: true,
      baseUrl: null,
      apiKeyConfigured: false,
      catalogMode: 'STATIC',
    })
    return providers
  })

  const selectedProviderSummary = computed(() =>
    allProvidersWithModels.value.find(({ id }) => id === selectedProviderId.value) ?? null)
  const selectedProviderLlmModels = computed(() => modelsForProvider(selectedProviderId.value, 'llm'))
  const selectedProviderAudioModels = computed(() => modelsForProvider(selectedProviderId.value, 'audio'))
  const selectedProviderImageModels = computed(() => modelsForProvider(selectedProviderId.value, 'image'))
  const selectedProviderVideoModels = computed(() => modelsForProvider(selectedProviderId.value, 'video'))
  const canProbeCustomProvider = computed(() => Boolean(
    customProviderDraft.name.trim()
    && customProviderDraft.baseUrl.trim()
    && customProviderDraft.apiKey.trim(),
  ))
  const canSaveCustomProvider = computed(() => Boolean(
    customProviderProbeResult.value
    && !isSavingCustomProvider.value,
  ))
  const canReloadSelectedProvider = computed(() =>
    selectedProviderSummary.value?.catalogMode === 'DISCOVERED'
      && selectedProviderSummary.value?.isDraft !== true)

  const clearNotificationTimer = () => {
    if (notificationTimer) clearTimeout(notificationTimer)
    notificationTimer = null
  }
  const showNotification = (message: string, type: ProviderSectionNotification['type']) => {
    clearNotificationTimer()
    notification.value = { message, type }
    notificationTimer = setTimeout(() => {
      notification.value = null
      notificationTimer = null
    }, 3000)
  }
  const resetCustomProviderProbeState = () => {
    customProviderProbeResult.value = null
    customProviderError.value = null
    draftRevision++
  }
  const resetCustomProviderDraft = () => {
    customProviderDraft.name = ''
    customProviderDraft.baseUrl = ''
    customProviderDraft.apiKey = ''
    resetCustomProviderProbeState()
  }
  const updateCustomProviderDraft = (value: CustomLlmProviderDraftInput) => {
    customProviderDraft.name = value.name
    customProviderDraft.baseUrl = value.baseUrl
    customProviderDraft.apiKey = value.apiKey
    resetCustomProviderProbeState()
  }

  const ensureSelectedDynamicProvider = async (providerId: string) => {
    if (!providerId || providerId === NEW_CUSTOM_PROVIDER_ID) return
    await store.fetchProvidersWithModels(PROVIDER_SETTINGS_RUNTIME_KIND)
    const snapshot = store.providerSnapshot(PROVIDER_SETTINGS_RUNTIME_KIND, providerId)
    if (snapshot?.ownerProvider.catalogMode !== 'DISCOVERED') return
    if (!snapshot.sources.some(source => source.state === 'IDLE')) return
    await store.ensureProviderModelCatalog(PROVIDER_SETTINGS_RUNTIME_KIND, providerId)
  }

  const initialize = async () => {
    loading.value = true
    credentialError.value = false
    try {
      await store.fetchProviderCredentialSettings(true)
    } catch {
      credentialError.value = true
      showNotification(t('settings.components.settings.ProviderAPIKeyManager.failed_to_load_providers_and_models'), 'error')
    } finally {
      loading.value = false
    }
  }

  const selectProvider = async (providerId: string) => {
    selectedProviderId.value = providerId
    try {
      await ensureSelectedDynamicProvider(providerId)
    } catch {
      showNotification(t('settings.components.settings.ProviderAPIKeyManager.failed_to_load_providers_and_models'), 'error')
    }
  }

  const reloadSelectedProvider = async (providerId = selectedProviderId.value) => {
    if (!providerId || providerId === NEW_CUSTOM_PROVIDER_ID) return
    const providerLabel = allProvidersWithModels.value.find(({ id }) => id === providerId)?.label ?? providerId
    try {
      await store.reloadProvider(PROVIDER_SETTINGS_RUNTIME_KIND, providerId)
      showNotification(t('settings.components.settings.ProviderAPIKeyManager.models_reloaded_for_provider', { provider: providerLabel }), 'success')
    } catch (error) {
      showNotification(t('settings.components.settings.ProviderAPIKeyManager.failed_to_reload_models_for_provider', { provider: providerLabel }), 'error')
    }
  }
  const probeCustomProviderDraft = async () => {
    if (!canProbeCustomProvider.value) return
    const revision = draftRevision
    isProbingCustomProvider.value = true
    customProviderError.value = null
    try {
      const result = await store.probeCustomProvider({ ...customProviderDraft })
      if (revision === draftRevision) customProviderProbeResult.value = result
    } catch (error) {
      if (revision !== draftRevision) return
      customProviderProbeResult.value = null
      customProviderError.value = t('settings.components.settings.ProviderAPIKeyManager.failed_to_load_providers_and_models')
    } finally {
      isProbingCustomProvider.value = false
    }
  }

  const saveCustomProviderDraft = async () => {
    if (!canSaveCustomProvider.value) return false
    isSavingCustomProvider.value = true
    customProviderError.value = null
    try {
      const setting = await store.createCustomProvider({ ...customProviderDraft })
      selectedProviderId.value = setting.provider.id
      resetCustomProviderDraft()
      showNotification(t('settings.components.settings.ProviderAPIKeyManager.custom_provider_saved_successfully'), 'success')
      return true
    } catch {
      customProviderError.value = t('settings.components.settings.ProviderAPIKeyManager.failed_to_save_custom_provider')
      showNotification(t('settings.components.settings.ProviderAPIKeyManager.failed_to_save_custom_provider'), 'error')
      return false
    } finally {
      isSavingCustomProvider.value = false
    }
  }

  const deleteCustomProvider = async (providerId = selectedProviderId.value) => {
    const provider = allProvidersWithModels.value.find(({ id }) => id === providerId)
    if (!provider?.isCustom || provider.isDraft) return false
    isDeletingCustomProvider.value = true
    try {
      await store.deleteCustomProvider(providerId)
      selectedProviderId.value = ''
      showNotification(t(
        'settings.components.settings.ProviderAPIKeyManager.custom_provider_deleted_successfully',
        { provider: provider.label },
      ), 'success')
      return true
    } catch (error) {
      showNotification(t(
        'settings.components.settings.ProviderAPIKeyManager.failed_to_delete_custom_provider',
        { provider: provider.label },
      ), 'error')
      return false
    } finally {
      isDeletingCustomProvider.value = false
    }
  }

  onBeforeUnmount(clearNotificationTimer)

  return {
    loading,
    credentialError,
    notification,
    selectedProviderId,
    selectedProviderSummary,
    isLoadingModels,
    isRefreshingModels,
    modelErrorMessage,
    hasPartialModelResult,
    hasStaleModelResult,
    hasUnavailableModelSource,
    catalogHasSuccessfulPayload: selectedCatalogHasTerminalPayload,
    allProvidersWithModels,
    selectedProviderLlmModels,
    selectedProviderAudioModels,
    selectedProviderImageModels,
    selectedProviderVideoModels,
    canReloadSelectedProvider,
    isReloadingSelectedProvider,
    customProviderDraft,
    customProviderProbeResult,
    customProviderError,
    isProbingCustomProvider,
    isSavingCustomProvider,
    isDeletingCustomProvider,
    canProbeCustomProvider,
    canSaveCustomProvider,
    initialize,
    selectProvider,
    reloadSelectedProvider,
    resetCustomProviderDraft,
    updateCustomProviderDraft,
    probeCustomProviderDraft,
    saveCustomProviderDraft,
    deleteCustomProvider,
  }
}
