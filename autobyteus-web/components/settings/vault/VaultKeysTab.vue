<template>
  <div class="flex flex-1 flex-col gap-4" :class="stacked ? 'gap-6' : ''">
    <VaultConnectionLine v-if="connected && (!opened || problem)" @open-sharing="emit('open-sharing')" />
    <div class="flex flex-1 items-stretch gap-6">
      <VaultSideMenu v-if="!opened" :stacked="stacked" :groups="groups" :selected="selected" :label="t('settings.vault.providers')" testid="vault-provider" data-testid="vault-providers" @select="select" />

      <div v-if="!stacked || opened" id="vault-entry" :key="selected" class="min-w-0 flex-1 focus:outline-none lg:sticky lg:top-5 lg:self-start" tabindex="-1">
        <!-- With the bar the name is there, and the actions are where their things are: Add key below the keys, Reload Models beside Models -->
        <h3 v-if="bar" class="sr-only">{{ selectedName }}</h3>
        <div v-else class="flex min-h-11 flex-wrap items-center justify-between gap-3">
          <h3 class="min-w-0 break-words text-lg font-semibold text-gray-900">{{ selectedName }}</h3>
          <div class="flex flex-wrap items-center gap-2">
            <VaultReloadModels v-if="canReload" :runtime="runtime" />
            <button v-if="isCustom" type="button" :class="[linkButton, 'text-red-700 hover:text-red-800']" :disabled="runtime.isDeletingCustomProvider.value" data-testid="delete-custom-provider-button" @click="removeCustom">{{ t('settings.components.settings.ProviderAPIKeyManager.remove_custom_provider') }}</button>
            <!-- Add key, from the list of keys below -->
            <div id="vault-header-actions" class="contents"></div>
          </div>
        </div>

        <div :class="bar ? '' : 'pt-3'" data-testid="vault-detail">
          <VaultNewProvider
            v-if="summary?.isDraft" :draft="runtime.customProviderDraft" :result="runtime.customProviderProbeResult.value" :error="runtime.customProviderError.value"
            :probing="runtime.isProbingCustomProvider.value" :saving="runtime.isSavingCustomProvider.value" :can-probe="runtime.canProbeCustomProvider.value" :can-save="runtime.canSaveCustomProvider.value"
            @update:draft="runtime.updateCustomProviderDraft" @probe="runtime.probeCustomProviderDraft" @save="saveCustom"
          />
          <template v-else-if="summary?.isCustom">
            <p class="break-all text-sm text-gray-600" data-testid="custom-provider-address">{{ summary.baseUrl }}</p>
            <p v-if="connected || node.sharing" class="mt-4 text-xs text-gray-500">{{ t('settings.vault.customStays') }}</p>
            <!-- Its one key: no label, no Add key, no Use. It belongs to this node, also while that is connected. -->
            <div class="vault-secrets mt-4"><VaultSecretRow :key="summary.id" :owner="customOwner!" :secret="customOwner!.secrets[0]!" /></div>
          </template>
          <VaultOptionKeys v-else-if="selected === 'GEMINI'" kind="gemini" :name="selectedName" />
          <VaultOptionKeys v-else-if="selected === 'WEB_SEARCH'" kind="search" :name="selectedName" />
          <p v-else-if="selected === 'OLLAMA'" class="text-sm text-gray-600" data-testid="vault-ollama">{{ t('settings.vault.ollama') }}</p>
          <template v-else>
            <p v-if="selected === 'LMSTUDIO'" class="mb-3 text-sm text-gray-600">{{ t('settings.vault.lmStudio') }}</p>
            <VaultKeyList :key="selected" :keyring="selected" :name="selectedName" />
          </template>
        </div>

        <ProviderModelSection
          v-if="isProvider && !summary?.isDraft" class="mt-6 border-t border-gray-100 pt-5"
          :llm-models="runtime.selectedProviderLlmModels.value" :audio-models="runtime.selectedProviderAudioModels.value" :image-models="runtime.selectedProviderImageModels.value" :video-models="runtime.selectedProviderVideoModels.value"
          :is-loading="runtime.isLoadingModels.value" :is-refreshing="runtime.isRefreshingModels.value || runtime.isReloadingSelectedProvider.value" :has-successful-payload="runtime.catalogHasSuccessfulPayload.value"
          :has-partial-result="runtime.hasPartialModelResult.value" :has-stale-result="runtime.hasStaleModelResult.value" :has-unavailable-source="runtime.hasUnavailableModelSource.value" :error-message="runtime.modelErrorMessage.value"
        ><template v-if="bar && canReload" #actions><VaultReloadModels :runtime="runtime" /></template></ProviderModelSection>
        <button v-if="bar && isCustom" type="button" class="mt-8 w-full !text-red-700" :class="secondaryButton" :disabled="runtime.isDeletingCustomProvider.value" data-testid="delete-custom-provider-button" @click="removeCustom">{{ t('settings.components.settings.ProviderAPIKeyManager.remove_custom_provider') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useVault } from '~/stores/keyVaultStore'
import { useVaultEntry } from '~/composables/settings/useVaultEntry'
import type { useProviderApiKeySectionRuntime } from '~/components/settings/providerApiKey/useProviderApiKeySectionRuntime'
import ProviderModelSection from '~/components/settings/providerApiKey/ProviderModelSection.vue'
import VaultKeyList from './VaultKeyList.vue'
import VaultNewProvider from './VaultNewProvider.vue'
import VaultOptionKeys from './VaultOptionKeys.vue'
import VaultReloadModels from './VaultReloadModels.vue'
import VaultSecretRow from './VaultSecretRow.vue'
import VaultConnectionLine from './VaultConnectionLine.vue'
import VaultSideMenu from './VaultSideMenu.vue'
import type { SecretOwner } from '~/types/keyVault'
import type { Dot } from './vaultMenu'
import { linkButton, secondaryButton } from './vaultStyles'

const props = defineProps<{ runtime: ReturnType<typeof useProviderApiKeySectionRuntime> }>()
const emit = defineEmits<{ (event: 'open-sharing'): void }>()
const { t, node, connected, problem, view, testKeysShown, keyringName } = useVault()

const SERVICES = ['SERPER', 'SERPAPI', 'VERTEX_AI_SEARCH']
const GEMINI_KEYS = ['GEMINI_AI_STUDIO', 'GEMINI_VERTEX_EXPRESS']
const ringDot = (id: string): Dot => { const ring = view(id); return ring.unknown ? 'unknown' : ring.inUse ? 'ready' : ring.keys.length || ring.choiceRemoved ? 'attention' : 'none' }
/** Gemini and Web search work with the active option's key; keys without that are "needs you", never "no key". */
const optionsDot = (active: string | null, ids: string[]): Dot => {
  const dots = ids.map(ringDot)
  if (active && ringDot(active) === 'ready') return 'ready'
  return dots.some((dot) => dot === 'ready' || dot === 'attention') ? 'attention' : active ? ringDot(active) : dots.every((dot) => dot === dots[0]) ? dots[0]! : 'none'
}
const geminiDot = (): Dot => {
  const mode = node.value.geminiMode
  return mode === 'VERTEX_PROJECT' ? 'ready' : optionsDot(mode, GEMINI_KEYS)
}
const dotOf = (item: { id: string; isCustom: boolean; isDraft?: boolean }): Dot => item.isDraft ? 'new' : item.isCustom ? 'ready' : item.id === 'OLLAMA' ? 'noKeyNeeded' : item.id === 'GEMINI' ? geminiDot() : ringDot(item.id)

/** Ollama needs no key: no dot, no words. */
const entry = (id: string, name: string, dot: Dot) => ({ id, name, dot, dotText: ['new', 'noKeyNeeded'].includes(dot) ? undefined : t(`settings.vault.dot.${dot}`) })
const groups = computed(() => [
  { id: 'providers', name: t('settings.vault.providers'), items: props.runtime.allProvidersWithModels.value.map((item) => entry(item.id, item.label, dotOf(item))) },
  { id: 'services', name: t('settings.vault.services'), items: [entry('WEB_SEARCH', t('settings.vault.webSearch'), optionsDot(node.value.searchService, SERVICES))] },
  ...(testKeysShown.value ? [{ id: 'tests', name: t('settings.vault.testKeys'), items: ['TEST_GITHUB', 'TEST_TAVILY'].map((id) => entry(id, keyringName(id), ringDot(id))) }] : []),
])
/** Beside the details the page opens on the provider a link named, otherwise on the first one that has keys. Stacked it opens on the list. */
const firstId = () => props.runtime.allProvidersWithModels.value.find((item) => !item.isDraft && !item.isCustom && ['ready', 'attention'].includes(dotOf(item)))?.id ?? props.runtime.allProvidersWithModels.value[0]?.id ?? ''
const nameOf = (id: string) => groups.value.flatMap((group) => group.items).find((item) => item.id === id)?.name
/** Links also name a key of Gemini or of Web search. */
const resolve = (id: string) => nameOf(id) ? id : SERVICES.includes(id) ? 'WEB_SEARCH' : id.startsWith('GEMINI') ? 'GEMINI' : null
const { bar, stacked, opened, selected, select, gone, become } = useVaultEntry({ tab: 'keys', param: 'provider', resolve, first: firstId, name: (id) => nameOf(id) ?? '', element: (id) => `vault-provider-${id}` })
const summary = computed(() => props.runtime.allProvidersWithModels.value.find((item) => item.id === selected.value) ?? null)
/** A custom provider can't be saved without a key, so there always is one. */
const customOwner = computed<SecretOwner | null>(() => summary.value?.isCustom ? { kind: 'custom', ownerId: summary.value.id, name: summary.value.label, address: summary.value.baseUrl ?? '', secrets: [{ field: 'apiKey', label: null, state: 'set', required: false }] } : null)
const isProvider = computed(() => summary.value !== null)
const isCustom = computed(() => Boolean(summary.value?.isCustom && !summary.value.isDraft))
const canReload = computed(() => isProvider.value && props.runtime.canReloadSelectedProvider.value)
const selectedName = computed(() => nameOf(selected.value) ?? '')
watch(selected, (id, before) => {
  if (before && id !== before) props.runtime.resetCustomProviderDraft()
  if (props.runtime.allProvidersWithModels.value.some((item) => item.id === id)) void props.runtime.selectProvider(id)
}, { immediate: true })
const saveCustom = async () => { await props.runtime.saveCustomProviderDraft(); const id = props.runtime.selectedProviderId.value; if (id && id !== selected.value) become(id) }
const removeCustom = async () => { await props.runtime.deleteCustomProvider(selected.value); if (!summary.value) gone() }
</script>
