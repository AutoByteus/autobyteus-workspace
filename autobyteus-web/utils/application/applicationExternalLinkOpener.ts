/**
 * The Link Opening Rules (autobyteus-749, DS-003, design-spec "Link Opening Rules"). An application's page only asks
 * (event L); this opener decides. It first refuses what may never open; then an application that asks gets
 * AutoByteus's box, whose Open is the user's proof, and a trusted application ("Don't ask again") opens at once, one
 * per click. It holds the one request in hand at a time: the box, or a request being decided.
 */
export type ApplicationLinkRequest = Readonly<{ applicationId: string; url: string }>

/** The box's request: shown at `shownAt` (the box's Open ignores input for its first 500 ms). */
export type PendingApplicationLink = Readonly<{ applicationId: string; url: string; shownAt: number }>

export type ApplicationLinkRefusal =
  | 'busy'
  | 'not_shown'
  | 'something_open'
  | 'not_web'
  | 'autobyteus_address'
  | 'no_activation'
  | 'quiet'

export type ApplicationLinkDecision =
  | Readonly<{ kind: 'refused'; reason: ApplicationLinkRefusal }>
  | Readonly<{ kind: 'asking' }>
  | Readonly<{ kind: 'opened' }>

export type ApplicationExternalLinkOpenerDependencies = Readonly<{
  isDesktop: boolean
  /** Desktop: L-IPC `application-page:open-url` (main checks the scheme again). */
  openInDesktop: (applicationId: string, url: string) => void
  /** Browser: `window.open(url, '_blank', 'noopener,noreferrer')`, which consumes the window's activation. */
  openInBrowser: (url: string) => void
  /** Desktop: a `window.open('about:blank')` that main denies; it consumes the window's activation (A-14). */
  consumeActivation: () => void
  /** A recent click or key press in AutoByteus's window (`navigator.userActivation.isActive`). */
  hasActivation: () => boolean
  /** The window's origin and the bound node's: a link there would carry the node's credentials in a browser. */
  autobyteusOrigins: () => readonly string[]
  /** The request comes from the application on screen, and it runs. */
  isShownAndRunning: (applicationId: string) => boolean
  /** A ⋯ or strip menu, a side panel, the Stop question or the narrow drawer is open. */
  isSomethingOpen: () => boolean
  isTrusted: (applicationId: string) => Promise<boolean>
  /** "Don't ask again" with Open. */
  trust: (applicationId: string) => Promise<void>
  /** The box appeared or went away. */
  onPendingChange: (pending: PendingApplicationLink | null) => void
  now: () => number
}>

/** After a Cancel or Esc, that application's requests are refused for this long (the extension bridge's interval). */
export const APPLICATION_LINK_QUIET_MS = 3_000
/** After this many Cancels in a row in one visit, the application's requests are refused for the rest of the visit. */
export const APPLICATION_LINK_CANCELS_PER_VISIT = 2
/** Open (and Enter) ignore input for this long after the box appears (AR-006). */
export const APPLICATION_LINK_OPEN_GUARD_MS = 500

const webUrlOf = (raw: string): URL | null => {
  try {
    const url = new URL(raw)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

export const createApplicationExternalLinkOpener = (deps: ApplicationExternalLinkOpenerDependencies) => {
  let pending: PendingApplicationLink | null = null
  let deciding = false
  const lastCancelAt = new Map<string, number>()
  const cancelsInARow = new Map<string, number>()

  const setPending = (next: PendingApplicationLink | null): void => {
    pending = next
    deps.onPendingChange(next)
  }

  /** The refusals every request meets, before and again after the trust lookup. */
  const refusalOf = (request: ApplicationLinkRequest, url: URL | null): ApplicationLinkRefusal | null => {
    if (!deps.isShownAndRunning(request.applicationId)) return 'not_shown'
    if (deps.isSomethingOpen()) return 'something_open'
    if (!url) return 'not_web'
    if (deps.autobyteusOrigins().includes(url.origin)) return 'autobyteus_address'
    if (!deps.hasActivation()) return 'no_activation'
    const cancelledAt = lastCancelAt.get(request.applicationId)
    if (cancelledAt !== undefined && deps.now() - cancelledAt < APPLICATION_LINK_QUIET_MS) return 'quiet'
    if ((cancelsInARow.get(request.applicationId) ?? 0) >= APPLICATION_LINK_CANCELS_PER_VISIT) return 'quiet'
    return null
  }

  /** One open per click: the activation is consumed before the link leaves (desktop), or by `window.open` (browser). */
  const openNow = (applicationId: string, url: string): void => {
    if (deps.isDesktop) {
      deps.consumeActivation()
      deps.openInDesktop(applicationId, url)
    } else {
      deps.openInBrowser(url)
    }
  }

  const request = async (input: ApplicationLinkRequest): Promise<ApplicationLinkDecision> => {
    if (pending || deciding) return { kind: 'refused', reason: 'busy' }
    const url = webUrlOf(input.url)
    const refusal = refusalOf(input, url)
    if (refusal || !url) return { kind: 'refused', reason: refusal ?? 'not_web' }
    deciding = true
    let trusted: boolean
    try {
      trusted = await deps.isTrusted(input.applicationId)
    } catch {
      trusted = false
    } finally {
      deciding = false
    }
    // The window may have changed while the node answered (a menu, the shown app, the activation).
    const refusalAfter = refusalOf(input, url)
    if (refusalAfter) return { kind: 'refused', reason: refusalAfter }
    if (trusted) {
      openNow(input.applicationId, url.href)
      return { kind: 'opened' }
    }
    setPending({ applicationId: input.applicationId, url: url.href, shownAt: deps.now() })
    return { kind: 'asking' }
  }

  /** The box's Open (a click or Enter on AutoByteus's own element). Answers whether it opened. */
  const confirm = (dontAskAgain: boolean): boolean => {
    const current = pending
    if (!current || deps.now() - current.shownAt < APPLICATION_LINK_OPEN_GUARD_MS) return false
    setPending(null)
    cancelsInARow.delete(current.applicationId)
    openNow(current.applicationId, current.url)
    if (dontAskAgain) void deps.trust(current.applicationId).catch(() => undefined)
    return true
  }

  /** Cancel, Esc, or the end of Full screen with the box open. */
  const cancel = (): void => {
    const current = pending
    if (!current) return
    setPending(null)
    lastCancelAt.set(current.applicationId, deps.now())
    cancelsInARow.set(current.applicationId, (cancelsInARow.get(current.applicationId) ?? 0) + 1)
  }

  /** The visit ends when the user leaves the shown application or enters it again: the Cancel count starts over. */
  const endVisit = (): void => {
    if (pending) setPending(null)
    cancelsInARow.clear()
  }

  return { request, confirm, cancel, endVisit, pending: (): PendingApplicationLink | null => pending }
}

export type ApplicationExternalLinkOpener = ReturnType<typeof createApplicationExternalLinkOpener>
