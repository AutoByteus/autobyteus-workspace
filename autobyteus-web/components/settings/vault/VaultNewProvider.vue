<template>
  <!-- New Provider: name, address and key, then its models, then Save. One button at a time: Save takes the place of Load models once the models are there,
       and goes again when something changes. -->
  <form class="flex flex-col gap-4" novalidate data-testid="vault-new-provider" @submit.prevent="submit">
    <p class="text-sm text-gray-600">{{ t('settings.vault.newProvider.lead') }}</p>
    <label class="block"><span class="mb-1 block text-xs font-medium text-gray-600">{{ t('settings.vault.newProvider.name') }}</span><input :value="draft.name" type="text" :class="field" :disabled="working" data-testid="custom-provider-name" @input="change('name', ($event.target as HTMLInputElement).value)" /></label>
    <label class="block"><span class="mb-1 block text-xs font-medium text-gray-600">{{ t('settings.vault.connect.address') }}</span><input :value="draft.baseUrl" type="text" inputmode="url" spellcheck="false" :class="field" placeholder="https://gateway.example.com/v1" :disabled="working" data-testid="custom-provider-base-url" @input="change('baseUrl', ($event.target as HTMLInputElement).value)" /></label>
    <label class="block"><span class="mb-1 block text-xs font-medium text-gray-600">{{ t('settings.vault.apiKey') }}</span><VaultSecretInput :model-value="draft.apiKey" :disabled="working" testid="custom-provider-key" @update:model-value="change('apiKey', $event)" /></label>
    <p v-if="error" class="text-sm text-red-600" role="alert" data-testid="custom-provider-error">{{ error }}</p>
    <button type="submit" class="w-fit min-w-24" :class="primaryButton" :disabled="working || !(loaded ? canSave : canProbe)" :aria-label="label" :data-testid="loaded ? 'custom-provider-save' : 'custom-provider-load'">
      <span v-if="working" class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-b-white" aria-hidden="true"></span><template v-else>{{ label }}</template>
    </button>
    <section v-if="loaded" class="mt-2 border-t border-gray-100 pt-5" role="status" data-testid="custom-provider-models">
      <h4 class="text-sm font-semibold text-gray-900">{{ t('settings.components.settings.ProviderAPIKeyManager.models') }}</h4>
      <ul v-if="loaded.discoveredModels.length" class="mt-3 grid gap-x-6 gap-y-2 text-sm text-gray-700 sm:grid-cols-2"><li v-for="model in loaded.discoveredModels" :key="model.id" class="min-w-0 break-words">{{ model.name }}</li></ul>
      <p v-else class="mt-2 text-sm text-gray-500">{{ t('settings.vault.newProvider.noModels') }}</p>
    </section>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useVault } from '~/stores/keyVaultStore'
import type { CustomLlmProviderDraftInput, CustomLlmProviderProbeResult } from '~/stores/llmProviderConfig'
import VaultSecretInput from './VaultSecretInput.vue'
import { field, primaryButton } from './vaultStyles'

const props = defineProps<{ draft: CustomLlmProviderDraftInput; result: CustomLlmProviderProbeResult | null; error: string | null; probing: boolean; saving: boolean; canProbe: boolean; canSave: boolean }>()
const emit = defineEmits<{ (event: 'update:draft', value: CustomLlmProviderDraftInput): void; (event: 'probe' | 'save'): void }>()
const { t } = useVault()
const working = computed(() => props.probing || props.saving)
/** The models of what is in the fields now; after a change they must be loaded again. */
const loaded = computed(() => props.result)
const label = computed(() => t(loaded.value ? 'settings.vault.save' : 'settings.vault.newProvider.load'))
const change = (name: keyof CustomLlmProviderDraftInput, value: string) => emit('update:draft', { ...props.draft, [name]: value })
const submit = () => { if (working.value) return; if (loaded.value) { if (props.canSave) emit('save') } else if (props.canProbe) emit('probe') }
</script>
