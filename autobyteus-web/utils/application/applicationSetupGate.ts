import type {
  ApplicationConfigurationView,
  ApplicationLaunchReadiness,
  ApplicationLaunchSlotView,
} from '@autobyteus/application-sdk-contracts'
import type {
  ApplicationLaunchSetupTranslate,
  ApplicationSlotDraft,
} from '~/utils/application/applicationLaunchProfile'
import { hasUnsavedDraftChanges } from '~/utils/application/applicationLaunchProfile'

/** What the entry gate needs of the application's own configuration (autobyteus-37). */
export type ApplicationConfigurationGateInput = {
  loading: boolean
  loadError: string | null
  saving: boolean
  saveError: string | null
  /** Unsaved edits. */
  dirty: boolean
  /** The first readiness issue of the saved configuration (the entry gate's reason), when not ready. */
  blockingReason: string | null
}

/** The entry gate's reason from the saved configuration: its first readiness issue, while it is incomplete. */
export const configurationBlockingReason = (view: ApplicationConfigurationView | null): string | null => (
  view?.readiness.status === 'INCOMPLETE' ? view.readiness.issues[0]?.message ?? null : null
)

export type ApplicationLaunchSetupGateState = {
  phase: 'loading' | 'error' | 'ready'
  isLaunchReady: boolean
  blockingReason: string | null
}

export const buildLaunchSetupGateState = (input: {
  loading: boolean
  loadError: string | null
  configurationViews: ApplicationLaunchSlotView[]
  launchReadiness: ApplicationLaunchReadiness | null
  drafts: Record<string, ApplicationSlotDraft>
  savingSlotKeys: string[]
  saveErrors: Record<string, string | null>
  /** The application's own configuration (autobyteus-37); empty and ready for an application without fields. */
  configuration: ApplicationConfigurationGateInput
  /** The plain reason the application cannot run (autobyteus-55): the page's notice builds it; `null` before anything is read. */
  notRunnableReason: string | null
  t: ApplicationLaunchSetupTranslate
}): ApplicationLaunchSetupGateState => {
  if (input.loading || input.configuration.loading) {
    return {
      phase: 'loading',
      isLaunchReady: false,
      blockingReason: input.t('applications.components.applications.ApplicationLaunchSetupPanel.waitingForLoadBeforeEntry'),
    }
  }

  const loadError = input.loadError ?? input.configuration.loadError
  if (loadError) {
    return {
      phase: 'error',
      isLaunchReady: false,
      blockingReason: loadError,
    }
  }

  if (input.savingSlotKeys.length > 0 || input.configuration.saving) {
    return {
      phase: 'loading',
      isLaunchReady: false,
      blockingReason: input.t('applications.components.applications.ApplicationLaunchSetupPanel.savingBeforeEntry'),
    }
  }

  const saveFailure = [...Object.values(input.saveErrors), input.configuration.saveError]
    .find((value) => typeof value === 'string' && value.trim().length > 0)
  if (saveFailure) {
    return {
      phase: 'error',
      isLaunchReady: false,
      blockingReason: saveFailure,
    }
  }

  const dirtyView = input.configurationViews.find((view) => hasUnsavedDraftChanges(view, input.drafts[view.slot.slotKey]))
  if (dirtyView) {
    return {
      phase: 'ready',
      isLaunchReady: false,
      blockingReason: input.t('applications.components.applications.ApplicationLaunchSetupPanel.saveOrResetChangesBeforeEntry'),
    }
  }

  if (input.configuration.dirty) {
    return {
      phase: 'ready',
      isLaunchReady: false,
      blockingReason: input.t('applications.components.applications.ApplicationConfigurationSection.saveOrResetBeforeEntry'),
    }
  }

  if (input.configuration.blockingReason) {
    return {
      phase: 'ready',
      isLaunchReady: false,
      blockingReason: input.configuration.blockingReason,
    }
  }

  if (!input.launchReadiness || input.launchReadiness.status !== 'RUNNABLE') {
    return {
      phase: 'ready',
      isLaunchReady: false,
      blockingReason:
        input.notRunnableReason
        || input.t('applications.components.applications.ApplicationLaunchSetupPanel.waitingForLoadBeforeEntry'),
    }
  }

  return {
    phase: 'ready',
    isLaunchReady: true,
    blockingReason: null,
  }
}
