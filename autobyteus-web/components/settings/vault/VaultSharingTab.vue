<template>
  <div class="flex flex-col gap-6" data-testid="vault-sharing">
    <!-- Connected: the other node. This node's own keys stay saved and are used again after Disconnect. -->
    <template v-if="connected">
      <div v-if="leaving" :class="amberBox" role="alert" data-testid="vault-disconnect-confirm">
        <p class="font-medium">{{ t('settings.vault.disconnect.question', { node: vaultName }) }}</p>
        <p class="mt-1">{{ t('settings.vault.disconnect.note') }}</p>
        <div class="mt-3 flex flex-wrap gap-2"><button type="button" :class="dangerButton" :disabled="busy" data-testid="vault-disconnect-yes" @click="leave">{{ t('settings.vault.disconnect') }}</button><button type="button" :class="secondaryButton" @click="leaving = false">{{ t('settings.vault.cancel') }}</button></div>
      </div>
      <div v-else-if="connecting" ><VaultConnectForm @close="connecting = false" /></div>
      <VaultConnectionLine v-else>
        <button type="button" :class="secondaryButton" data-testid="vault-edit-connection" @click="connecting = true">{{ t('settings.vault.connect.change') }}</button>
        <button type="button" :class="secondaryButton" :disabled="busy" data-testid="vault-disconnect" @click="leaving = true">{{ t('settings.vault.disconnect') }}</button>
      </VaultConnectionLine>
      <p v-if="missing.length && !leaving" :class="amberBox" data-testid="vault-missing">{{ t('settings.vault.connect.missing', { node: vaultName, providers: names(missing) }) }}</p>
      <p class="text-sm text-gray-500" data-testid="vault-share-not-available">{{ t('settings.vault.share.notWhileConnected') }}</p>
    </template>

    <template v-else>
      <div class="divide-y divide-gray-100">
        <div class="pb-3">
          <div class="flex min-h-9 items-center justify-between gap-4">
            <h3 id="vault-share-title" class="text-sm font-medium text-gray-900">{{ t('settings.vault.share.title') }}</h3>
            <button type="button" role="switch" :aria-checked="node.sharing" aria-labelledby="vault-share-title" :disabled="busy" class="relative inline-flex h-6 w-11 max-lg:before:absolute max-lg:before:-inset-2.5 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 disabled:opacity-60" :class="node.sharing ? 'bg-blue-600' : 'bg-slate-300'" data-testid="vault-share-switch" @click="toggle">
              <span aria-hidden="true" class="inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform" :class="node.sharing ? 'translate-x-5' : 'translate-x-0.5'" />
            </button>
          </div>
          <div v-if="confirming" class="mb-1 mt-2" :class="amberBox" role="alert" data-testid="vault-share-off-confirm">
            <p class="font-medium">{{ t('settings.vault.share.offQuestion') }}</p>
            <p class="mt-1">{{ t('settings.vault.share.offNote') }}</p>
            <div class="mt-3 flex gap-2"><button type="button" :class="dangerButton" :disabled="busy" data-testid="vault-share-off-yes" @click="turnOff">{{ t('settings.vault.share.turnOff') }}</button><button type="button" :class="secondaryButton" @click="confirming = false">{{ t('settings.vault.cancel') }}</button></div>
          </div>
        </div>
        <div v-if="!node.sharing" class="py-3">
          <div class="flex min-h-9 items-center justify-between gap-4">
            <h3 class="text-sm font-medium text-gray-900">{{ t('settings.vault.connect.title') }}</h3>
            <button v-if="!connecting" type="button" :class="secondaryButton" :aria-label="t('settings.vault.connect.title')" data-testid="vault-open-connect" @click="connecting = true">{{ t('settings.vault.connect.connect') }}</button>
          </div>
          <VaultConnectForm v-if="connecting" class="mb-1 mt-1" @close="connecting = false" />
        </div>
      </div>

      <template v-if="node.sharing">
        <section data-testid="vault-addresses">
          <h3 class="text-sm font-semibold text-gray-900">{{ t('settings.vault.address.title') }}</h3>
          <ul class="mt-1 divide-y divide-gray-100">
            <li v-for="entry in node.addresses" :key="entry.address" class="flex items-center justify-between gap-3 py-2.5" :data-testid="`vault-address-${entry.reach}`">
              <div class="min-w-0"><p class="text-xs text-gray-500">{{ t(`settings.vault.address.reach.${entry.reach}`) }}</p><p class="break-all font-mono text-sm text-gray-900 max-sm:text-xs max-sm:leading-5 max-sm:tracking-tight">{{ entry.address }}</p></div>
              <VaultCopy :value="entry.address" :label="t('settings.vault.copyAria', { what: entry.address })" />
            </li>
          </ul>
          <p v-if="node.noOtherComputers" class="mt-2 text-sm text-gray-600" data-testid="vault-address-note">{{ t(`settings.vault.address.only.${node.noOtherComputers}`, { port }) }}</p>
        </section>
        <VaultAccessKeys />
        <p class="text-sm text-gray-500" data-testid="vault-connect-not-available">{{ t('settings.vault.connect.notWhileSharing') }}</p>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useVault } from '~/stores/keyVaultStore'
import VaultAccessKeys from './VaultAccessKeys.vue'
import VaultConnectForm from './VaultConnectForm.vue'
import VaultConnectionLine from './VaultConnectionLine.vue'
import VaultCopy from './VaultCopy.vue'
import { amberBox, dangerButton, secondaryButton } from './vaultStyles'

/** One screen per state (DEC-024): neither, sharing, or connected. Never two of them at once. */
const { t, node, connected, problem, connection, vaultName, busy, names, setSharing, disconnect, notify } = useVault()
const connecting = ref(false)
const confirming = ref(false)
const leaving = ref(false)
watch([connected, () => node.value.sharing], () => { connecting.value = false; confirming.value = false; leaving.value = false })

const port = computed(() => new URL(node.value.addresses[0]?.address ?? 'http://localhost:8001').port)
/** Providers this node has its own key for, but gets none from the other node. */
const missing = computed(() => problem.value ? [] : connection.value?.ownKeysUnused ?? [])
/** Asks only when another node may be connected. */
const toggle = () => { if (!node.value.sharing) void setSharing(true); else if (node.value.accessKeys.some((key) => key.lastUse)) confirming.value = true; else void setSharing(false) }
const turnOff = () => setSharing(false)
/** Forgets the access key, which is shown only once where it was made: so it asks first. */
const leave = async () => { const left = vaultName.value; if (await disconnect()) notify(t('settings.vault.disconnect.done', { node: left })) }
</script>
