import type {
  ApplicationConfigurationView,
  ApplicationLaunchConfigurationView,
} from '@autobyteus/application-sdk-contracts'
import type { ApplicationLaunchSetupTranslate } from '~/utils/application/applicationLaunchProfile'
import {
  buildLaunchReadinessNotice,
  type ApplicationLaunchReadinessNoticeModel,
} from '~/utils/application/applicationLaunchReadinessNotice'
import { buildLaunchSetupGateState, configurationBlockingReason } from '~/utils/application/applicationSetupGate'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'

/**
 * Whether an application can be entered now, read from its saved setup only (autobyteus-781, AR-015, AR-016): the
 * desktop's entry gate with no drafts and no saves in progress, the readiness notice, and whether a required key is
 * missing (only the computer sets keys, DEC-017). Not the contracts' `ApplicationLaunchReadiness` (the node's reading of
 * the agents' setup), which it is built from.
 */
export type ApplicationLaunchReadinessReading = Readonly<{
  isLaunchReady: boolean
  /** The entry gate's reason, in the desktop's words, when the application can't be entered. */
  blockingReason: string | null
  notice: ApplicationLaunchReadinessNoticeModel | null
  /** A required secret field is not set, or the vault can't read it: the fix is on the computer. */
  requiredSecretMissing: boolean
}>

export type ApplicationLaunchReadinessWording = Readonly<{
  appName: string
  /** The node's name when the reader is a paired phone (the notice says "on {node}"); absent on the desktop. */
  nodeName?: string | null
  t: ApplicationLaunchSetupTranslate
}>

/** The pure core: one reading from the two loaded views. */
export const buildApplicationLaunchReadinessReading = (input: ApplicationLaunchReadinessWording & {
  configurationView: ApplicationConfigurationView
  launchView: Pick<ApplicationLaunchConfigurationView, 'slots' | 'readiness'>
}): ApplicationLaunchReadinessReading => {
  const notice = buildLaunchReadinessNotice({
    readiness: input.launchView.readiness,
    views: input.launchView.slots,
    appName: input.appName,
    nodeName: input.nodeName,
    t: input.t,
  })
  const gate = buildLaunchSetupGateState({
    loading: false,
    loadError: null,
    configurationViews: input.launchView.slots,
    launchReadiness: input.launchView.readiness,
    drafts: {},
    savingSlotKeys: [],
    saveErrors: {},
    configuration: {
      loading: false,
      loadError: null,
      saving: false,
      saveError: null,
      dirty: false,
      blockingReason: configurationBlockingReason(input.configurationView),
    },
    notRunnableReason: notice?.entryReason ?? null,
    t: input.t,
  })
  return {
    isLaunchReady: gate.isLaunchReady,
    blockingReason: gate.blockingReason,
    notice,
    requiredSecretMissing: input.configurationView.fields.some(({ field, state }) => (
      field.kind === 'secret' && field.required === true && state.kind === 'SECRET' && state.secretState !== 'SET'
    )),
  }
}

/** Reads the application's two setup views from the node and builds the reading (the phone's rows and its open). */
export const readApplicationLaunchReadiness = async (input: ApplicationLaunchReadinessWording & {
  restBaseUrl: string
  applicationId: string
}): Promise<ApplicationLaunchReadinessReading> => {
  const base = `/applications/${encodeURIComponent(input.applicationId)}`
  const [configurationView, launchView] = await Promise.all([
    fetchApplicationJson<ApplicationConfigurationView>(input.restBaseUrl, `${base}/configuration`),
    fetchApplicationJson<ApplicationLaunchConfigurationView>(input.restBaseUrl, `${base}/execution-resource-configurations`),
  ])
  return buildApplicationLaunchReadinessReading({ ...input, configurationView, launchView })
}

/** Where a not-ready application is finished: on the computer when a required key is missing, otherwise on the phone. */
export const applicationSetupFixPlace = (reading: ApplicationLaunchReadinessReading): 'phone' | 'computer' => (
  reading.requiredSecretMissing ? 'computer' : 'phone'
)
