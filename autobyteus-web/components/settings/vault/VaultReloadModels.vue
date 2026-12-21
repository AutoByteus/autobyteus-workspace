<template>
  <button type="button" :class="secondaryButton" :disabled="runtime.isLoadingModels.value || runtime.isRefreshingModels.value || runtime.isReloadingSelectedProvider.value" @click="runtime.reloadSelectedProvider()">
    <Icon icon="heroicons:arrow-path-20-solid" class="mr-2 h-4 w-4" :class="{ 'animate-spin': runtime.isReloadingSelectedProvider.value }" aria-hidden="true" />{{ runtime.hasUnavailableModelSource.value || runtime.hasStaleModelResult.value ? t('settings.vault.retry') : t('settings.components.settings.ProviderAPIKeyManager.reload_models') }}
  </button>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useLocalization } from '~/composables/useLocalization'
import type { useProviderApiKeySectionRuntime } from '~/components/settings/providerApiKey/useProviderApiKeySectionRuntime'
import { secondaryButton } from './vaultStyles'

defineProps<{ runtime: ReturnType<typeof useProviderApiKeySectionRuntime> }>()
const { t } = useLocalization()
</script>
