import { computed, reactive, ref, watch, type Ref } from 'vue'
import type { ApplicationConversationSwitches } from '@autobyteus/agent-presentation-contracts'
import type {
  ApplicationLaunchConfigurationView,
  ApplicationLaunchReadiness,
  ApplicationLaunchSlotView,
} from '@autobyteus/application-sdk-contracts'
import { useApplicationConfiguration } from '~/composables/useApplicationConfiguration'
import { useLocalization } from '~/composables/useLocalization'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import {
  adoptCheckedLaunchView,
  buildDraftFromView,
  buildLaunchProfile,
  hasUnsavedDraftChanges,
  type ApplicationSlotDraft,
  type ApplicationSlotEditorReadiness,
} from '~/utils/application/applicationLaunchProfile'
import { buildLaunchReadinessNotice } from '~/utils/application/applicationLaunchReadinessNotice'
import { buildApplicationSaveMessage, type ApplicationSaveMessage } from '~/utils/application/applicationSaveMessage'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'
import { buildLaunchSetupGateState, type ApplicationLaunchSetupGateState } from '~/utils/application/applicationSetupGate'

const KEY = 'applications.components.applications.ApplicationLaunchSetupPanel'

/** What a Save or Reset answers (autobyteus-98): the new view, and what happened to the conversations already there. */
type LaunchSaveAnswer = ApplicationLaunchConfigurationView & Readonly<{ conversationSwitches: ApplicationConversationSwitches }>

/**
 * One application's setup (moved from `ApplicationLaunchSetupPanel`, autobyteus-781 AR-003): its agents' and teams'
 * saved views and drafts, its own configuration, the readiness notice, the entry gate, and the saves. The desktop panel
 * saves one part at a time; the phone's one Save is `saveAll`, the same saves in the same order.
 */
export const useApplicationLaunchSetup = (input: {
  applicationId: Ref<string>
  appName: Ref<string>
  /** The node's name when the reader is a paired phone: the notice says "on {node}" (autobyteus-781). */
  nodeName?: Ref<string | null>
}) => {
  const { t } = useLocalization()
  const windowNodeContextStore = useWindowNodeContextStore()
  const restBaseUrl = computed(() => windowNodeContextStore.getBoundEndpoints().rest.replace(/\/+$/, ''))
  const applicationId = computed(() => input.applicationId.value.trim())
  const fetchJson = <T>(path: string, init?: RequestInit): Promise<T> => fetchApplicationJson<T>(restBaseUrl.value, path, init)
  const slotsPath = (): string => `/applications/${encodeURIComponent(applicationId.value)}/execution-resource-configurations`
  const slotPath = (slotKey: string): string => `${slotsPath()}/${encodeURIComponent(slotKey)}`

  const configuration = useApplicationConfiguration({ applicationId, restBaseUrl })
  const loading = ref(false)
  const loadError = ref<string | null>(null)
  const configurationViews = ref<ApplicationLaunchSlotView[]>([])
  const launchReadiness = ref<ApplicationLaunchReadiness | null>(null)
  /** Record L (autobyteus-732, SR-009): the app's own folder, the "Default folder" of its agents and teams. */
  const defaultWorkspaceRootPath = ref<string | null>(null)
  const drafts = ref<Record<string, ApplicationSlotDraft>>({})
  const slotReadinessByKey = ref<Record<string, ApplicationSlotEditorReadiness>>({})
  const savingSlotKeys = ref<string[]>([])
  const saveMessages = ref<Record<string, ApplicationSaveMessage | null>>({})
  const saveErrors = ref<Record<string, string | null>>({})

  const setSlotMessage = (slotKey: string, message: ApplicationSaveMessage | null): void => {
    saveMessages.value = { ...saveMessages.value, [slotKey]: message }
  }
  const setSlotError = (slotKey: string, error: string | null): void => {
    saveErrors.value = { ...saveErrors.value, [slotKey]: error }
  }
  const clearSlotResult = (slotKey: string): void => {
    setSlotMessage(slotKey, null)
    setSlotError(slotKey, null)
  }
  const adoptLaunchView = (view: ApplicationLaunchConfigurationView): void => {
    configurationViews.value = view.slots
    launchReadiness.value = view.readiness
    drafts.value = Object.fromEntries(view.slots.map((slotView) => [slotView.slot.slotKey, buildDraftFromView(slotView)]))
  }

  /** autobyteus-55: the plain account of why the application cannot run (null when it can); its reason goes under Enter. */
  const notice = computed(() => buildLaunchReadinessNotice({
    readiness: launchReadiness.value,
    views: configurationViews.value,
    appName: input.appName.value,
    nodeName: input.nodeName?.value ?? null,
    t,
  }))

  /** The entry gate, with the drafts and saves in progress (the desktop's). */
  const gateState = computed<ApplicationLaunchSetupGateState>(() => buildLaunchSetupGateState({
    loading: loading.value,
    loadError: loadError.value,
    configurationViews: configurationViews.value,
    launchReadiness: launchReadiness.value,
    drafts: drafts.value,
    savingSlotKeys: savingSlotKeys.value,
    saveErrors: saveErrors.value,
    configuration: configuration.gateInput,
    notRunnableReason: notice.value?.entryReason ?? null,
    t,
  }))

  const load = async (): Promise<void> => {
    if (!applicationId.value) {
      loadError.value = t(`${KEY}.applicationIdMissing`)
      configurationViews.value = []
      launchReadiness.value = null
      drafts.value = {}
      slotReadinessByKey.value = {}
      return
    }
    loading.value = true
    loadError.value = null
    void configuration.load()
    saveMessages.value = {}
    saveErrors.value = {}
    try {
      const launchView = await fetchJson<ApplicationLaunchConfigurationView>(slotsPath())
      adoptLaunchView(launchView)
      defaultWorkspaceRootPath.value = launchView.defaultWorkspaceRootPath
      slotReadinessByKey.value = Object.fromEntries(
        launchView.slots.map((view) => [view.slot.slotKey, { isReady: false, blockingReason: null }]),
      )
    } catch (error) {
      launchReadiness.value = null
      loadError.value = error instanceof Error ? error.message : String(error)
    } finally {
      loading.value = false
    }
  }

  /** autobyteus-55 "Check again": re-reads only the agents' setup, keeping unsaved changes and the settings; a failed read adopts nothing. */
  const checking = ref(false)
  const checkFailed = ref(false)
  watch(launchReadiness, () => { checkFailed.value = false }) // a newer reading (load, save, reset) supersedes a failed check
  const checkAgain = async (): Promise<void> => {
    if (checking.value) return
    checking.value = true
    checkFailed.value = false
    const readingBefore = launchReadiness.value
    try {
      const next = await fetchJson<ApplicationLaunchConfigurationView>(slotsPath())
      if (launchReadiness.value !== readingBefore) return // a save or reset answered meanwhile: its reading is the newer one
      const adopted = adoptCheckedLaunchView({ views: configurationViews.value, drafts: drafts.value, next: next.slots })
      configurationViews.value = adopted.views
      drafts.value = adopted.drafts
      launchReadiness.value = next.readiness
      defaultWorkspaceRootPath.value = next.defaultWorkspaceRootPath
    } catch {
      checkFailed.value = true
    } finally {
      checking.value = false
    }
  }

  const updateDraft = (slotKey: string, draft: ApplicationSlotDraft): void => {
    if (!drafts.value[slotKey]) return
    drafts.value = { ...drafts.value, [slotKey]: draft }
    clearSlotResult(slotKey)
  }
  const updateSlotReadiness = (slotKey: string, readiness: ApplicationSlotEditorReadiness): void => {
    slotReadinessByKey.value = { ...slotReadinessByKey.value, [slotKey]: readiness }
  }
  const resetDraft = (slotKey: string): void => {
    const view = configurationViews.value.find((candidate) => candidate.slot.slotKey === slotKey)
    if (!view) return
    drafts.value = { ...drafts.value, [slotKey]: buildDraftFromView(view) }
    clearSlotResult(slotKey)
  }
  const isSaving = (slotKey: string): boolean => savingSlotKeys.value.includes(slotKey)
  const isSlotDirty = (view: ApplicationLaunchSlotView): boolean => hasUnsavedDraftChanges(view, drafts.value[view.slot.slotKey])

  /** Adopts a Save's or Reset's view, and says at its entry what it did (`stored`: that the choice is stored). */
  const adoptSaveAnswer = (slotKey: string, answer: LaunchSaveAnswer, stored: string): void => {
    adoptLaunchView(answer)
    setSlotMessage(slotKey, buildApplicationSaveMessage(stored, answer.conversationSwitches, t))
  }

  /** One slot's PUT with the given draft; the node's new view is adopted. Throws the node's refusal. */
  const putSlot = async (slotKey: string, draft: ApplicationSlotDraft): Promise<void> => {
    savingSlotKeys.value = [...savingSlotKeys.value, slotKey]
    clearSlotResult(slotKey)
    try {
      adoptSaveAnswer(slotKey, await fetchJson<LaunchSaveAnswer>(slotPath(slotKey), {
        method: 'PUT',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ launchOverride: buildLaunchProfile(draft) }),
      }), t(`${KEY}.saved`))
    } finally {
      savingSlotKeys.value = savingSlotKeys.value.filter((key) => key !== slotKey)
    }
  }

  /** The desktop's per-slot Save: a refusal reloads the setup and is shown at the slot. */
  const saveSlot = async (view: ApplicationLaunchSlotView): Promise<void> => {
    const draft = drafts.value[view.slot.slotKey]
    if (!draft) return
    try {
      await putSlot(view.slot.slotKey, draft)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      await load()
      setSlotError(view.slot.slotKey, message)
    }
  }

  const resetPackageDefaults = async (view: ApplicationLaunchSlotView): Promise<void> => {
    const slotKey = view.slot.slotKey
    savingSlotKeys.value = [...savingSlotKeys.value, slotKey]
    try {
      adoptSaveAnswer(slotKey, await fetchJson<LaunchSaveAnswer>(slotPath(slotKey), { method: 'DELETE', headers: { accept: 'application/json' } }),
        t(`${KEY}.packageDefaultsRestored`))
    } catch (error) {
      setSlotError(slotKey, error instanceof Error ? error.message : String(error))
    } finally {
      savingSlotKeys.value = savingSlotKeys.value.filter((key) => key !== slotKey)
    }
  }

  /**
   * The phone's one Save (DEC-018): each changed agent or team in order, then the settings, each its own save. A refused
   * part keeps its draft and its reason (`saveErrors[slotKey]`, `configuration.saveError`); saved parts stay saved.
   * Resolves `true` when every part saved.
   */
  const saveAll = async (): Promise<boolean> => {
    const pending = configurationViews.value
      .filter((view) => isSlotDirty(view))
      .map((view) => ({ slotKey: view.slot.slotKey, draft: drafts.value[view.slot.slotKey]! }))
    const refused: typeof pending = []
    for (const part of pending) {
      try {
        await putSlot(part.slotKey, part.draft)
      } catch (error) {
        refused.push(part)
        setSlotError(part.slotKey, error instanceof Error ? error.message : String(error))
      }
    }
    // A saved part's new view rebuilt every draft: the refused parts get theirs back, so Save stays on for them.
    if (refused.length) drafts.value = { ...drafts.value, ...Object.fromEntries(refused.map((part) => [part.slotKey, part.draft])) }
    // Settings the form already refuses (`fieldIssues`) are not sent and stay changed.
    if (configuration.dirty) await configuration.save()
    return refused.length === 0 && !configuration.saveError && !configuration.dirty
  }

  watch(applicationId, () => { void load() }, { immediate: true })

  return reactive({
    configuration, loading, loadError, configurationViews, defaultWorkspaceRootPath, drafts,
    slotReadinessByKey, saveMessages, saveErrors, notice, gateState, checking, checkFailed,
    load, checkAgain, updateDraft, updateSlotReadiness, resetDraft, isSaving, isSlotDirty, saveSlot, resetPackageDefaults, saveAll,
  })
}
