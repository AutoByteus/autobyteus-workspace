import { defineStore } from 'pinia'
import { ref } from 'vue'
import type gql from 'graphql-tag'
import { getApolloClient } from '~/utils/apolloClient'
import {
  GET_APPLICATION_PACKAGES,
  IMPORT_APPLICATION_PACKAGE,
  RELOAD_APPLICATION_PACKAGE,
  REMOVE_APPLICATION_PACKAGE,
} from '~/graphql/applicationPackages'
import {
  ApplicationPackageFileError,
  installApplicationPackageFile,
  type InstalledApplicationFile,
} from '~/services/applications/applicationPackageFileClient'
import { useApplicationStore } from '~/stores/applicationStore'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { isOwnerRefusal } from '~/utils/ownerRefusal'

type DocumentNode = ReturnType<typeof gql>

export type ApplicationPackageSourceKind = 'BUILT_IN' | 'LOCAL_PATH' | 'LISTING' | 'FILE'

export type ApplicationPackageImportSourceKind = 'LOCAL_PATH'

export interface ApplicationPackageListItem {
  packageId: string
  displayName: string
  sourceKind: ApplicationPackageSourceKind
  /** The folder of a folder install. */
  sourceSummary?: string | null
  /** The package file of a file install. */
  fileName?: string | null
  applicationCount: number
  isPlatformOwned: boolean
  isRemovable: boolean
}

export interface ApplicationPackageImportInput {
  sourceKind: ApplicationPackageImportSourceKind
  source: string
}

/**
 * The applications this window's node has installed, as packages: Install from a folder, Install from a file, Reload and
 * Remove (every Remove, whatever the install). Installs from the signed listing are in the listing store. Every
 * operation is an owner action; a refusal for lack of the owner credential sets `notOwner`.
 */
export const useApplicationPackagesStore = defineStore('applicationPackages', () => {
  const applicationPackages = ref<ApplicationPackageListItem[]>([])
  const loading = ref(false)
  const error = ref('')
  const notOwner = ref(false)

  /** After an install, update, reload or removal the catalogs that show applications and their definitions read again. */
  const refreshDependentCatalogs = async (): Promise<void> => {
    const applicationStore = useApplicationStore()
    const agentDefinitionStore = useAgentDefinitionStore()
    const agentTeamDefinitionStore = useAgentTeamDefinitionStore()

    applicationStore.invalidateApplications()
    agentDefinitionStore.invalidateAgentDefinitions()
    agentTeamDefinitionStore.invalidateAgentTeamDefinitions()

    await Promise.all([
      applicationStore.fetchApplications(true),
      agentDefinitionStore.reloadAllAgentDefinitions(),
      agentTeamDefinitionStore.reloadAllAgentTeamDefinitions(),
    ])
  }

  /** Runs one operation with the shared loading and error state; the node's refusal for lack of the owner credential is kept apart. */
  async function run<T>(operation: () => Promise<T>): Promise<T> {
    loading.value = true
    error.value = ''
    try {
      const result = await operation()
      notOwner.value = false
      return result
    } catch (err: any) {
      if (isOwnerRefusal(err)) {
        notOwner.value = true
      } else {
        error.value = err.message
      }
      throw err
    } finally {
      loading.value = false
    }
  }

  async function mutate(mutation: DocumentNode, field: string, variables: Record<string, unknown>): Promise<void> {
    const { data, errors } = await getApolloClient().mutate({ mutation, variables })
    if (errors && errors.length > 0) {
      throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
    }
    applicationPackages.value = (data?.[field] || []) as ApplicationPackageListItem[]
    await refreshDependentCatalogs()
  }

  async function readPackages(): Promise<void> {
    const { data, errors } = await getApolloClient().query({ query: GET_APPLICATION_PACKAGES, fetchPolicy: 'network-only' })
    if (errors && errors.length > 0) {
      throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
    }
    applicationPackages.value = (data?.applicationPackages || []) as ApplicationPackageListItem[]
  }

  const fetchApplicationPackages = (): Promise<void> => run(readPackages)

  const importApplicationPackage = (input: ApplicationPackageImportInput): Promise<void> =>
    run(() => mutate(IMPORT_APPLICATION_PACKAGE, 'importApplicationPackage', { input }))

  const reloadApplicationPackage = (packageId: string): Promise<void> =>
    run(() => mutate(RELOAD_APPLICATION_PACKAGE, 'reloadApplicationPackage', { packageId }))

  const removeApplicationPackage = (packageId: string): Promise<void> =>
    run(() => mutate(REMOVE_APPLICATION_PACKAGE, 'removeApplicationPackage', { packageId }))

  /**
   * Installs a released application file (REQ-016). An application already installed from a file is replaced only with
   * `replace`; without it the node answers `APPLICATION_ALREADY_INSTALLED`, which the caller confirms with the owner.
   */
  async function installFile(file: Blob & { name: string }, replace = false): Promise<InstalledApplicationFile> {
    loading.value = true
    error.value = ''
    try {
      const installed = await installApplicationPackageFile(useWindowNodeContextStore().nodeBaseUrl, file, replace)
      notOwner.value = false
      await readPackages()
      await refreshDependentCatalogs()
      return installed
    } catch (err: any) {
      if (err instanceof ApplicationPackageFileError && (err.code === 'HTTP_401' || err.code === 'HTTP_403')) {
        notOwner.value = true
      } else if (!(err instanceof ApplicationPackageFileError && err.code === 'APPLICATION_ALREADY_INSTALLED')) {
        error.value = err.message
      }
      throw err
    } finally {
      loading.value = false
    }
  }

  function clearError(): void {
    error.value = ''
  }

  return {
    applicationPackages,
    loading,
    error,
    notOwner,
    fetchApplicationPackages,
    importApplicationPackage,
    reloadApplicationPackage,
    removeApplicationPackage,
    installFile,
    refreshDependentCatalogs,
    clearError,
  }
})
