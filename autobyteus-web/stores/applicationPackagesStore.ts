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
import { useApplicationStore } from '~/stores/applicationStore'
import { useAgentDefinitionStore } from '~/stores/agentDefinitionStore'
import { useAgentTeamDefinitionStore } from '~/stores/agentTeamDefinitionStore'
import { isOwnerRefusal, refusalCodeOf } from '~/utils/ownerRefusal'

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
  /** An absolute path on the node: of an application folder, or of an application's `.tar.gz` file. */
  source: string
  /** The owner agreed to install a package file AutoByteus has not checked. */
  acceptUncheckedFile?: boolean
  /** The owner agreed to replace the application already installed from this folder or from a file. */
  replace?: boolean
}

/** What the node asks before it installs from a package file; it installs nothing until the answer is sent. */
export type ApplicationImportQuestion =
  | { kind: 'unchecked' }
  | { kind: 'replace'; application: { packageId: string; name: string } }

const questionOf = (error: unknown): ApplicationImportQuestion | null => {
  const code = refusalCodeOf(error)
  if (code === 'APPLICATION_FILE_NOT_CHECKED') return { kind: 'unchecked' }
  if (code !== 'APPLICATION_ALREADY_INSTALLED') return null
  const { graphQLErrors } = error as { graphQLErrors?: { extensions?: { application?: { packageId: string; name: string } } }[] }
  const application = graphQLErrors?.[0]?.extensions?.application
  return application ? { kind: 'replace', application } : null
}

/**
 * The applications this window's node has installed, as packages: Install from a folder or a file on the node, Reload and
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

  /**
   * Installs the folder or package file at a path on the node. Resolves to `null` once installed, or to the node's
   * question: asking is not a failure.
   */
  const importApplicationPackage = (input: ApplicationPackageImportInput): Promise<ApplicationImportQuestion | null> =>
    run(async () => {
      try {
        await mutate(IMPORT_APPLICATION_PACKAGE, 'importApplicationPackage', { input })
        return null
      } catch (error) {
        const question = questionOf(error)
        if (question) return question
        throw error
      }
    })

  const reloadApplicationPackage = (packageId: string): Promise<void> =>
    run(() => mutate(RELOAD_APPLICATION_PACKAGE, 'reloadApplicationPackage', { packageId }))

  const removeApplicationPackage = (packageId: string): Promise<void> =>
    run(() => mutate(REMOVE_APPLICATION_PACKAGE, 'removeApplicationPackage', { packageId }))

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
    refreshDependentCatalogs,
    clearError,
  }
})
