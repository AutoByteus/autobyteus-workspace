import type { ApplicationTranslations } from '@autobyteus/application-sdk-contracts'

/** The listing's state after the node's latest fetch (design-spec C-4). */
export type ApplicationListingStatus = 'VERIFIED' | 'UNVERIFIED' | 'UNREACHABLE'

/** One listed application of the Applications page: a listed entry, or an installed application the verified listing no longer holds. */
export interface ApplicationListingItem {
  listingId: string
  name: string
  description: string | null
  publisher: string | null
  /** The listing's version; null when the verified listing does not hold the application. */
  version: string | null
  icon: string | null
  translations: ApplicationTranslations | null
  minimumAutoByteus: string | null
  madeForOlderAutoByteus: boolean
  needsNewerAutoByteus: boolean
  installedPackageId: string | null
  installedVersion: string | null
  updateAvailable: boolean
  busy: boolean
}

export interface ApplicationListing {
  status: ApplicationListingStatus
  items: ApplicationListingItem[]
}
