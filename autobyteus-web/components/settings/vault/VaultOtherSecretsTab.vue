<template>
  <p v-if="!groups.length" class="py-8 text-center text-sm text-gray-500" data-testid="vault-other-secrets">{{ t('settings.vault.other.none') }}</p>
  <!-- The same as API keys: at the left what has secrets, at the right the chosen one. -->
  <div v-else class="flex flex-1 items-stretch gap-6" data-testid="vault-other-secrets">
    <VaultSideMenu v-if="!opened" :stacked="stacked" :groups="groups" :selected="selected" :label="t('settings.vault.tab.other')" testid="vault-owner" data-testid="vault-owners" @select="select" />
    <section v-if="owner && (!stacked || opened)" id="vault-entry" :key="idOf(owner)" tabindex="-1" class="vault-secrets min-w-0 flex-1 focus:outline-none lg:sticky lg:top-5 lg:self-start" aria-labelledby="vault-owner-name" data-testid="vault-owner-detail">
      <!-- As Add key beside a provider's name. A stored Claude sign-in has no page and is not changed here. -->
      <div :class="bar ? '' : 'flex min-h-11 items-center justify-between gap-x-3'">
        <h3 id="vault-owner-name" class="min-w-0 break-words text-lg font-semibold text-gray-900" :class="{ 'sr-only': bar }">{{ owner.kind === 'claude-sign-in' ? t('settings.vault.other.claudeToken') : owner.name }}</h3>
        <!-- One arrow; its words are the tooltip and the name for screen readers. With the bar, the name and so the arrow are there. -->
        <Teleport v-if="owner.kind !== 'claude-sign-in'" :key="String(bar)" :disabled="!bar" defer to="#settings-bar-actions"><NuxtLink :to="linkOf(owner)" class="flex h-8 w-8 max-lg:h-11 max-lg:w-11 max-md:rounded-full max-md:bg-transparent max-md:active:bg-gray-50 flex-shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" :title="t(`settings.vault.other.open.${groupId(owner.kind)}`)" :aria-label="t(`settings.vault.other.open.${groupId(owner.kind)}`)" data-testid="vault-owner-link"><Icon icon="heroicons:arrow-up-right" class="h-4 w-4 max-md:h-5 max-md:w-5" aria-hidden="true" /></NuxtLink></Teleport>
      </div>
      <p v-if="owner.kind === 'claude-sign-in'" class="text-sm text-gray-700" :class="bar ? '' : 'pt-3'">{{ t('settings.vault.other.claudeNote') }}</p>
      <div v-else class="space-y-3" :class="bar ? '' : 'pt-4'"><VaultSecretRow v-for="secret in owner.secrets" :key="secret.field" :owner="owner" :secret="secret" /></div>
      <p class="mt-5 text-xs text-gray-500" data-testid="vault-never-shared">{{ t('settings.vault.other.lead') }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'
import { useApplicationStore } from '~/stores/applicationStore'
import { useVault } from '~/stores/keyVaultStore'
import { useLocalization } from '~/composables/useLocalization'
import { useVaultEntry } from '~/composables/settings/useVaultEntry'
import type { SecretOwner } from '~/types/keyVault'
import VaultSecretRow from './VaultSecretRow.vue'
import VaultSideMenu from './VaultSideMenu.vue'
import type { Dot } from './vaultMenu'

/** The node's other secrets, by kind and then by owner: what exists is decided where the owner is set up, its value can be changed here. */
const { t, node } = useVault()
const { resolvedLocale } = useLocalization()
const applicationStore = useApplicationStore()
const KINDS = ['mcp', 'application', 'integration', 'claude'] as const
const groupId = (kind: SecretOwner['kind']) => kind === 'mcp-server' ? 'mcp' : kind === 'claude-sign-in' ? 'claude' : kind
const idOf = (entry: SecretOwner) => `${groupId(entry.kind)}-${entry.ownerId}`
/** Green: has a value. Amber: a required one is missing. Gray: nothing set, and nothing required. */
const dotOf = ({ secrets }: SecretOwner): Dot => secrets.some((secret) => secret.required && secret.state !== 'set') ? 'attention' : secrets.every((secret) => secret.state !== 'set') && secrets.length ? 'none' : 'ready'
/** The owners as they are shown: applications by their shown name and sorted by it, the other kinds in the node's order. */
const owners = computed((): SecretOwner[] => [
  ...node.value.other.filter((entry) => entry.kind !== 'application'),
  ...node.value.other.filter((entry) => entry.kind === 'application')
    .map((entry) => ({ ...entry, name: applicationStore.nameOf(entry.ownerId, entry.name) }))
    .sort((left, right) => left.name.localeCompare(right.name, String(resolvedLocale.value))),
])
const groups = computed(() => KINDS.map((kind) => ({
  id: kind, name: t(`settings.vault.other.kind.${kind}`),
  items: owners.value.filter((entry) => groupId(entry.kind) === kind).map((entry) => { const dot = dotOf(entry); return { id: idOf(entry), name: kind === 'claude' ? t('settings.vault.other.claudeToken') : entry.name, dot, dotText: t(`settings.vault.other.dot.${dot}`) } }),
})).filter((group) => group.items.length))
const nameOf = (id: string) => groups.value.flatMap((group) => group.items).find((item) => item.id === id)?.name
/** Beside the details the first one is chosen when the tab opens, or when the chosen one is gone. */
const first = () => groups.value[0]?.items[0]?.id ?? ''
const { bar, stacked, opened, selected: asked, select } = useVaultEntry({ tab: 'other', param: 'owner', resolve: (id) => nameOf(id) ? id : null, first, name: (id) => nameOf(id) ?? '', element: (id) => `vault-owner-${id}` })
const selected = computed(() => nameOf(asked.value) || stacked.value ? asked.value : first())
const owner = computed(() => owners.value.find((entry) => idOf(entry) === selected.value) ?? null)
const linkOf = ({ kind, ownerId }: SecretOwner) => {
  const id = encodeURIComponent(ownerId)
  return kind === 'mcp-server' ? `/settings?section=mcp-servers#mcp-server-${id}` : kind === 'application' ? `/applications/${id}` : `/integrations#integration-${id}`
}
</script>
