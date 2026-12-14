import { defineStore } from 'pinia'
import {
  GET_APPLICATION_LISTING,
  INSTALL_LISTED_APPLICATION,
  UPDATE_LISTED_APPLICATION,
  REINSTALL_LISTED_APPLICATION,
} from '~/graphql/applicationListing'
import { useApplicationPackagesStore } from '~/stores/applicationPackagesStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import type { ApplicationListing, ApplicationListingItem } from '~/types/applicationListing'
import { getApolloClient } from '~/utils/apolloClient'
import { isOwnerRefusal, messageOf } from '~/utils/ownerRefusal'

/** While an application of the listing is busy, the section reads the listing again this often. */
export const APPLICATION_LISTING_POLL_INTERVAL_MS = 1000

type PendingAction = 'install' | 'update' | 'reinstall' | 'remove'

interface ApplicationListingStoreState {
  /** The node's listing view; null until the first read answers. */
  listing: ApplicationListing | null
  /** The node refused the listing: this window holds no owner credential for it (REQ-010). */
  notOwner: boolean
  /** The listing could not be read at all (not the listing's own status). */
  error: string | null
  /** The lifecycle request this window sent and is waiting for, per listing ID. */
  pending: Record<string, PendingAction>
  /** Why the latest Install, Update, Reinstall or Remove of a listing application failed, per listing ID. */
  failures: Record<string, string>
  pageOpen: boolean
  bindingRevision: number
}

let pollTimer: ReturnType<typeof setTimeout> | null = null

/**
 * The Applications page, the listing part: the applications AutoByteus offers from its signed listing, with Install,
 * Update, Reinstall and Remove (REQ-001, REQ-006..REQ-009, REQ-014). The node decides what each card may do; this store asks it,
 * keeps the reason of a failed action beside its card, and reads the listing again while a card is busy.
 */
export const useApplicationListingStore = defineStore('applicationListing', {
  state: (): ApplicationListingStoreState => ({
    listing: null,
    notOwner: false,
    error: null,
    pending: {},
    failures: {},
    pageOpen: false,
    bindingRevision: -1,
  }),

  getters: {
    items: (state): ApplicationListingItem[] => state.listing?.items ?? [],
    /** Install, Update and Reinstall need a listing this node verified just now. */
    canInstall: (state): boolean => state.listing?.status === 'VERIFIED',
    isBusy(): boolean {
      return this.items.some((item) => item.busy) || Object.keys(this.pending).length > 0
    },
  },

  actions: {
    /** The section opened: read the listing with a fresh fetch, and keep it current while a card is busy. */
    async open(): Promise<void> {
      const windowNode = useWindowNodeContextStore()
      if (this.bindingRevision !== windowNode.bindingRevision) {
        this.$reset()
        this.bindingRevision = windowNode.bindingRevision
      }
      this.pageOpen = true
      await this.read(true)
    },

    close(): void {
      this.pageOpen = false
      if (pollTimer) clearTimeout(pollTimer)
      pollTimer = null
    },

    /** `refresh` makes the node fetch the signed listing now; without it the node answers from memory. */
    async read(refresh: boolean): Promise<void> {
      try {
        const { data } = await getApolloClient().query<{ applicationListing: ApplicationListing }>({
          query: GET_APPLICATION_LISTING, variables: { refresh }, fetchPolicy: 'no-cache',
        })
        this.listing = data.applicationListing
        this.notOwner = false
        this.error = null
      } catch (error) {
        if (isOwnerRefusal(error)) this.notOwner = true
        else this.error = messageOf(error)
      }
      this.schedulePoll()
    },

    schedulePoll(): void {
      if (pollTimer) clearTimeout(pollTimer)
      pollTimer = null
      if (this.pageOpen && this.items.some((item) => item.busy)) {
        pollTimer = setTimeout(() => { void this.read(false) }, APPLICATION_LISTING_POLL_INTERVAL_MS)
      }
    },

    async install(listingId: string): Promise<void> {
      await this.lifecycle(listingId, 'install', async () => {
        const { data } = await getApolloClient().mutate<{ installListedApplication: ApplicationListing }>({
          mutation: INSTALL_LISTED_APPLICATION, variables: { listingId },
        })
        return data!.installListedApplication
      })
    },

    async update(listingId: string): Promise<void> {
      await this.lifecycle(listingId, 'update', async () => {
        const { data } = await getApolloClient().mutate<{ updateListedApplication: ApplicationListing }>({
          mutation: UPDATE_LISTED_APPLICATION, variables: { listingId },
        })
        return data!.updateListedApplication
      })
    },

    async reinstall(listingId: string): Promise<void> {
      await this.lifecycle(listingId, 'reinstall', async () => {
        const { data } = await getApolloClient().mutate<{ reinstallListedApplication: ApplicationListing }>({
          mutation: REINSTALL_LISTED_APPLICATION, variables: { listingId },
        })
        return data!.reinstallListedApplication
      })
    },

    /** Remove of an installed listing application is the package Remove of the packages store (REQ-007). */
    async remove(item: ApplicationListingItem): Promise<void> {
      if (!item.installedPackageId) return
      const packageId = item.installedPackageId
      await this.lifecycle(item.listingId, 'remove', async () => {
        await useApplicationPackagesStore().removeApplicationPackage(packageId)
        return null
      })
    },

    /**
     * One lifecycle request for one card. The answer of Install, Update and Reinstall is the listing view after it; after a failure
     * the listing is read again without a fetch, so the banner shows what the node found (unreachable, unverified).
     */
    async lifecycle(listingId: string, action: PendingAction, request: () => Promise<ApplicationListing | null>): Promise<void> {
      if (this.pending[listingId]) return
      this.pending[listingId] = action
      delete this.failures[listingId]
      try {
        const listing = await request()
        this.notOwner = false
        if (listing) {
          this.listing = listing
          await useApplicationPackagesStore().refreshDependentCatalogs()
        } else {
          await this.read(false)
        }
      } catch (error) {
        if (isOwnerRefusal(error)) this.notOwner = true
        else this.failures[listingId] = messageOf(error)
        await this.read(false)
      } finally {
        delete this.pending[listingId]
      }
    },
  },
})
