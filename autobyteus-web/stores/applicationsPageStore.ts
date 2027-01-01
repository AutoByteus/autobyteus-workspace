import { defineStore } from 'pinia'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { useApplicationListingStore } from '~/stores/applicationListingStore'
import { useApplicationPackagesStore, type ApplicationPackageListItem } from '~/stores/applicationPackagesStore'
import { useApplicationStore } from '~/stores/applicationStore'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import type { ApplicationListingItem } from '~/types/applicationListing'

/**
 * autobyteus-774 (REQ-001..REQ-005): the Applications page holds what Settings → Applications did. It joins the node's
 * installed applications (catalog) with the signed list (listing) and the installs (packages) by package ID, and keeps
 * what only the page shows: Reload/Remove of a file or folder install in progress or failed, and the short "Installed",
 * "Replaced", "Reloaded" mark on a card after this window did it. The design's store shape does not prescribe the build.
 */
export type PackageAction = 'reload' | 'remove' | 'reinstall'
export type CardMark = 'installed' | 'replaced' | 'reloaded'

/** What Remove… acts on: a runnable application or one the node refused (autobyteus-816, AR-003); both carry these. */
export interface RemovableApplication {
  id: string
  name: string
  packageId: string
}

export interface RemoveTarget {
  /** The name in the dialog's title: the application, or the folder that holds several. */
  name: string
  kind: 'listing' | 'file' | 'folder' | 'folderMany'
  /** A folder that holds several applications: their names. */
  applications: string[]
  packageId: string
  listingItem: ApplicationListingItem | null
}

interface State {
  pending: Record<string, PackageAction>
  failures: Record<string, string>
  marks: Record<string, CardMark>
  removing: RemoveTarget | null
}

// Focus, opening the page and Refresh can overlap. Join each store’s read only on the same node.
const installedReads = new WeakMap<object, { revision: number; read: Promise<void> }>()
const readOnce = async (store: object, fetch: () => Promise<unknown>): Promise<void> => {
  const revision = useWindowNodeContextStore().bindingRevision
  const current = installedReads.get(store)
  if (current && current.revision === revision) return current.read

  const read = fetch().then(() => undefined, () => undefined) // the store keeps the error for the page
  installedReads.set(store, { revision, read })
  try { await read } finally {
    if (installedReads.get(store)?.read === read) installedReads.delete(store)
  }
}

const readCatalog = () => {
  const catalog = useApplicationStore()
  return readOnce(catalog, () => catalog.fetchApplications(true))
}
const readPackages = () => {
  const packages = useApplicationPackagesStore()
  return readOnce(packages, () => packages.fetchApplicationPackages())
}

const markTimers = new Map<string, ReturnType<typeof setTimeout>>()

export const useApplicationsPageStore = defineStore('applicationsPage', {
  state: (): State => ({ pending: {}, failures: {}, marks: {}, removing: null }),

  getters: {
    /** This window may install, update and remove on its node (the node answered the owner's requests). */
    isOwner(): boolean {
      const windowNode = useWindowNodeContextStore()
      const access = useNodeAccessStore()
      if (!windowNode.isEmbeddedWindow && access.stateOf(windowNode.entryId) === 'needs_connecting') return false
      return !useApplicationListingStore().notOwner && !useApplicationPackagesStore().notOwner
    },
  },

  actions: {
    /** The page opened: installed applications show at once; an owner window also reads the list (fetched now). */
    async open(): Promise<void> {
      const access = useNodeAccessStore()
      const windowNode = useWindowNodeContextStore()
      void readCatalog()
      await access.initialize()
      if (!windowNode.isEmbeddedWindow && access.stateOf(windowNode.entryId) === 'needs_connecting') return
      await Promise.all([
        useApplicationListingStore().open(),
        readPackages(),
      ])
    },

    close(): void {
      useApplicationListingStore().close()
      this.marks = {}
      this.failures = {}
    },

    async readInstalled(): Promise<void> {
      await Promise.all([readCatalog(), this.isOwner && readPackages()])
    },

    async refresh(): Promise<void> {
      await Promise.all([this.readInstalled(), this.isOwner && useApplicationListingStore().read(true)])
    },

    mark(packageId: string, mark: CardMark): void {
      this.marks[packageId] = mark
      const previous = markTimers.get(packageId)
      if (previous) clearTimeout(previous)
      // "Reloaded" is a short confirmation; "Installed" stays until the page is left (the card now says Open).
      if (mark === 'reloaded') markTimers.set(packageId, setTimeout(() => { if (this.marks[packageId] === 'reloaded') delete this.marks[packageId] }, 4000))
    },

    async install(listingId: string): Promise<void> {
      const listing = useApplicationListingStore()
      await listing.install(listingId)
      const item = listing.items.find((candidate) => candidate.listingId === listingId)
      if (item?.installedPackageId && !listing.failures[listingId]) {
        await Promise.all([useApplicationStore().fetchApplications(true), useApplicationPackagesStore().fetchApplicationPackages().catch(() => undefined)])
        this.mark(item.installedPackageId, 'installed')
      }
    },

    async update(listingId: string): Promise<void> {
      await useApplicationListingStore().update(listingId)
      await Promise.all([useApplicationStore().fetchApplications(true), useApplicationPackagesStore().fetchApplicationPackages().catch(() => undefined)])
    },

    async reinstall(listingId: string): Promise<void> {
      await useApplicationListingStore().reinstall(listingId)
      await Promise.all([useApplicationStore().fetchApplications(true), useApplicationPackagesStore().fetchApplicationPackages().catch(() => undefined)])
    },

    async reload(packageId: string): Promise<void> {
      if (this.pending[packageId]) return
      const packages = useApplicationPackagesStore()
      this.pending[packageId] = 'reload'
      delete this.failures[packageId]
      try {
        await packages.reloadApplicationPackage(packageId)
        this.mark(packageId, 'reloaded')
      } catch {
        this.failures[packageId] = packages.error || localizationRuntime.translate('applicationsPage.card.reloadFailed')
      } finally {
        delete this.pending[packageId]
      }
    },

    /** Both the menu and the Remove dialog name every app of this install, runnable or refused. */
    namesOfInstall(packageId: string): string[] {
      const catalog = useApplicationStore()
      return [...catalog.applications, ...catalog.unavailableApplications]
        .filter((app) => app.packageId === packageId)
        .map((app) => app.name)
        .sort((a, b) => a.localeCompare(b, String(localizationRuntime.resolvedLocale.value)))
    },

    askRemove(application: RemovableApplication, pkg: ApplicationPackageListItem | null, listingItem: ApplicationListingItem | null): void {
      const together = this.namesOfInstall(application.packageId)
      const kind: RemoveTarget['kind'] = pkg?.sourceKind === 'FILE' ? 'file'
        : pkg?.sourceKind === 'LOCAL_PATH' ? (together.length > 1 ? 'folderMany' : 'folder') : 'listing'
      this.removing = {
        name: kind === 'folderMany' ? (pkg?.displayName ?? application.name) : application.name,
        kind,
        applications: together,
        packageId: application.packageId,
        listingItem,
      }
    },

    async confirmRemove(): Promise<void> {
      const target = this.removing
      this.removing = null
      if (!target) return
      const listing = useApplicationListingStore()
      if (target.listingItem) {
        await listing.remove(target.listingItem).catch(() => undefined)
      } else {
        const packages = useApplicationPackagesStore()
        this.pending[target.packageId] = 'remove'
        delete this.failures[target.packageId]
        try {
          await packages.removeApplicationPackage(target.packageId)
          await listing.read(false)
        } catch {
          this.failures[target.packageId] = packages.error || localizationRuntime.translate('applicationsPage.card.removeFailed')
        } finally {
          delete this.pending[target.packageId]
        }
      }
      await useApplicationStore().fetchApplications(true)
    },

    /**
     * After an install from a file or a folder: the new install's cards get their mark, and so does the replaced one
     * (`replacedPackageId`, from the node's Replace question: a file install's display name is its folder, not the app).
     */
    async markNewInstalls(before: Set<string>, mark: CardMark, replacedPackageId: string | null = null): Promise<void> {
      await useApplicationStore().fetchApplications(true)
      const packages = useApplicationPackagesStore()
      for (const row of packages.applicationPackages) {
        if (!before.has(row.packageId) || row.packageId === replacedPackageId) this.mark(row.packageId, mark)
      }
    },
  },
})
