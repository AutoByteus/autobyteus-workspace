<template>
  <section class="vault-keys" :data-testid="`vault-keys-${keyring}`" :aria-label="t('settings.vault.keysOf', { provider: name })">
    <!-- The vault's keys are not known now, or this access key does not cover them -->
    <p v-if="ring.unknown" class="text-sm text-gray-600" data-testid="vault-keys-unknown">{{ t('settings.vault.unknown') }}</p>
    <p v-else-if="!ring.organizations.length && connected && !ring.choiceRemoved" class="text-sm text-gray-600" data-testid="vault-keys-none">{{ problem ? t('settings.vault.noKeyOffline', { node: vaultName, provider: name }) : t('settings.vault.noKeyUseOnly', { node: vaultName, provider: name }) }}</p>
    <template v-else>
      <p v-if="ring.choiceRemoved" class="mb-3" :class="amberBox" role="status" data-testid="vault-choice-removed">{{ t('settings.vault.choiceRemovedUnknown', { node: vaultName }) }}</p>
      <p v-else-if="!ring.inUse && ring.organizations.some((entry) => entry.key)" class="mb-3" :class="amberBox" role="status" data-testid="vault-no-key-in-use">{{ t('settings.vault.noneInUse') }}</p>

      <ul class="vault-rows" :class="connected ? 'divide-y divide-gray-100' : ''">
        <li v-if="headed" class="vault-head" :class="tableHead" aria-hidden="true" data-testid="vault-head"><span>{{ t('usage.column.organization') }}</span><span v-if="!connected">{{ t(`settings.vault.${keyring === 'TEST_GITHUB' ? 'token' : 'apiKey'}`) }}</span></li>
        <li v-for="organization in ring.organizations" :key="organization.id" class="vault-row" :data-testid="`vault-organization-${organization.label}`">
          <div v-if="removing === organization.id" class="col-span-full" data-testid="vault-remove-confirm">
            <p class="text-sm text-gray-900">{{ t(organization.key ? 'settings.vault.removeKeyQuestion' : 'settings.vault.removeOrganizationQuestion', { label: organization.label }) }}</p>
            <p v-if="removeNote(organization)" class="mt-1 text-sm text-gray-600">{{ removeNote(organization) }}</p>
            <div class="mt-3 flex gap-2">
              <button type="button" :class="dangerButton" :disabled="busy" data-testid="vault-remove-yes" @click="remove(organization)">{{ removeText(organization) }}</button>
              <button type="button" :class="secondaryButton" @click="removing = null">{{ t('settings.vault.cancel') }}</button>
            </div>
          </div>
          <div v-else class="vault-line">
            <div class="min-w-0" :class="connected ? 'vault-name-wide' : 'vault-name'">
              <p v-if="connected" class="break-words text-sm font-medium leading-6 text-gray-900">{{ organization.label }}</p>
              <VaultName v-else :name="organization.label" :problem="(label) => labelProblem(organization, label)" :rename="(label) => renameOrganization(keyring, organization.id, label)" />
              <p v-if="connected && (organization.key?.baseUrl || organization.key?.servingConfig)" class="mt-0.5 break-all text-xs text-gray-600">{{ organization.key.baseUrl || organization.key.servingConfig }}</p>
              <p v-if="!organization.key" class="mt-0.5 text-xs" :class="organization.id === ring.inUse ? 'font-medium text-amber-700' : 'text-gray-500'" data-testid="vault-no-key">{{ t('settings.vault.noKey') }}</p>
              <p v-else-if="organization.key.addedAt" class="mt-0.5 text-xs text-gray-500" data-testid="vault-added">{{ t('settings.vault.added', { date: dateText(organization.key.addedAt) }) }}</p>
              <p v-if="ring.ownChoice && organization.id === ring.vaultInUse" class="mt-0.5 text-xs text-gray-500" data-testid="vault-others-use">{{ t('settings.vault.inUseThere', { node: vaultName }) }}</p>
            </div>
            <component :is="connected ? 'div' : VaultKeyField" v-bind="connected ? { class: 'vault-state' } : { keyring, current: organization, start: removedKeyOf === organization.id, onSaved: saved }">
              <!-- One place says whether this organization is in use, or makes it so. Without a key it can't be chosen, but it stays in use. -->
              <span v-if="organization.id === ring.inUse && usedWith" class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600" data-testid="vault-used-with">{{ t('settings.vault.usedWith', { option: usedWith }) }}</span>
              <span v-else-if="organization.id === ring.inUse" class="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium" :class="organization.key ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-800'" data-testid="vault-in-use"><span class="h-1.5 w-1.5 rounded-full" :class="organization.key ? 'bg-green-500' : 'bg-amber-500'" aria-hidden="true"></span>{{ t('settings.vault.inUse') }}</span>
              <button v-else-if="organization.key" type="button" class="w-full" :class="secondaryButton" :disabled="busy" :aria-label="t('settings.vault.useAria', { label: organization.label })" data-testid="vault-use" @click="use(organization)">{{ t('settings.vault.use') }}</button>
            </component>
            <div v-if="!connected" class="flex h-9 items-center justify-end max-lg:h-11"><button type="button" :class="[linkButton, 'text-red-700 hover:text-red-800']" :disabled="busy" :aria-label="`${removeText(organization)}: ${organization.label}`" data-testid="vault-remove" @click="startRemoving(organization)">{{ removeText(organization) }}</button></div>
          </div>
        </li>
        <li v-for="row in openRows" :key="row.id" class="vault-row"><VaultKeyNewRow :keyring="keyring" :initial-label="row.first ? t('settings.vault.defaultLabel') : undefined" :cancellable="ring.organizations.length > 0 || openRows.length > 1" @cancel="closeRow(row.id)" @saved="added(row.id)" /></li>
      </ul>

      <!-- Beside the provider's name, at the right end of the header (VaultKeysTab.vue); below the rows when the bar has the name -->
      <Teleport v-if="!connected" :key="String(bar)" :disabled="bar" defer to="#vault-header-actions"><button type="button" :class="[secondaryButton, bar ? 'mt-1 w-full' : '']" data-testid="vault-add" @click="startAdding"><Icon icon="heroicons:plus-20-solid" class="-ml-1 mr-1 h-4 w-4" aria-hidden="true" />{{ t('settings.vault.add') }}</button></Teleport>

      <p v-if="ring.organizations.length > 1" class="mt-3 text-xs text-gray-500" data-testid="vault-use-note">{{ useNote }}</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import { Icon } from '@iconify/vue'
import { useVault } from '~/stores/keyVaultStore'
import { useSettingsLayout } from '~/composables/settings/useSettingsBar'
import type { VaultOrganization } from '~/types/keyVault'
import VaultKeyField from './VaultKeyField.vue'
import VaultKeyNewRow from './VaultKeyNewRow.vue'
import VaultName from './VaultName.vue'
import { tableHead } from '../styles/settingsStyles'
import { amberBox, dangerButton, linkButton, secondaryButton } from './vaultStyles'

/**
 * The organizations of one provider or service, each with its label and its key: which one is in use, the key (dots, typed over to exchange
 * it), Use, add, rename (click the label), remove. Remove key leaves the organization; without a key, Remove takes the organization itself.
 * Connected: the other node's, only to use.
 */
const props = defineProps<{ keyring: string; name: string; /** Gemini's modes and the web-search services: this one's name while another is active. */ usedWith?: string }>()
const { t, node, view, connected, problem, vaultName, busy, useOrganization, removeKey, removeOrganization, renameOrganization, labelTaken, notify, dateText } = useVault()

const { bar } = useSettingsLayout()
const ring = computed(() => view(props.keyring))
/** The open rows for new organizations, each kept by its own ID so that what is typed in it stays. `first`: named "Default". */
const openRows = ref<{ id: number; first: boolean }[]>([])
let lastRowId = 0
const openRow = (first = false) => { openRows.value.push({ id: ++lastRowId, first }) }
const closeRow = (id: number) => { openRows.value = openRows.value.filter((row) => row.id !== id) }
/** One row is the usual case and needs no headings. */
const headed = computed(() => ring.value.organizations.length + openRows.value.length > 1)
const removing = ref<string | null>(null)
/** Its key was just removed: its empty field has the focus. */
const removedKeyOf = ref<string | null>(null)
const stopRemoving = () => { removing.value = null; removedKeyOf.value = null }
const reset = () => { openRows.value = []; stopRemoving() }
watch(() => props.keyring, reset)
watch(connected, reset)
/** Where one can be added and there is none, there is always a row. */
watchEffect(() => { if (!connected.value && !ring.value.unknown && !ring.value.organizations.length && !openRows.value.length) openRow(true) })

/** Another node may be connected: an access key was used. */
const shared = computed(() => node.value.sharing && node.value.accessKeys.some((key) => key.lastUse))
const useNote = computed(() => [connected.value ? t('settings.vault.useNoteConnected') : '', t('settings.vault.useNote'), shared.value ? t('settings.vault.useNoteShared') : ''].filter(Boolean).join(' '))
const removeText = (organization: VaultOrganization) => t(organization.key ? 'settings.vault.removeKey' : 'settings.vault.remove')
/** Says only what else happens: nothing for one that no node uses, or that has no key any more. */
const removeNote = ({ id, key }: VaultOrganization) => {
  if (!key) return shared.value ? t('settings.vault.removeNoteShared') : ''
  if (id !== ring.value.inUse) return shared.value ? t('settings.vault.removeKeyNoteShared') : ''
  return t(shared.value ? 'settings.vault.removeInUseShared' : 'settings.vault.removeInUse', { provider: props.name })
}
const labelProblem = ({ id }: VaultOrganization, label: string) => !label ? t('settings.vault.missing.label') : labelTaken(props.keyring, label, id) ? t('settings.vault.labelTaken', { label, provider: props.name }) : ''

const startAdding = () => { stopRemoving(); openRow() }
const startRemoving = ({ id }: VaultOrganization) => { stopRemoving(); removing.value = id }
const use = async ({ id, label }: VaultOrganization) => { if (await useOrganization(props.keyring, id)) notify(t('settings.vault.nowUses', { provider: props.name, label })) }
const remove = async ({ id, label, key }: VaultOrganization) => {
  if (!await (key ? removeKey : removeOrganization)(props.keyring, id)) return
  removedKeyOf.value = key ? id : null
  removing.value = null
  notify(t(key ? 'settings.vault.keyRemoved' : 'settings.vault.removed', { label }))
}
const saved = () => notify(t('settings.vault.saved', { provider: props.name }))
const added = (id: number) => { closeRow(id); saved() }
</script>

<!-- The rows of all organizations share their columns: name, value, in use / Use / Save, Remove. So every value starts and ends at the same
     place, also while a row has Save. By the width of the list, not of the window: beside the provider list it is often narrow.
     Also for VaultKeyNewRow's row. -->
<style>
.vault-keys { container-type: inline-size; }
.vault-row { padding: 0.75rem 0; }
.vault-row:first-child, .vault-head + .vault-row { padding-top: 0.25rem; }
.vault-head { display: none; }
.vault-rows .vault-head + .vault-row { border-top-width: 0; }
.vault-line { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0.625rem 0.75rem; align-items: start; }
.vault-name, .vault-value { grid-column: 1 / -1; }
.vault-state { display: grid; min-height: 2.25rem; min-width: 5.5rem; align-items: center; justify-items: center; justify-self: start; }
.vault-state > * { grid-area: 1 / 1; }
.vault-mark { display: flex; width: 100%; }
.vault-name-wide { align-self: center; }
@media (max-width: 1023.98px) { .vault-state { min-height: 2.75rem; } }
@container (min-width: 34rem) {
  .vault-rows { display: grid; grid-template-columns: minmax(0, 12rem) minmax(0, 1fr) auto auto; }
  .vault-head { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; column-gap: 0.75rem; padding-bottom: 0.5rem; }
  .vault-head + .vault-row { padding-top: 0.75rem; }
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
