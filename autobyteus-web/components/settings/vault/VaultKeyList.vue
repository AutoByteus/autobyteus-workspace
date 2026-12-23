<template>
  <section class="vault-keys" :data-testid="`vault-keys-${keyring}`" :aria-label="t('settings.vault.keysOf', { provider: name })">
    <!-- The vault's keys are not known now, or this access key does not cover them -->
    <p v-if="ring.unknown" class="text-sm text-gray-600" data-testid="vault-keys-unknown">{{ t('settings.vault.unknown') }}</p>
    <p v-else-if="!ring.keys.length && connected && !ring.choiceRemoved" class="text-sm text-gray-600" data-testid="vault-keys-none">{{ problem ? t('settings.vault.noKeyOffline', { node: vaultName, provider: name }) : t('settings.vault.noKeyUseOnly', { node: vaultName, provider: name }) }}</p>
    <template v-else>
      <p v-if="ring.choiceRemoved" class="mb-3" :class="amberBox" role="status" data-testid="vault-choice-removed">{{ t('settings.vault.choiceRemovedUnknown', { node: vaultName }) }}</p>
      <p v-else-if="ring.keys.length && !ring.inUse" class="mb-3" :class="amberBox" role="status" data-testid="vault-no-key-in-use">{{ t('settings.vault.noneInUse') }}</p>

      <ul class="vault-rows" :class="connected ? 'divide-y divide-gray-100' : ''">
        <li v-for="key in ring.keys" :key="key.id" class="vault-row" :data-testid="`vault-key-${key.label}`">
          <div v-if="removing === key.id" class="col-span-full" data-testid="vault-remove-confirm">
            <p class="text-sm text-gray-900">{{ t('settings.vault.removeQuestion', { label: key.label }) }}</p>
            <p v-if="removeNote(key)" class="mt-1 text-sm text-gray-600">{{ removeNote(key) }}</p>
            <div class="mt-3 flex gap-2">
              <button type="button" :class="dangerButton" :disabled="busy" data-testid="vault-remove-yes" @click="remove(key)">{{ t('settings.vault.remove') }}</button>
              <button type="button" :class="secondaryButton" @click="removing = null">{{ t('settings.vault.cancel') }}</button>
            </div>
          </div>
          <div v-else class="vault-line">
            <div class="min-w-0" :class="connected ? 'vault-name-wide' : 'vault-name'">
              <p v-if="connected" class="break-words text-sm font-medium leading-6 text-gray-900">{{ key.label }}</p>
              <VaultName v-else :name="key.label" :problem="(label) => labelProblem(key, label)" :rename="(label) => renameKey(keyring, key.id, label)" />
              <p v-if="connected && (key.baseUrl || key.servingConfig)" class="mt-0.5 break-all text-xs text-gray-600">{{ key.baseUrl || key.servingConfig }}</p>
              <p v-if="key.addedAt" class="mt-0.5 text-xs text-gray-500" data-testid="vault-added">{{ t('settings.vault.added', { date: dateText(key.addedAt) }) }}</p>
              <p v-if="ring.ownChoice && key.id === ring.vaultInUse" class="mt-0.5 text-xs text-gray-500" data-testid="vault-others-use">{{ t('settings.vault.inUseThere', { node: vaultName }) }}</p>
            </div>
            <component :is="connected ? 'div' : VaultKeyField" v-bind="connected ? { class: 'vault-state' } : { keyring, current: key, onSaved: saved }">
              <!-- One place says whether this key is in use, or makes it so -->
              <span v-if="key.id === ring.inUse && usedWith" class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600" data-testid="vault-used-with">{{ t('settings.vault.usedWith', { option: usedWith }) }}</span>
              <span v-else-if="key.id === ring.inUse" class="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700" data-testid="vault-in-use"><span class="h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true"></span>{{ t('settings.vault.inUse') }}</span>
              <button v-else type="button" class="w-full" :class="secondaryButton" :disabled="busy" :aria-label="t('settings.vault.useAria', { label: key.label })" data-testid="vault-use" @click="use(key)">{{ t('settings.vault.use') }}</button>
            </component>
            <div v-if="!connected" class="flex h-9 items-center justify-end max-lg:h-11"><button type="button" :class="[linkButton, 'text-red-700 hover:text-red-800']" :disabled="busy" :aria-label="`${t('settings.vault.remove')}: ${key.label}`" data-testid="vault-remove" @click="startRemoving(key)">{{ t('settings.vault.remove') }}</button></div>
          </div>
        </li>
        <li v-for="row in openRows" :key="row.id" class="vault-row"><VaultKeyNewRow :keyring="keyring" :initial-label="row.first ? t('settings.vault.defaultLabel') : undefined" :cancellable="ring.keys.length > 0 || openRows.length > 1" @cancel="closeRow(row.id)" @saved="added(row.id)" /></li>
      </ul>

      <!-- Beside the provider's name, at the right end of the header (VaultKeysTab.vue); below the keys when the bar has the name -->
      <Teleport v-if="!connected" :key="String(bar)" :disabled="bar" defer to="#vault-header-actions"><button type="button" :class="[secondaryButton, bar ? 'mt-1 w-full' : '']" data-testid="vault-add" @click="startAdding"><Icon icon="heroicons:plus-20-solid" class="-ml-1 mr-1 h-4 w-4" aria-hidden="true" />{{ t('settings.vault.add') }}</button></Teleport>

      <p v-if="ring.keys.length > 1" class="mt-3 text-xs text-gray-500" data-testid="vault-use-note">{{ useNote }}</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import { Icon } from '@iconify/vue'
import { useVault } from '~/stores/keyVaultStore'
import { useSettingsLayout } from '~/composables/settings/useSettingsBar'
import type { VaultKey } from '~/types/keyVault'
import VaultKeyField from './VaultKeyField.vue'
import VaultKeyNewRow from './VaultKeyNewRow.vue'
import VaultName from './VaultName.vue'
import { amberBox, dangerButton, linkButton, secondaryButton } from './vaultStyles'

/** The labelled keys of one provider or service: which one is in use, its value (dots, typed over to update it), Use, add, rename (click the label), remove. Connected: the other node's keys, only to use. */
const props = defineProps<{ keyring: string; name: string; /** Gemini's modes and the web-search services: this one's name while another is active. */ usedWith?: string }>()
const { t, node, view, connected, problem, vaultName, busy, useKey, removeKey, renameKey, labelTaken, notify, dateText } = useVault()

const { bar } = useSettingsLayout()
const ring = computed(() => view(props.keyring))
const removing = ref<string | null>(null)
/** The open rows for new keys, each kept by its own ID so that what is typed in it stays. `first`: named "Default". */
const openRows = ref<{ id: number; first: boolean }[]>([])
let lastRowId = 0
const openRow = (first = false) => { openRows.value.push({ id: ++lastRowId, first }) }
const closeRow = (id: number) => { openRows.value = openRows.value.filter((row) => row.id !== id) }
const reset = () => { openRows.value = []; removing.value = null }
watch(() => props.keyring, reset)
watch(connected, reset)
/** Where keys can be added and there is none, there is always a row. */
watchEffect(() => { if (!connected.value && !ring.value.keys.length && !openRows.value.length) openRow(true) })

/** Another node may be connected: an access key was used. */
const shared = computed(() => node.value.sharing && node.value.accessKeys.some((key) => key.lastUse))
const useNote = computed(() => [connected.value ? t('settings.vault.useNoteConnected') : '', t('settings.vault.useNote'), shared.value ? t('settings.vault.useNoteShared') : ''].filter(Boolean).join(' '))
/** Says only what else happens: nothing for a key no node uses. */
const removeNote = (key: VaultKey) => key.id !== ring.value.inUse
  ? shared.value ? t('settings.vault.removeNoteShared') : ''
  : t(shared.value ? 'settings.vault.removeInUseShared' : 'settings.vault.removeInUse', { provider: props.name })
const labelProblem = (key: VaultKey, label: string) => !label ? t('settings.vault.missing.label') : labelTaken(props.keyring, label, key.id) ? t('settings.vault.labelTaken', { label, provider: props.name }) : ''

const startAdding = () => { removing.value = null; openRow() }
const startRemoving = (key: VaultKey) => { removing.value = key.id }
const use = async (key: VaultKey) => { if (await useKey(props.keyring, key.id)) notify(t('settings.vault.nowUses', { provider: props.name, label: key.label })) }
const remove = async (key: VaultKey) => { if (await removeKey(props.keyring, key.id)) { removing.value = null; notify(t('settings.vault.removed', { label: key.label })) } }
const saved = () => notify(t('settings.vault.saved', { provider: props.name }))
const added = (id: number) => { closeRow(id); saved() }
</script>

<!-- The rows of all keys share their columns: name, value, in use / Use / Save, Remove. So every value starts and ends at the same
     place, also while a row has Save. By the width of the list, not of the window: beside the provider list it is often narrow.
     Also for VaultKeyNewRow's row. -->
<style>
.vault-keys { container-type: inline-size; }
.vault-row { padding: 0.75rem 0; }
.vault-row:first-child { padding-top: 0.25rem; }
.vault-line { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.625rem 0.75rem; align-items: start; }
.vault-name, .vault-value { grid-column: 1 / -1; }
.vault-state { display: grid; min-height: 2.25rem; min-width: 5.5rem; align-items: center; justify-items: center; justify-self: start; }
.vault-state > * { grid-area: 1 / 1; }
.vault-mark { display: flex; width: 100%; }
.vault-name-wide { align-self: center; }
@media (max-width: 1023.98px) { .vault-state { min-height: 2.75rem; } }
@container (min-width: 34rem) {
  .vault-rows { display: grid; grid-template-columns: minmax(0, 12rem) minmax(0, 1fr) auto auto; }
  .vault-row, .vault-line { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; column-gap: 0.75rem; }
  .vault-name, .vault-value { grid-column: auto; }
  div.vault-name { padding-top: 0.375rem; }
  .vault-name-wide { grid-column: 1 / 3; }
  .vault-state { justify-self: stretch; }
  .vault-mark { justify-content: center; }
  .vault-state:last-child { grid-column-end: -1; }
  @media (max-width: 1023.98px) { div.vault-name { padding-top: 0.625rem; } }
}
</style>
