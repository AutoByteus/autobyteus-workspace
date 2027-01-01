<template>
  <section class="w-full" data-testid="agent-packages-manager">
    <div class="mb-4">
      <h2 :class="pageTitle">{{ $t('settings.components.settings.AgentPackagesManager.agent_packages') }}</h2>
      <p :class="pageText">
        Link a local package path or paste a GitHub repository URL.
        GitHub packages are installed into app-managed storage, while local paths remain in place.
      </p>
    </div>

    <div v-if="error" class="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {{ error }}
    </div>
    <div
      v-if="successMessage"
      class="mb-3 rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700"
      data-testid="agent-packages-success"
    >
      {{ successMessage }}
    </div>

    <div class="mb-6 border-t border-gray-200">
      <ul class="divide-y divide-gray-100">
        <li
          v-for="pkg in sortedPackages"
          :key="pkg.packageId"
          class="flex items-start justify-between gap-x-4 gap-y-3 py-4 max-md:flex-col"
          :data-testid="`agent-package-row-${pkg.sourceKind.toLowerCase()}`"
        >
          <div class="min-w-0 max-w-full flex-1">
            <div class="truncate text-sm font-semibold text-gray-900" :title="pkg.displayName">
              {{ pkg.displayName }}
            </div>
            <div class="mt-1 text-xs text-gray-500">
              {{ sourceKindLabel(pkg.sourceKind) }} | Shared Agents: {{ pkg.sharedAgentCount }} | Team-local Agents: {{ pkg.teamLocalAgentCount }} | Teams: {{ pkg.agentTeamCount }} | Applications: {{ pkg.applicationCount }}
            </div>
            <div class="mt-1 truncate font-mono text-xs text-gray-500" :title="pkg.path">
              {{ pkg.sourceKind === 'GITHUB_REPOSITORY' ? pkg.source : pkg.path }}
            </div>
            <div
              class="mt-2 text-xs"
              :class="updateStatusClass(pkg.updateInfo.status)"
              :data-testid="`agent-package-update-status-${packageActionKey(pkg.packageId)}`"
            >
              {{ updateStatusLabel(pkg) }}
            </div>
            <div
              v-if="pkg.autoRefresh"
              class="mt-1 text-xs"
              :class="autoRefreshClass(pkg.autoRefresh.state)"
              :title="pkg.autoRefresh.message ?? undefined"
              :data-testid="`agent-package-auto-refresh-${packageActionKey(pkg.packageId)}`"
            >
              {{ autoRefreshLabel(pkg.autoRefresh.state) }}<template v-if="pkg.autoRefresh.message"> — {{ pkg.autoRefresh.message }}</template>
            </div>
          </div>
          <div class="flex shrink-0 flex-wrap items-center gap-2 md:justify-end">
            <span
              class="rounded px-2 py-1 text-xs font-medium"
              :class="pkg.isDefault ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-700'"
            >
              {{ pkg.isDefault ? 'Default' : sourceKindLabel(pkg.sourceKind) }}
            </span>
            <button
              v-if="pkg.updateInfo.canReload"
              type="button"
              :class="secondaryButton"
              :data-testid="`agent-package-reload-button-${packageActionKey(pkg.packageId)}`"
              :disabled="isRowActionDisabled(pkg.packageId)"
              @click="handleReload(pkg.packageId)"
            >
              {{ store.isPackageActionLoading(pkg.packageId) ? 'Reloading...' : 'Reload' }}
            </button>
            <button
              v-if="pkg.sourceKind === 'GITHUB_REPOSITORY' && pkg.updateInfo.canCheck"
              type="button"
              :class="secondaryButton"
              :data-testid="`agent-package-check-button-${packageActionKey(pkg.packageId)}`"
              :disabled="isRowActionDisabled(pkg.packageId) || checkingUpdates"
              @click="handleCheckUpdates(pkg.packageId)"
            >
              {{ checkingUpdates ? 'Checking...' : 'Check again' }}
            </button>
            <button
              v-if="pkg.updateInfo.canUpdate"
              type="button"
              :class="primaryButton"
              :data-testid="`agent-package-update-button-${packageActionKey(pkg.packageId)}`"
              :disabled="isRowActionDisabled(pkg.packageId)"
              @click="handleUpdate(pkg.packageId)"
            >
              {{ store.isPackageActionLoading(pkg.packageId) ? 'Updating...' : 'Update' }}
            </button>
            <button
              v-if="pkg.isRemovable"
              type="button"
              :class="removeButton"
              :disabled="isRowActionDisabled(pkg.packageId)"
              @click="handleRemove(pkg.packageId)"
            >
              Remove
            </button>
          </div>
        </li>
        <li v-if="sortedPackages.length === 0" class="py-6 text-sm text-gray-500">{{ $t('settings.components.settings.AgentPackagesManager.no_agent_packages_configured') }}</li>
      </ul>
    </div>

    <div class="border-t border-gray-200 pt-5">
      <label class="mb-2 block text-sm font-medium text-gray-700" for="agent-package-source">{{ $t('settings.components.settings.AgentPackagesManager.package_path_or_github_url') }}</label>
      <div class="flex gap-2">
        <input
          id="agent-package-source"
          ref="sourceRef"
          v-model.trim="newSource"
          type="text"
          class="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 max-lg:text-base"
          :placeholder="$t('settings.components.settings.AgentPackagesManager.absolute_path_to_agent_package_or')"
          data-testid="agent-package-source-input"
          :disabled="loading"
          @keyup.enter="handleImport"
        />
        <button
          type="button"
          :class="primaryButton"
          data-testid="agent-package-import-button"
          :disabled="loading || newSource.length === 0"
          @click="handleImport"
        >
          {{ loading ? 'Working...' : 'Import Package' }}
        </button>
      </div>
      <GitHubConnectionLine class="mt-3" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import type {
  AgentPackage,
  AgentPackageAutoRefreshState,
  AgentPackageImportSourceKind,
  AgentPackageSourceKind,
  AgentPackageUpdateStatus,
} from '~/stores/agentPackagesStore'
import { useAgentPackagesStore } from '~/stores/agentPackagesStore'
import { useSkillNamesStore } from '~/stores/skillNamesStore'
import GitHubConnectionLine from '~/components/github/GitHubConnectionLine.vue'
import { pageText, pageTitle, primaryButton, removeButton, secondaryButton } from '~/components/settings/styles/settingsStyles'

const store = useAgentPackagesStore()
const { $t } = useNuxtApp()
// Import, update and reload validate skill names; a duplicate opens the conflict pop-up (D-19).
const skillNames = useSkillNamesStore()
const { agentPackages, loading, checkingUpdates, error } = storeToRefs(store)

// A page that needs a package leads here with its address filled in; he imports it himself (autobyteus-927).
const linkedSource = useRoute().query.source
const askedSource = typeof linkedSource === 'string' ? linkedSource : ''
const newSource = ref(askedSource)
const sourceRef = ref<HTMLInputElement | null>(null)
const successMessage = ref('')

const sortedPackages = computed(() =>
  [...agentPackages.value].sort((left, right) => {
    if (left.isDefault) return -1
    if (right.isDefault) return 1
    const displayCompare = left.displayName.localeCompare(right.displayName)
    if (displayCompare !== 0) return displayCompare
    return left.path.localeCompare(right.path)
  }),
)

const sourceKindLabel = (sourceKind: AgentPackageSourceKind): string => {
  switch (sourceKind) {
    case 'BUILT_IN':
      return 'Built-in'
    case 'LOCAL_PATH':
      return 'Local Path'
    case 'GITHUB_REPOSITORY':
      return 'GitHub'
  }
}

const updateStatusLabel = (pkg: AgentPackage): string => {
  if (pkg.sourceKind === 'LOCAL_PATH') {
    return 'Local folder — Reload refreshes it now.'
  }
  return pkg.updateInfo.message
}

/** Whether the server is watching the package folder for definition changes. */
const autoRefreshLabel = (state: AgentPackageAutoRefreshState): string => {
  switch (state) {
    case 'WATCHING':
      return $t('agentPackageDefinitions.package.watching')
    case 'FOLDER_MISSING':
      return $t('agentPackageDefinitions.package.rootMissing')
    default:
      return $t('agentPackageDefinitions.package.unavailable')
  }
}

const autoRefreshClass = (state: AgentPackageAutoRefreshState): string => {
  if (state === 'WATCHING') return 'text-gray-500'
  return state === 'FOLDER_MISSING' ? 'text-red-700' : 'text-amber-700'
}

const updateStatusClass = (status: AgentPackageUpdateStatus): string => {
  switch (status) {
    case 'UPDATE_AVAILABLE':
    case 'UNKNOWN':
      return 'text-amber-700'
    case 'CHECK_FAILED':
    case 'UPDATE_FAILED':
      return 'text-red-700'
    case 'UP_TO_DATE':
      return 'text-green-700'
    default:
      return 'text-gray-500'
  }
}

const packageActionKey = (packageId: string): string =>
  encodeURIComponent(packageId).replace(/%/g, '_')

const isRowActionDisabled = (packageId: string): boolean =>
  loading.value || store.isPackageActionLoading(packageId)

const normalizeImportSource = (value: string): string =>
  /^github\.com\//i.test(value) ? `https://${value}` : value

const detectSourceKind = (value: string): AgentPackageImportSourceKind =>
  /^(https?:\/\/)?(www\.)?github\.com\//i.test(value)
    ? 'GITHUB_REPOSITORY'
    : 'LOCAL_PATH'

onMounted(async () => {
  try {
    await store.fetchAgentPackages()
    if (agentPackages.value.some((pkg) => pkg.sourceKind === 'GITHUB_REPOSITORY')) {
      await store.checkAgentPackageUpdates()
    }
  } catch {
    // Store exposes error state.
  }
  if (askedSource) {
    await nextTick()
    sourceRef.value?.focus()
    sourceRef.value?.scrollIntoView({ block: 'nearest' })
  }
})

const handleImport = async (): Promise<void> => {
  if (!newSource.value) {
    return
  }

  successMessage.value = ''
  store.clearError()

  try {
    const normalizedSource = normalizeImportSource(newSource.value)
    await skillNames.runWithSkillNameChecks(() => store.importAgentPackage({
      sourceKind: detectSourceKind(normalizedSource),
      source: normalizedSource,
    }))
    successMessage.value = 'Agent package imported.'
    newSource.value = ''
  } catch {
    // Store exposes error state.
  }
}

const handleReload = async (packageId: string): Promise<void> => {
  successMessage.value = ''
  store.clearError()

  try {
    await skillNames.runWithSkillNameChecks(() => store.reloadAgentPackage(packageId))
    successMessage.value = 'Agent package reloaded.'
  } catch {
    // Store exposes error state.
  }
}

const handleCheckUpdates = async (packageId?: string): Promise<void> => {
  successMessage.value = ''
  store.clearError()

  try {
    await store.checkAgentPackageUpdates(packageId ? [packageId] : undefined)
    successMessage.value = 'Agent package update status refreshed.'
  } catch {
    // Store exposes error state.
  }
}

const handleUpdate = async (packageId: string): Promise<void> => {
  successMessage.value = ''
  store.clearError()

  try {
    await skillNames.runWithSkillNameChecks(() => store.updateAgentPackage(packageId))
    successMessage.value = 'Agent package updated.'
  } catch {
    // Store exposes error state.
  }
}

const handleRemove = async (packageId: string): Promise<void> => {
  successMessage.value = ''
  store.clearError()

  try {
    await store.removeAgentPackage(packageId)
    successMessage.value = 'Agent package removed.'
  } catch {
    // Store exposes error state.
  }
}
</script>
