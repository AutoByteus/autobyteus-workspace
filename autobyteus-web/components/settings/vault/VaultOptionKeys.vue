<template>
  <!-- Gemini's modes and the web-search services: each with its own keys; one of them is active on this node. -->
  <div class="flex flex-col gap-4" :data-testid="`vault-options-${kind}`">
    <div class="flex flex-wrap items-center gap-3">
      <VaultChoiceTabs v-model="shown" :options="options" :active="active" :label="kind === 'gemini' ? t('settings.vault.geminiModes') : t('settings.vault.searchServices')" />
      <button v-if="shown !== active && ready" type="button" :class="primaryButton" :disabled="busy" data-testid="vault-activate" @click="activate">{{ t('settings.vault.useOption', { option: optionName }) }}</button>
    </div>
    <p v-if="!active && anyKeys" :class="amberBox" role="status" data-testid="vault-choose-option">{{ kind === 'gemini' ? t('settings.vault.geminiChoose') : t('settings.vault.searchChoose') }}</p>
    <form v-if="shown === 'VERTEX_PROJECT'" class="flex flex-col gap-3" novalidate data-testid="vault-vertex-project" @submit.prevent="saveProject">
      <div class="grid gap-3 sm:grid-cols-2">
        <label class="block"><span class="mb-1 block text-xs font-medium text-gray-600">{{ t('settings.components.settings.ProviderAPIKeyManager.vertex_project_id') }}</span><input v-model="project" type="text" :class="field" data-testid="vault-project" /></label>
        <label class="block"><span class="mb-1 block text-xs font-medium text-gray-600">{{ t('settings.components.settings.ProviderAPIKeyManager.vertex_location') }}</span><input v-model="location" type="text" :class="field" :placeholder="t('settings.components.settings.ProviderAPIKeyManager.vertex_location_e_g_us_central1')" data-testid="vault-location" /></label>
      </div>
      <button v-if="projectChanged" type="submit" class="w-fit" :class="primaryButton" :disabled="busy" data-testid="vault-project-save">{{ t('settings.vault.save') }}</button>
    </form>
    <VaultKeyList v-else :key="shown" :keyring="shown" :name="keyringName(shown)" :used-with="shown !== active ? optionName : undefined" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useVault } from '~/stores/keyVaultStore'
import VaultChoiceTabs from './VaultChoiceTabs.vue'
import VaultKeyList from './VaultKeyList.vue'
import { amberBox, field, primaryButton } from './vaultStyles'

const props = defineProps<{ kind: 'gemini' | 'search'; name: string }>()
const { t, node, busy, view, keyringName, setGeminiMode, setSearchService, saveVertexProject, notify } = useVault()
const ids = props.kind === 'gemini' ? ['GEMINI_AI_STUDIO', 'GEMINI_VERTEX_EXPRESS', 'VERTEX_PROJECT'] : ['SERPER', 'SERPAPI', 'VERTEX_AI_SEARCH']
const options = computed(() => ids.map((id) => ({ id, name: t(`settings.vault.option.${id}`) })))
const active = computed(() => props.kind === 'gemini' ? node.value.geminiMode : node.value.searchService)
const hasKeys = (id: string) => id !== 'VERTEX_PROJECT' && view(id).organizations.some((entry) => entry.key)
const anyKeys = computed(() => ids.some(hasKeys))
const linked = useRoute().query.provider
const shown = ref(typeof linked === 'string' && ids.includes(linked) ? linked : active.value ?? ids.find(hasKeys) ?? ids[0]!)
const optionName = computed(() => options.value.find((option) => option.id === shown.value)!.name)
const ready = computed(() => shown.value === 'VERTEX_PROJECT' ? node.value.vertexProject !== null : view(shown.value).ready)
const activate = async () => { if (await (props.kind === 'gemini' ? setGeminiMode : setSearchService)(shown.value)) notify(t('settings.vault.optionActive', { name: props.name, option: optionName.value })) }

const project = ref(node.value.vertexProject?.project ?? '')
const location = ref(node.value.vertexProject?.location ?? '')
const projectChanged = computed(() => Boolean(project.value.trim() && location.value.trim()) && (project.value.trim() !== node.value.vertexProject?.project || location.value.trim() !== node.value.vertexProject?.location))
const saveProject = async () => { if (projectChanged.value && await saveVertexProject(project.value.trim(), location.value.trim())) notify(t('settings.vault.projectSaved')) }
</script>
