import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { getApolloClient } from '~/utils/apolloClient'
import { GetApplicationById, ListApplications } from '~/graphql/queries/applicationQueries'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

export type ApplicationExecutionResourceKind = 'AGENT' | 'AGENT_TEAM'

export interface ApplicationBundleResource {
  kind: ApplicationExecutionResourceKind
  localId: string
  definitionId: string
}

export interface ApplicationCatalogEntry {
  __typename?: 'Application'
  id: string
  /** The package the application came from: the Applications page finds an installed package's application by it. */
  packageId: string
  name: string
  description?: string | null
  iconAssetPath?: string | null
}

/** Why the node refused an installed application (autobyteus-816). */
export type ApplicationRefusal = 'MADE_FOR_OLDER_AUTOBYTEUS' | 'NEEDS_NEWER_AUTOBYTEUS' | 'INVALID'

/**
 * An installed application the node refused (autobyteus-816): it stays in the Installed list with what to do. The
 * source, listing id, file name and removability are the node's registry's; `detail` reaches an owner window only.
 */
export interface UnavailableApplication {
  id: string
  packageId: string
  name: string
  installedVersion: string | null
  sourceKind: 'BUILT_IN' | 'LOCAL_PATH' | 'LISTING' | 'FILE'
  removable: boolean
  listingId: string | null
  fileName: string | null
  refusal: ApplicationRefusal
  detail: string | null
}

export interface ApplicationTechnicalDetails {
  localApplicationId: string
  writable: boolean
  bundleResources: ApplicationBundleResource[]
}

export interface ApplicationDetailRecord extends ApplicationCatalogEntry {
  technicalDetails: ApplicationTechnicalDetails
}

type ApplicationCatalogQueryRecord = ApplicationCatalogEntry

type ApplicationDetailQueryRecord = ApplicationCatalogQueryRecord & {
  localApplicationId: string
  writable: boolean
  bundleResources: ApplicationBundleResource[]
}

type UnavailableApplicationQueryRecord = Omit<UnavailableApplication, 'id' | 'installedVersion' | 'listingId' | 'fileName' | 'detail'> & {
  applicationId: string
  installedVersion?: string | null
  listingId?: string | null
  fileName?: string | null
  detail?: string | null
}

interface ListApplicationsQueryResult {
  listApplications?: ApplicationCatalogQueryRecord[] | null
  listUnavailableApplications?: UnavailableApplicationQueryRecord[] | null
}

interface GetApplicationByIdQueryResult {
  application?: ApplicationDetailQueryRecord | null
}

const toCatalogEntry = (
  application: ApplicationCatalogQueryRecord,
): ApplicationCatalogEntry => ({
  __typename: application.__typename,
  id: application.id,
  packageId: application.packageId,
  name: application.name,
  description: application.description ?? null,
  iconAssetPath: application.iconAssetPath ?? null,
})

const toUnavailableApplication = (application: UnavailableApplicationQueryRecord): UnavailableApplication => ({
  id: application.applicationId,
  packageId: application.packageId,
  name: application.name,
  installedVersion: application.installedVersion ?? null,
  sourceKind: application.sourceKind,
  removable: application.removable,
  listingId: application.listingId ?? null,
  fileName: application.fileName ?? null,
  refusal: application.refusal,
  detail: application.detail ?? null,
})

const byName = (left: { name: string; id: string }, right: { name: string; id: string }): number =>
  left.name.localeCompare(right.name) || left.id.localeCompare(right.id)

const toDetailRecord = (
  application: ApplicationDetailQueryRecord,
): ApplicationDetailRecord => ({
  ...toCatalogEntry(application),
  technicalDetails: {
    localApplicationId: application.localApplicationId,
    writable: application.writable,
    bundleResources: [...(application.bundleResources ?? [])].map((resource) => ({
      kind: resource.kind,
      localId: resource.localId,
      definitionId: resource.definitionId,
    })),
  },
})

const upsertApplicationSummary = (
  applications: ApplicationCatalogEntry[],
  application: ApplicationCatalogEntry,
): ApplicationCatalogEntry[] => {
  const existingIndex = applications.findIndex((entry) => entry.id === application.id)
  if (existingIndex === -1) {
    return [...applications, application]
  }
  const nextApplications = [...applications]
  nextApplications[existingIndex] = application
  return nextApplications
}

export const useApplicationStore = defineStore('application', () => {
  const applications = ref<ApplicationCatalogEntry[]>([])
  /** The installed applications the node refused, read with `applications` (autobyteus-816). */
  const unavailableApplications = ref<UnavailableApplication[]>([])
  const applicationDetails = ref<Record<string, ApplicationDetailRecord>>({})
  const loading = ref(false)
  const error = ref<Error | null>(null)
  const hasFetched = ref(false)
  let watcherRegistered = false
  const windowNodeContextStore = useWindowNodeContextStore()

  const getApplicationById = computed(
    () => (applicationId: string): ApplicationDetailRecord | null =>
      applicationDetails.value[applicationId] ?? null,
  )

  /** An app's detail record, else its catalog entry: names the running and entered apps (autobyteus-732). */
  const getCatalogEntryById = computed(
    () => (applicationId: string): ApplicationCatalogEntry | null =>
      applicationDetails.value[applicationId] ?? applications.value.find((entry) => entry.id === applicationId) ?? null,
  )

  /** The id of the application a package holds, or null while the catalog does not hold it (REQ-001: an installed card opens it). */
  const applicationIdOfPackage = computed(
    () => (packageId: string): string | null =>
      applications.value.find((application) => application.packageId === packageId)?.id ?? null,
  )

  const ensureBackendReady = async (): Promise<void> => {
    const isReady = await windowNodeContextStore.waitForBoundBackendReady()
    if (!isReady) {
      throw new Error(windowNodeContextStore.lastReadyError || 'Bound backend is not ready')
    }
  }

  const hasBindingRevisionChanged = (bindingRevisionAtStart: number): boolean => (
    windowNodeContextStore.bindingRevision !== bindingRevisionAtStart
  )

  const fetchApplications = async (force = false): Promise<ApplicationCatalogEntry[]> => {
    const bindingRevisionAtStart = windowNodeContextStore.bindingRevision

    if (hasFetched.value && !force) {
      return applications.value
    }

    loading.value = true
    error.value = null

    try {
      await ensureBackendReady()

      if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
        return []
      }

      const client = getApolloClient()
      const { data, errors } = await client.query<ListApplicationsQueryResult>({
        query: ListApplications,
        fetchPolicy: force ? 'network-only' : 'cache-first',
      })

      if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
        return []
      }

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      const nextApplications = [...(data.listApplications ?? [])]
        .map((application) => toCatalogEntry(application))
        .sort(byName)
      applications.value = nextApplications
      unavailableApplications.value = (data.listUnavailableApplications ?? []).map(toUnavailableApplication).sort(byName)
      hasFetched.value = true
      return nextApplications
    } catch (cause) {
      if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
        return []
      }

      const nextError = cause instanceof Error ? cause : new Error(String(cause))
      error.value = nextError
      console.error('Failed to fetch applications:', nextError)
      throw nextError
    } finally {
      if (!hasBindingRevisionChanged(bindingRevisionAtStart)) {
        loading.value = false
      }
    }
  }

  const fetchApplicationById = async (
    applicationId: string,
    force = false,
  ): Promise<ApplicationDetailRecord | null> => {
    const normalizedApplicationId = applicationId.trim()
    if (!normalizedApplicationId) {
      return null
    }

    const bindingRevisionAtStart = windowNodeContextStore.bindingRevision

    if (!force) {
      const existing = getApplicationById.value(normalizedApplicationId)
      if (existing) {
        return existing
      }
    }

    loading.value = true
    error.value = null

    try {
      await ensureBackendReady()

      if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
        return null
      }

      const client = getApolloClient()
      const { data, errors } = await client.query<GetApplicationByIdQueryResult>({
        query: GetApplicationById,
        variables: { id: normalizedApplicationId },
        fetchPolicy: 'network-only',
      })

      if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
        return null
      }

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      const application = data.application ? toDetailRecord(data.application) : null
      if (application) {
        applicationDetails.value = {
          ...applicationDetails.value,
          [application.id]: application,
        }
        applications.value = upsertApplicationSummary(applications.value, toCatalogEntry(application)).sort(byName)
      }
      return application
    } catch (cause) {
      if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
        return null
      }

      const nextError = cause instanceof Error ? cause : new Error(String(cause))
      error.value = nextError
      console.error(`Failed to fetch application '${normalizedApplicationId}':`, nextError)
      throw nextError
    } finally {
      if (!hasBindingRevisionChanged(bindingRevisionAtStart)) {
        loading.value = false
      }
    }
  }

  const clearError = (): void => {
    error.value = null
  }

  const invalidateApplications = (): void => {
    applications.value = []
    unavailableApplications.value = []
    applicationDetails.value = {}
    loading.value = false
    error.value = null
    hasFetched.value = false
  }

  const registerWatchers = (): void => {
    if (watcherRegistered) {
      return
    }

    watch(
      () => windowNodeContextStore.bindingRevision,
      () => {
        invalidateApplications()
      },
      { flush: 'sync' },
    )

    watcherRegistered = true
  }

  registerWatchers()

  return {
    applications,
    unavailableApplications,
    applicationDetails,
    loading,
    error,
    hasFetched,
    getApplicationById,
    getCatalogEntryById,
    applicationIdOfPackage,
    fetchApplications,
    fetchApplicationById,
    clearError,
    invalidateApplications,
  }
})
