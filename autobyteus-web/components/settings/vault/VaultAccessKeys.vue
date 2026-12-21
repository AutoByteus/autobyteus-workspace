<template>
  <section data-testid="vault-access-keys">
    <div class="flex min-h-9 flex-wrap items-center justify-between gap-3">
      <h3 class="text-sm font-semibold text-gray-900">{{ t('settings.vault.access.title') }}</h3>
      <!-- One click, no question (DEC-032) -->
      <button type="button" :class="node.accessKeys.length ? secondaryButton : primaryButton" :disabled="busy" data-testid="vault-access-new" @click="create"><Icon icon="heroicons:plus-20-solid" class="-ml-1 mr-1 h-4 w-4" aria-hidden="true" />{{ t('settings.vault.access.create') }}</button>
    </div>
    <p v-if="!node.accessKeys.length" class="mt-1 text-sm text-gray-600">{{ t('settings.vault.access.none') }}</p>
    <ul v-else class="mt-1 divide-y divide-gray-100">
      <li v-for="key in node.accessKeys" :key="key.id" class="scroll-my-4 py-3" :class="created[key.id] ? '-mx-3 rounded-lg bg-blue-50 px-3' : ''" :data-testid="`vault-access-${key.name}`">
        <div v-if="revoking === key.id" data-testid="vault-revoke-confirm">
          <p class="text-sm text-gray-900">{{ t('settings.vault.access.revokeQuestion', { name: key.name }) }}</p>
          <p v-if="key.lastUse" class="mt-1 text-sm text-gray-600">{{ t('settings.vault.access.revokeNote', { node: key.lastUse.node }) }}</p>
          <div class="mt-3 flex gap-2"><button type="button" :class="dangerButton" :disabled="busy" data-testid="vault-revoke-yes" @click="revoke(key.id)">{{ t('settings.vault.access.revoke') }}</button><button type="button" :class="secondaryButton" @click="revoking = null">{{ t('settings.vault.cancel') }}</button></div>
        </div>
        <template v-else>
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              <VaultName :name="key.name" :problem="(name) => nameProblem(key.id, name)" :rename="(name) => renameAccessKey(key.id, name)" />
              <p v-if="!created[key.id]" class="mt-0.5 break-words text-xs text-gray-500" data-testid="vault-access-use">{{ key.lastUse ? t('settings.vault.access.lastUse', { node: key.lastUse.node, date: dateText(key.lastUse.at) }) : t('settings.vault.access.notUsed') }}</p>
            </div>
            <button type="button" :class="[linkButton, 'text-red-700 hover:text-red-800']" :aria-label="`${t('settings.vault.access.revoke')}: ${key.name}`" data-testid="vault-revoke" @click="revoking = key.id">{{ t('settings.vault.access.revoke') }}</button>
          </div>
          <!-- Only now: gone when this tab is left -->
          <div v-if="created[key.id]" class="mt-2" data-testid="vault-access-created">
            <div class="flex items-center gap-3"><p :id="`vault-created-${key.id}`" class="min-w-0 flex-1 break-all rounded-md border border-blue-100 bg-white px-3 py-2 font-mono text-sm text-gray-900 focus:outline-none" tabindex="-1" data-testid="vault-access-value">{{ created[key.id] }}</p><VaultCopy :value="created[key.id]!" :label="t('settings.vault.access.copyKey')" /></div>
            <p class="mt-2 text-sm text-gray-700">{{ t('settings.vault.access.createdNote') }}</p>
          </div>
        </template>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { nextTick, reactive, ref } from 'vue'
import { Icon } from '@iconify/vue'
import { useVault } from '~/stores/keyVaultStore'
import VaultCopy from './VaultCopy.vue'
import VaultName from './VaultName.vue'
import { dangerButton, linkButton, primaryButton, secondaryButton } from './vaultStyles'

const { t, node, busy, accessKeyTaken, createAccessKey, renameAccessKey, revokeAccessKey, notify, dateText } = useVault()
/** The access keys made since this tab was opened, by id. Nothing else keeps them. */
const created = reactive<Record<string, string>>({})
const revoking = ref<string | null>(null)

const create = async () => {
  const key = await createAccessKey(); if (!key) return
  created[key.id] = key.token; await nextTick()
  const value = document.getElementById(`vault-created-${key.id}`); value?.focus({ preventScroll: true }); value?.closest('li')?.scrollIntoView({ block: 'nearest' })
}
const nameProblem = (id: string, name: string) => !name ? t('settings.vault.access.nameMissing') : accessKeyTaken(name, id) ? t('settings.vault.access.nameTaken', { name }) : ''
const revoke = async (id: string) => { const gone = node.value.accessKeys.find((key) => key.id === id)!.name; if (await revokeAccessKey(id)) { revoking.value = null; delete created[id]; notify(t('settings.vault.access.revoked', { name: gone })) } }
</script>
