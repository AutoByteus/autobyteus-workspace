import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { getApolloClient } from '~/utils/apolloClient'
import { GetApplicationById, ListApplications } from '~/graphql/queries/applicationQueries'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { useApplicationsCapabilityStore } from '~/stores/applicationsCapabilityStore'

export type ApplicationExecutionResourceKind = 'AGENT' | 'AGENT_TEAM'

export interface ApplicationBundleResource {
  kind: ApplicationExecutionResourceKind
  localId: string
  definitionId: string
}

export interface ApplicationExecutionResourceSlotSummary {
  slotKey: string
  required: boolean
}

export interface ApplicationCatalogEntry {
  __typename?: 'Application'
  id: string
  /** The package the application came from: Settings → Applications finds an installed package's application by it. */
  packageId: string
  name: string
  description?: string | null
  iconAssetPath?: string | null
  executionResourceSlots: ApplicationExecutionResourceSlotSummary[]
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

interface ListApplicationsQueryResult {
  listApplications?: ApplicationCatalogQueryRecord[] | null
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
  executionResourceSlots: [...(application.executionResourceSlots ?? [])].map((slot) => ({
    slotKey: slot.slotKey,
    required: slot.required,
  })),
})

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

  const isApplicationsEnabled = (): boolean => {
    return useApplicationsCapabilityStore().isEnabled
  }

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
    const applicationsCapabilityStore = useApplicationsCapabilityStore()
    await applicationsCapabilityStore.ensureResolved()

    if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
      return []
    }

    if (!applicationsCapabilityStore.isEnabled) {
      applications.value = []
      applicationDetails.value = {}
      loading.value = false
      error.value = null
      hasFetched.value = false
      return []
    }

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
        .sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id))
      applications.value = nextApplications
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
    const applicationsCapabilityStore = useApplicationsCapabilityStore()
    await applicationsCapabilityStore.ensureResolved()

    if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
      return null
    }

    if (!applicationsCapabilityStore.isEnabled) {
      invalidateApplications()
      return null
    }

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
        applications.value = upsertApplicationSummary(applications.value, toCatalogEntry(application)).sort(
          (left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id),
        )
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
    applicationDetails.value = {}
    loading.value = false
    error.value = null
    hasFetched.value = false
  }

  const registerWatchers = (): void => {
    if (watcherRegistered) {
      return
    }

    const applicationsCapabilityStore = useApplicationsCapabilityStore()

    watch(
      () => windowNodeContextStore.bindingRevision,
      () => {
        invalidateApplications()
      },
      { flush: 'sync' },
    )

    watch(
      () => [applicationsCapabilityStore.status, applicationsCapabilityStore.isEnabled] as const,
      ([statusValue, isEnabledValue]) => {
        if (statusValue !== 'resolved' || !isEnabledValue) {
          invalidateApplications()
        }
      },
      { immediate: true, flush: 'sync' },
    )

    watcherRegistered = true
  }

  registerWatchers()

  return {
    applications,
    applicationDetails,
    loading,
    error,
    hasFetched,
    getApplicationById,
    getCatalogEntryById,
    applicationIdOfPackage,
    isApplicationsEnabled,
    fetchApplications,
    fetchApplicationById,
    clearError,
    invalidateApplications,
  }
})
