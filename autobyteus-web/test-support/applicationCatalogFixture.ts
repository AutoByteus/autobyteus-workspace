import { vi, type Mock } from 'vitest'
import type { ApplicationTranslations } from '@autobyteus/application-sdk-contracts'
import { useApplicationStore, type UnavailableApplication } from '~/stores/applicationStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

interface NodeTexts {
  id: string
  name: string
  packageId?: string
  localApplicationId?: string
  projectFolder?: string | null
  description?: string | null
  translations?: ApplicationTranslations | null
}

/** An installed application as the node's `listApplications` answers it. */
export const nodeApplication = ({ id, name, localApplicationId = id, projectFolder = null, packageId = `pkg-${id}`, description = null, translations = null }: NodeTexts) => ({
  __typename: 'Application', id, localApplicationId, projectFolder, packageId, name, description, translations, iconAssetPath: null,
})

/** The same application as the node's `application(id)` answers it. */
export const nodeApplicationDetail = (texts: NodeTexts) => ({
  ...nodeApplication(texts),
})

/** An installed application the node refused, as its `listUnavailableApplications` answers it. */
export const nodeRefusedApplication = ({ id, name, localApplicationId = id, projectFolder = null, packageId = `pkg-${id}`, translations = null, ...fields }: NodeTexts & Partial<UnavailableApplication>) => ({
  __typename: 'UnavailableApplication', applicationId: id, localApplicationId, projectFolder, packageId, name, translations, installedVersion: null, sourceKind: 'FILE',
  removable: true, listingId: null, fileName: null, refusal: 'MADE_FOR_OLDER_AUTOBYTEUS', detail: null, ...fields,
})

export const catalogAnswer = (applications: unknown[], refused: unknown[] = []) => ({
  data: { listApplications: applications, listUnavailableApplications: refused },
})

/** Fills the real application store the way the product does: the node answers its list. `query` is the spec's mocked Apollo query. */
export const readApplicationCatalog = async (query: Mock, applications: unknown[], refused: unknown[] = []): Promise<void> => {
  vi.spyOn(useWindowNodeContextStore(), 'waitForBoundBackendReady').mockResolvedValue(true)
  query.mockResolvedValueOnce(catalogAnswer(applications, refused))
  await useApplicationStore().fetchApplications(true)
}
