import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { ApplicationTranslations } from '@autobyteus/application-sdk-contracts'
import { getApolloClient } from '~/utils/apolloClient'
import { GetApplicationById, ListApplications } from '~/graphql/queries/applicationQueries'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { applicationTextOf } from '~/utils/application/applicationText'

/** An application as the window shows it: `name` and `description` are in AutoByteus's language (autobyteus-1001). */
export interface ApplicationCatalogEntry {
  id: string
  localApplicationId: string
  projectFolder: string | null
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
  localApplicationId: string
  projectFolder: string | null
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

export interface ApplicationDetailRecord extends ApplicationCatalogEntry {
  /** The manifest's own name: only the application's page gets it, whatever AutoByteus's language is. */
  manifestName: string
}

/** What the node sent: the manifest's own texts and their translations. It stays inside the store, which returns only shown applications. */
type NodeRecord<Shown> = Shown & { translations: ApplicationTranslations | null }

type ApplicationCatalogQueryRecord = NodeRecord<ApplicationCatalogEntry>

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
  application?: ApplicationCatalogQueryRecord | null
}

const toCatalogRecord = (
  application: ApplicationCatalogQueryRecord,
): NodeRecord<ApplicationCatalogEntry> => ({
  id: application.id,
  packageId: application.packageId,
  localApplicationId: application.localApplicationId,
  projectFolder: application.projectFolder,
  name: application.name,
  description: application.description ?? null,
  translations: application.translations,
  iconAssetPath: application.iconAssetPath ?? null,
})

const toUnavailableRecord = (application: UnavailableApplicationQueryRecord): NodeRecord<UnavailableApplication> => ({
  id: application.applicationId,
  packageId: application.packageId,
  localApplicationId: application.localApplicationId,
  projectFolder: application.projectFolder,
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
  const applicationDetailRecords = ref<Record<string, ApplicationCatalogQueryRecord>>({})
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
    Object.values(applicationDetailRecords.value).map((record) => [
      record.id, { ...toShownEntry(record, locale.value), manifestName: record.name },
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

  let latestListRead = 0
  let appliedListRead = 0
  let pendingRead: Promise<ApplicationCatalogEntry[]> | null = null
  const fetchApplications = (force = false): Promise<ApplicationCatalogEntry[]> => {
    if (!force && pendingRead) return pendingRead
    // A click waiting for the first list must follow the newer list if a feed notice
    // overtakes it. An obsolete read's empty result says nothing about the app.
    const read: Promise<ApplicationCatalogEntry[]> = readApplications(force).then(result =>
      pendingRead && pendingRead !== read ? pendingRead : result,
    ).finally(() => {
      if (pendingRead === read) pendingRead = null
    })
    pendingRead = read
    return read
  }

  const readApplications = async (force = false): Promise<ApplicationCatalogEntry[]> => {
    const bindingRevisionAtStart = windowNodeContextStore.bindingRevision

    if (hasFetched.value && !force) {
      return applications.value
    }

    const request = ++latestListRead
    const obsolete = () => request !== latestListRead || hasBindingRevisionChanged(bindingRevisionAtStart)
    loading.value = true
    error.value = null

    try {
      await ensureBackendReady()

      if (obsolete()) {
        return []
      }

      const client = getApolloClient()
      const { data, errors } = await client.query<ListApplicationsQueryResult>({
        query: ListApplications,
        fetchPolicy: force ? 'network-only' : 'cache-first',
        context: { queryDeduplication: false },
      })

      if (obsolete()) {
        return []
      }

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      appliedListRead = request
      applicationRecords.value = (data.listApplications ?? []).map(toCatalogRecord)
      unavailableApplicationRecords.value = (data.listUnavailableApplications ?? []).map(toUnavailableRecord)
      applicationDetailRecords.value = Object.fromEntries(applicationRecords.value
        .filter(record => applicationDetailRecords.value[record.id]).map(record => [record.id, record]))
      hasFetched.value = true
      return applications.value
    } catch (cause) {
      if (obsolete()) {
        return []
      }

      const nextError = cause instanceof Error ? cause : new Error(String(cause))
      error.value = nextError
      console.error('Failed to fetch applications:', nextError)
      throw nextError
    } finally {
      if (!obsolete()) {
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

    const listAtStart = latestListRead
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
        context: { queryDeduplication: false },
        fetchPolicy: 'network-only',
      })

      if (hasBindingRevisionChanged(bindingRevisionAtStart)) {
        return null
      }

      if (errors && errors.length > 0) {
        throw new Error(errors.map((entry: { message: string }) => entry.message).join(', '))
      }

      // A newer catalog can refuse, remove or replace this version while Settings opens.
      // Both queries return ApplicationCatalogFields; never put the superseded summary back.
      const superseded = appliedListRead > listAtStart
      const source = superseded ? applicationRecords.value.find(app => app.id === normalizedApplicationId) : data.application
      if (!source) return null
      const record = toCatalogRecord(source)
      applicationDetailRecords.value = { ...applicationDetailRecords.value, [record.id]: record }
      if (!superseded) applicationRecords.value = upsertApplicationSummary(applicationRecords.value, record)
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

  const invalidateApplications = (): void => {
    pendingRead = null
    latestListRead++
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
    loading,
    error,
    hasFetched,
    getApplicationById,
    getCatalogEntryById,
    nameOf,
    fetchApplications,
    fetchApplicationById,
    invalidateApplications,
  }
})
