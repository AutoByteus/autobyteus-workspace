/** The listing's state after the node's latest fetch (design-spec C-4). */
export type ApplicationListingStatus = 'VERIFIED' | 'UNVERIFIED' | 'UNREACHABLE'

export interface ApplicationListingTranslations {
  [language: string]: { name?: string; description?: string }
}

/** One listed application of the Applications page: a listed entry, or an installed application the verified listing no longer holds. */
export interface ApplicationListingItem {
  listingId: string
  name: string
  description: string | null
  publisher: string | null
  /** The listing's version; null when the verified listing does not hold the application. */
  version: string | null
  icon: string | null
  translations: ApplicationListingTranslations | null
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

/** The name and description a card shows in the app's language; the listing's own texts when it has no translation. */
export const applicationListingTextOf = (
  item: Pick<ApplicationListingItem, 'name' | 'description' | 'translations'>,
  locale: string,
): { name: string; description: string | null; lang: string } => {
  const translated = item.translations?.[locale]
  return translated
    ? { name: translated.name ?? item.name, description: translated.description ?? item.description, lang: locale }
    : { name: item.name, description: item.description, lang: 'en' }
}
