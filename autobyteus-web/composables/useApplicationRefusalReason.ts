import { useLocalization } from '~/composables/useLocalization'
import type { ApplicationRefusal } from '~/stores/applicationStore'

/** One sentence for the desktop popover and the phone. Only the owner listing can supply a minimum. */
export function useApplicationRefusalReason() {
  const { t } = useLocalization()
  return (refusal: ApplicationRefusal, minimum?: string | null): string => {
    switch (refusal) {
      case 'MADE_FOR_OLDER_AUTOBYTEUS': return t('applicationsPage.unavailable.reason.older')
      case 'NEEDS_NEWER_AUTOBYTEUS': return minimum
        ? t('applicationsPage.unavailable.reason.newerMinimum', { minimum })
        : t('applicationsPage.unavailable.reason.newer')
      case 'INVALID': return t('applicationsPage.unavailable.reason.broken')
    }
  }
}
