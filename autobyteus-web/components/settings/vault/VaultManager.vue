<template>
  <div class="flex h-full flex-1 flex-col overflow-hidden" data-testid="settings-vault-panel">
    <!-- A provider or owner opened as its own page: the bar has the way back; without the bar (768 to 1023 px) it is here. -->
    <div v-if="step && !bar" class="pt-2 md:pt-6" :class="pageSides">
      <button type="button" class="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" data-testid="vault-back" @click="step.up()"><Icon icon="heroicons:arrow-left-20-solid" class="h-5 w-5" aria-hidden="true" />{{ step.parent }}</button>
    </div>
    <div v-show="!step" class="pt-2 md:pt-6" :class="pageSides">
      <!-- The menu beside it already says where this is. -->
      <h2 class="sr-only">{{ t('settings.vault.title') }}</h2>
      <div v-if="node.readable" :class="tabList" role="tablist" :aria-label="t('settings.vault.title')">
        <button
          v-for="(id, index) in TABS" :id="`vault-tab-${id}`" :key="id" type="button" role="tab" :aria-selected="tab === id" aria-controls="vault-panel" :tabindex="tab === id ? 0 : -1"
          :class="tabButton(tab === id)" :data-testid="`vault-tab-${id}`"
          @click="choose(id)" @keydown.right.prevent="move(index, 1)" @keydown.left.prevent="move(index, -1)"
        >{{ t(`settings.vault.tab.${id}`) }}</button>
      </div>
    </div>

    <div v-if="checking && !node.readable" class="py-8 text-center text-sm text-gray-600" role="status">{{ t('settings.vault.loading') }}</div>
    <button v-else-if="node.unavailable" type="button" class="m-4 self-start" :class="secondaryButton" data-testid="vault-retry" @click="checkAgain">{{ t('settings.vault.retry') }}</button>
    <div v-else-if="!node.readable" class="pt-2" :class="pageSides" role="alert" data-testid="vault-unreadable">
     <div class="rounded-lg border border-red-200 bg-red-50 p-5">
      <h3 class="font-medium text-red-900">{{ t('settings.vault.unreadable') }}</h3>
      <p class="mt-1 text-sm text-red-700">{{ t('settings.vault.unreadableReason') }}</p>
      <button type="button" class="mt-4" :class="secondaryButton" :disabled="checking" @click="checkAgain">{{ checking ? t('settings.vault.checking') : t('settings.vault.retry') }}</button>
     </div>
    </div>
    <div v-else id="vault-panel" role="tabpanel" :aria-labelledby="`vault-tab-${tab}`" class="flex flex-1 flex-col overflow-auto pb-6 pt-5 md:pb-8" :class="[pageSides, step ? 'max-lg:pt-3' : '']">
      <template v-if="tab === 'keys'">
        <div v-if="runtime.loading.value" class="flex items-center justify-center gap-3 py-8" role="status"><div class="h-7 w-7 animate-spin rounded-full border-b-2 border-blue-600"></div><span class="text-sm text-gray-600">{{ t('settings.vault.loading') }}</span></div>
        <button v-else-if="runtime.credentialError.value" type="button" class="self-start" :class="secondaryButton" @click="runtime.initialize">{{ t('settings.vault.retry') }}</button>
        <VaultKeysTab v-else :runtime="runtime" @open-sharing="choose('sharing')" />
      </template>
      <template v-else-if="tab === 'sharing'">
        <VaultSharingTab v-if="node.sharingReady" />
        <p v-else-if="loadingSharing" class="py-8 text-center text-sm text-gray-600" role="status">{{ t('settings.vault.checking') }}</p>
        <button v-else type="button" class="self-start" :class="secondaryButton" @click="readSharing">{{ t('settings.vault.retry') }}</button>
      </template>
      <p v-else-if="loadingOthers" class="py-8 text-center text-sm text-gray-600" role="status">{{ t('settings.vault.checking') }}</p>
      <button v-else-if="othersFailed" type="button" class="self-start" :class="secondaryButton" @click="readOthers">{{ t('settings.vault.retry') }}</button>
      <VaultOtherSecretsTab v-else />
    </div>

    <div v-if="message" class="fixed bottom-4 right-4 z-40 max-w-sm rounded-lg p-4 max-md:left-4 text-sm shadow-lg" :class="message.type === 'success' ? 'bg-green-100 text-green-800' : message.type === 'warning' ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800'" :role="message.type === 'error' ? 'alert' : 'status'" data-testid="vault-toast">{{ message.message }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { useSettingsBar, useSettingsLayout } from '~/composables/settings/useSettingsBar'
import { provideKeyVault } from '~/stores/keyVaultStore'
import { useProviderApiKeySectionRuntime } from '~/components/settings/providerApiKey/useProviderApiKeySectionRuntime'
import VaultSharingTab from './VaultSharingTab.vue'
import VaultKeysTab from './VaultKeysTab.vue'
import VaultOtherSecretsTab from './VaultOtherSecretsTab.vue'
import { pageSides, tabButton, tabList } from '../styles/settingsStyles'
import { secondaryButton } from './vaultStyles'

const TABS = ['keys', 'other', 'sharing'] as const
type Tab = typeof TABS[number]
const route = useRoute()
const router = useRouter()
const { step } = useSettingsBar()
const { bar, stacked } = useSettingsLayout()
const { t, node, toast, checking, checkAgain, loadingSharing, readSharing, loadingOthers, othersFailed, readOthers } = provideKeyVault()
const runtime = useProviderApiKeySectionRuntime()
const queryTab = () => (TABS as readonly string[]).includes(String(route.query.tab)) ? route.query.tab as Tab : 'keys'
const tab = ref<Tab>(queryTab())
watch(() => [route.query.tab, route.query.provider, route.query.owner], () => { if (route.path === '/settings') tab.value = queryTab() })
/** Stacked, the address follows the tab, so that Back from an entry leads to the list it was opened from. */
const choose = (id: Tab) => { tab.value = id; if (stacked.value) void router.replace({ path: '/settings', query: { section: 'vault', ...(id === 'keys' ? {} : { tab: id }) } }) }
watch([tab, () => node.value.readable], ([id, readable]) => {
  if (readable && (id === 'sharing' || !node.value.sharingReady)) void readSharing()
  if (readable && id === 'other') void readOthers()
  if (id !== 'keys') runtime.resetCustomProviderDraft()
})
const message = computed(() => toast.value ?? runtime.notification.value)
const move = (index: number, by: number) => { choose(TABS[(index + by + TABS.length) % TABS.length]!); document.getElementById(`vault-tab-${tab.value}`)?.focus() }
/** The keyboard opened over the page: the field that is typed in stays in sight, with its button. */
const showField = () => { const at = document.activeElement; if (stacked.value && at instanceof HTMLInputElement && at.closest('#vault-panel')) at.scrollIntoView({ block: 'center' }) }
onMounted(() => { void checkAgain(); void runtime.initialize(); window.visualViewport?.addEventListener('resize', showField) })
onBeforeUnmount(() => window.visualViewport?.removeEventListener('resize', showField))
</script>
