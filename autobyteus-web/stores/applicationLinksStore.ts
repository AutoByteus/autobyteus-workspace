import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import { useAppLayoutStore } from '~/stores/appLayoutStore'
import { useApplicationHostStore } from '~/stores/applicationHostStore'
import { useRunningApplicationsStore } from '~/stores/runningApplicationsStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { fetchApplicationJson } from '~/utils/application/applicationRestClient'
import { isMobileRemoteAccessRuntime } from '~/utils/remoteAccess/mobileRuntime'
import {
  createApplicationExternalLinkOpener,
  type ApplicationExternalLinkOpenerDependencies,
  type ApplicationLinkDecision,
  type ApplicationLinkRequest,
  type PendingApplicationLink,
} from '~/utils/application/applicationExternalLinkOpener'

type LinkSettings = { askBeforeOpening: boolean }

const originOf = (url: string): string | null => {
  try { return new URL(url).origin } catch { return null }
}

/**
 * This window's application links (autobyteus-749, DS-003): the one opener with the window's facts (desktop or browser,
 * the shown application, what is open over it, the node's address), the box's request for `ApplicationLinkConfirm`, and
 * each application's "Ask before opening" (link trust T on the node) for the Links section. On a phone no application is
 * trusted and link trust is not read (autobyteus-781, DEC-006): it is the owner's, and the phone always asks.
 */
export const useApplicationLinksStore = defineStore('applicationLinks', () => {
  const host = useApplicationHostStore()
  const running = useRunningApplicationsStore()
  const appLayout = useAppLayoutStore()
  const windowNode = useWindowNodeContextStore()

  const pending = shallowRef<PendingApplicationLink | null>(null)
  /** "Ask before opening" per application, as the node last said (absent: not read yet). */
  const askBeforeOpening = ref<Record<string, boolean>>({})

  const linkSettingsPath = (applicationId: string): string => `/applications/${encodeURIComponent(applicationId)}/link-settings`
  const remember = (applicationId: string, settings: LinkSettings): void => {
    askBeforeOpening.value = { ...askBeforeOpening.value, [applicationId]: settings.askBeforeOpening }
  }

  const loadLinkSettings = async (applicationId: string): Promise<boolean> => {
    const settings = await fetchApplicationJson<LinkSettings>(windowNode.getBoundEndpoints().rest, linkSettingsPath(applicationId))
    remember(applicationId, settings)
    return settings.askBeforeOpening
  }

  /** The Links switch (applies at once) and the box's "Don't ask again" (with Open). */
  const setAskBeforeOpening = async (applicationId: string, ask: boolean): Promise<void> => {
    const settings = await fetchApplicationJson<LinkSettings>(windowNode.getBoundEndpoints().rest, linkSettingsPath(applicationId), {
      method: 'PUT',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ askBeforeOpening: ask }),
    })
    remember(applicationId, settings)
  }

  const isShownAndRunning = (applicationId: string): boolean => (
    host.shownApplicationId === applicationId
    && host.launches[applicationId]?.status === 'ready'
    && running.stateOf(applicationId) === 'RUNNING'
    && !(host.stopPending && host.stopRequestApplicationId === applicationId)
  )

  const isSomethingOpen = (): boolean => (
    host.controlsMenuOpen
    || host.sidePanel !== null
    || host.stopRequestApplicationId !== null
    || appLayout.isMobileMenuOpen
  )

  const isDesktop = typeof window !== 'undefined' && typeof window.electronAPI?.openApplicationLink === 'function'

  const dependencies: ApplicationExternalLinkOpenerDependencies = {
    isDesktop,
    openInDesktop: (applicationId, url) => { void window.electronAPI?.openApplicationLink(applicationId, url) },
    openInBrowser: (url) => { window.open(url, '_blank', 'noopener,noreferrer') },
    consumeActivation: () => { window.open('about:blank') },
    hasActivation: () => (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation?.isActive === true,
    autobyteusOrigins: () => [window.location.origin, originOf(windowNode.getBoundEndpoints().rest)]
      .filter((origin): origin is string => Boolean(origin) && origin !== 'null'),
    isShownAndRunning,
    isSomethingOpen,
    isTrusted: async (applicationId) => !isMobileRemoteAccessRuntime() && !(await loadLinkSettings(applicationId)),
    trust: (applicationId) => setAskBeforeOpening(applicationId, false),
    onPendingChange: (next) => { pending.value = next },
    now: () => Date.now(),
  }
  const opener = createApplicationExternalLinkOpener(dependencies)

  // The visit ends when the user leaves the shown application, another one is shown, or the user enters it again.
  watch(() => host.visit, () => opener.endVisit())

  const request = (input: ApplicationLinkRequest): Promise<ApplicationLinkDecision> => opener.request(input)
  const confirm = (dontAskAgain: boolean): boolean => opener.confirm(dontAskAgain)
  const cancel = (): void => opener.cancel()

  return { pending, askBeforeOpening, loadLinkSettings, setAskBeforeOpening, request, confirm, cancel }
})
