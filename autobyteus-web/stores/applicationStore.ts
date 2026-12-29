import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { ApplicationTranslations } from '@autobyteus/application-sdk-contracts'
import { getApolloClient } from '~/utils/apolloClient'
import { GetApplicationById, ListApplications } from '~/graphql/queries/applicationQueries'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { applicationTextOf } from '~/utils/application/applicationText'

export type ApplicationExecutionResourceKind = 'AGENT' | 'AGENT_TEAM'

export interface ApplicationBundleResource {
  kind: ApplicationExecutionResourceKind
  localId: string
  definitionId: string
}

/** An application as the window shows it: `name` and `description` are in AutoByteus's language (autobyteus-1001). */
export interface ApplicationCatalogEntry {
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
 * `name` is in AutoByteus's language, as a runnable application's.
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
  /** The manifest's own name: only the application's page gets it, whatever AutoByteus's language is. */
  manifestName: string
  technicalDetails: ApplicationTechnicalDetails
}

/** What the node sent: the manifest's own texts and their translations. It stays inside the store, which returns only shown applications. */
type NodeRecord<Shown> = Shown & { translations: ApplicationTranslations | null }

type ApplicationCatalogQueryRecord = NodeRecord<ApplicationCatalogEntry>

type ApplicationDetailQueryRecord = ApplicationCatalogQueryRecord & {
  localApplicationId: string
  writable: boolean
  bundleResources: ApplicationBundleResource[]
}

type UnavailableApplicationQueryRecord = Omit<NodeRecord<UnavailableApplication>, 'id' | 'installedVersion' | 'listingId' | 'fileName' | 'detail'> & {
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

const toCatalogRecord = (
  application: ApplicationCatalogQueryRecord,
): NodeRecord<ApplicationCatalogEntry> => ({
  id: application.id,
  packageId: application.packageId,
  name: application.name,
  description: application.description ?? null,
  translations: application.translations,
  iconAssetPath: application.iconAssetPath ?? null,
})

const toUnavailableRecord = (application: UnavailableApplicationQueryRecord): NodeRecord<UnavailableApplication> => ({
  id: application.applicationId,
  packageId: application.packageId,
  name: application.name,
  translations: application.translations,
  installedVersion: application.installedVersion ?? null,
  sourceKind: application.sourceKind,
  removable: application.removable,
  listingId: application.listingId ?? null,
  fileName: application.fileName ?? null,
  refusal: application.refusal,
  detail: application.detail ?? null,
})

const byName = (locale: string) => (left: { name: string; id: string }, right: { name: string; id: string }): number =>
  left.name.localeCompare(right.name, locale) || left.id.localeCompare(right.id)

const toShownEntry = ({ translations, ...record }: NodeRecord<ApplicationCatalogEntry>, locale: string): ApplicationCatalogEntry => {
  const { name, description } = applicationTextOf({ name: record.name, description: record.description ?? null, translations }, locale)
  return { ...record, name, description }
}

const toShownUnavailable = ({ translations, ...record }: NodeRecord<UnavailableApplication>, locale: string): UnavailableApplication => ({
  ...record,
  name: applicationTextOf({ name: record.name, description: null, translations }, locale).name,
})

type DetailRecord = NodeRecord<ApplicationCatalogEntry> & Pick<ApplicationDetailRecord, 'technicalDetails'>

const toDetailRecord = (
  application: ApplicationDetailQueryRecord,
): DetailRecord => ({
  ...toCatalogRecord(application),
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
  applications: NodeRecord<ApplicationCatalogEntry>[],
  application: NodeRecord<ApplicationCatalogEntry>,
): NodeRecord<ApplicationCatalogEntry>[] => {
  const existingIndex = applications.findIndex((entry) => entry.id === application.id)
  if (existingIndex === -1) {
    return [...applications, application]
  }
  const nextApplications = [...applications]
  nextApplications[existingIndex] = application
  return nextApplications
}

export const useApplicationStore = defineStore('application', () => {
  const applicationRecords = ref<NodeRecord<ApplicationCatalogEntry>[]>([])
  const unavailableApplicationRecords = ref<NodeRecord<UnavailableApplication>[]>([])
  const applicationDetailRecords = ref<Record<string, DetailRecord>>({})
  const loading = ref(false)
  const error = ref<Error | null>(null)
  const hasFetched = ref(false)
  let watcherRegistered = false
  const windowNodeContextStore = useWindowNodeContextStore()

  /** AutoByteus's language: the shown texts and the order of the lists follow it, also when it is switched (autobyteus-1001). */
  const locale = computed(() => String(localizationRuntime.resolvedLocale.value))
  const applications = computed(() => applicationRecords.value.map((record) => toShownEntry(record, locale.value)).sort(byName(locale.value)))
  /** The installed applications the node refused, read with `applications` (autobyteus-816). */
  const unavailableApplications = computed(() => unavailableApplicationRecords.value
    .map((record) => toShownUnavailable(record, locale.value)).sort(byName(locale.value)))
  const applicationDetails = computed((): Record<string, ApplicationDetailRecord> => Object.fromEntries(
    Object.values(applicationDetailRecords.value).map(({ technicalDetails, ...record }) => [
      record.id, { ...toShownEntry(record, locale.value), manifestName: record.name, technicalDetails },
    ]),
  ))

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

  /**
   * An application's shown name, by its id, for a record that kept the name it had (a run's, a computer's, a definition's
   * owner): the recorded name when the application is not installed any more or the list could not be read.
   */
  const nameOf = computed(() => (applicationId: string | null | undefined, recordedName: string): string =>
    [...applications.value, ...unavailableApplications.value].find((entry) => entry.id === applicationId)?.name ?? recordedName)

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

      applicationRecords.value = (data.listApplications ?? []).map(toCatalogRecord)
      unavailableApplicationRecords.value = (data.listUnavailableApplications ?? []).map(toUnavailableRecord)
      hasFetched.value = true
      return applications.value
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

      if (!data.application) return null
      const record = toDetailRecord(data.application)
      applicationDetailRecords.value = { ...applicationDetailRecords.value, [record.id]: record }
      applicationRecords.value = upsertApplicationSummary(applicationRecords.value, toCatalogRecord(data.application))
      return getApplicationById.value(record.id)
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
    applicationRecords.value = []
    unavailableApplicationRecords.value = []
    applicationDetailRecords.value = {}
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
    nameOf,
    fetchApplications,
    fetchApplicationById,
    clearError,
    invalidateApplications,
  }
})
