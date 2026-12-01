/**
 * The AutoByteus side of an extension page's message bridge (extension-contract.md §5). The page runs in a sandboxed
 * frame with an opaque origin, so the bridge accepts a message only when its `event.source` is that frame's window and
 * replies to that window. `{ id, call, input }` becomes one action call; `{ resize: { height } }` (no id, no reply)
 * sets the frame's height, clamped to 48–2000 px; the app's language is sent once, as `{ locale }`, when the page loads.
 * `{ openUrl }` (no id, no reply; autobyteus-661) opens an `https:` link in the owner's browser, at most one per
 * extension every 3 seconds; the link is never logged.
 */
export const EXTENSION_PAGE_MIN_HEIGHT = 48
export const EXTENSION_PAGE_MAX_HEIGHT = 2000
/** At most one link per extension in this window every this many milliseconds (contract §5 `openUrl`). */
export const EXTENSION_PAGE_OPEN_URL_INTERVAL_MS = 3_000
const lastOpenedAt = new Map<string, number>()

/** `https:` only: anything else (http, javascript, file, data, …) is refused. */
export const isOpenableExtensionPageUrl = (url: unknown): url is string => {
  if (typeof url !== 'string') return false
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

export type ExtensionPageBridge = Readonly<{
  /** Call when the frame's document has loaded. */
  pageLoaded(locale: string): void
  dispose(): void
}>

export const connectExtensionPage = (input: Readonly<{
  /** The extension whose page this is: the `openUrl` limit is per extension. */
  extensionId: string
  frame: () => HTMLIFrameElement | null
  call: (action: string, actionInput: unknown) => Promise<unknown>
  resize: (height: number) => void
  /** Opens a checked link in the owner's browser (the desktop's main process, or a new browser tab). */
  openUrl: (url: string) => void
  now?: () => number
}>): ExtensionPageBridge => {
  const now = input.now ?? Date.now
  const onMessage = async (event: MessageEvent): Promise<void> => {
    const page = input.frame()?.contentWindow
    if (!page || event.source !== page) return
    const message = event.data as { id?: unknown; call?: unknown; input?: unknown; resize?: { height?: unknown }; openUrl?: unknown } | null
    if (!message || typeof message !== 'object') return
    if (message.id === undefined && message.openUrl !== undefined) {
      if (!isOpenableExtensionPageUrl(message.openUrl)) {
        console.warn(`Extensions: refused a link for ${input.extensionId}: only https links open`)
        return
      }
      const last = lastOpenedAt.get(input.extensionId)
      if (last !== undefined && now() - last < EXTENSION_PAGE_OPEN_URL_INTERVAL_MS) {
        console.warn(`Extensions: ignored a link for ${input.extensionId}: one every 3 seconds`)
        return
      }
      lastOpenedAt.set(input.extensionId, now())
      input.openUrl(message.openUrl)
      return
    }
    if (message.id === undefined && message.resize) {
      const height = Number(message.resize.height)
      if (Number.isFinite(height) && height > 0) {
        input.resize(Math.min(Math.max(Math.round(height), EXTENSION_PAGE_MIN_HEIGHT), EXTENSION_PAGE_MAX_HEIGHT))
      }
      return
    }
    if (typeof message.id !== 'string' || typeof message.call !== 'string') return
    try {
      const output = await input.call(message.call, message.input ?? null)
      page.postMessage({ id: message.id, ok: true, output: JSON.parse(JSON.stringify(output ?? null)) }, '*')
    } catch (cause) {
      page.postMessage({ id: message.id, ok: false, error: cause instanceof Error ? cause.message : String(cause) }, '*')
    }
  }
  window.addEventListener('message', onMessage)
  return Object.freeze({
    pageLoaded: (locale: string) => input.frame()?.contentWindow?.postMessage({ locale }, '*'),
    dispose: () => window.removeEventListener('message', onMessage),
  })
}
