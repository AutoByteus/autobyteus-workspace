/**
 * The AutoByteus side of an extension page's message bridge (extension-contract.md §5). The page runs in a sandboxed
 * frame with an opaque origin, so the bridge accepts a message only when its `event.source` is that frame's window and
 * replies to that window. `{ id, call, input }` becomes one action call; `{ resize: { height } }` (no id, no reply)
 * sets the frame's height, clamped to 48–2000 px. When the page loads it is told once, as `{ locale, ownComputer,
 * nodeName, open }`: the app's language, whether this window is that computer's own desktop window, the node's name, and
 * (autobyteus-951) what another page asked this page to open, or `null`.
 * `{ openUrl }` (no id, no reply; autobyteus-661) opens an `https:` link in the owner's browser, at most one per
 * extension every 3 seconds; the link is never logged.
 * autobyteus-834: `{ id, pickFolder: true }` opens the system's folder window and answers `{ path }` (null when closed),
 * in the computer's own window only; `{ statusChanged: true }` (no id, no reply) has the card read its status now. A
 * refused call's answer carries its `code`.
 * autobyteus-945 (no id, no reply): `{ openPage: 'phoneSetup' | 'manageNodes' }` opens one of these two pages of the app
 * (a `device` beside it, as contract 6 and 7 pages send, is ignored); `{ saveFile: { fileName, content } }` saves a `.conf`
 * file of at most 64 KB with the system's own save, which a sandboxed frame cannot. Its content is never logged.
 */
export const EXTENSION_PAGE_MIN_HEIGHT = 48
export const EXTENSION_PAGE_MAX_HEIGHT = 2000
/** At most one link per extension in this window every this many milliseconds (contract §5 `openUrl`). */
export const EXTENSION_PAGE_OPEN_URL_INTERVAL_MS = 3_000
const lastOpenedAt = new Map<string, number>()
export const EXTENSION_PAGE_MAX_FILE_BYTES = 64 * 1024
export type ExtensionPageTarget = 'phoneSetup' | 'manageNodes'

/** A plain file name ending in `.conf`: no folder, no hidden name. */
const isSavableFile = (fileName: unknown, content: unknown): content is string => typeof fileName === 'string'
  && /^[^./\\\u0000-\u001f][^/\\\u0000-\u001f]{0,119}\.conf$/.test(fileName)
  && typeof content === 'string' && new TextEncoder().encode(content).length <= EXTENSION_PAGE_MAX_FILE_BYTES

/** `https:` only: anything else (http, javascript, file, data, …) is refused. */
export const isOpenableExtensionPageUrl = (url: unknown): url is string => {
  if (typeof url !== 'string') return false
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

/** autobyteus-951: what a link from another page of the app asked an extension page to open. */
export type ExtensionPageOpen = Readonly<{ panel: 'addPhone' } | { panel: 'newCode'; device: string }>

/** What a page is told once, when it has loaded. */
export type ExtensionPageWindow = Readonly<{
  locale: string
  /** This window is the computer's own desktop window: it can open the system's folder window. */
  ownComputer: boolean
  nodeName: string
  open: ExtensionPageOpen | null
}>

export type ExtensionPageBridge = Readonly<{
  /** Call when the frame's document has loaded. */
  pageLoaded(window: ExtensionPageWindow): void
  dispose(): void
}>

const codeOf = (cause: unknown): string => {
  const code = (cause as { code?: unknown } | null)?.code
  return typeof code === 'string' ? code : 'ACTION_FAILED'
}

export const connectExtensionPage = (input: Readonly<{
  /** The extension whose page this is: the `openUrl` limit is per extension. */
  extensionId: string
  frame: () => HTMLIFrameElement | null
  call: (action: string, actionInput: unknown) => Promise<unknown>
  resize: (height: number) => void
  /** Opens a checked link in the owner's browser (the desktop's main process, or a new browser tab). */
  openUrl: (url: string) => void
  /** The system's folder window; `null` when this window is not the computer's own. */
  folderPicker: () => (() => Promise<string | null>) | null
  statusChanged: () => void
  openPage: (page: ExtensionPageTarget) => void
  saveFile: (fileName: string, content: string) => void
  now?: () => number
}>): ExtensionPageBridge => {
  const now = input.now ?? Date.now
  const onMessage = async (event: MessageEvent): Promise<void> => {
    const page = input.frame()?.contentWindow
    if (!page || event.source !== page) return
    const message = event.data as {
      id?: unknown; call?: unknown; input?: unknown; resize?: { height?: unknown }; openUrl?: unknown; pickFolder?: unknown; statusChanged?: unknown
      openPage?: unknown; saveFile?: { fileName?: unknown; content?: unknown } | null
    } | null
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
    if (message.id === undefined && message.statusChanged === true) {
      input.statusChanged()
      return
    }
    if (message.id === undefined && (message.openPage === 'phoneSetup' || message.openPage === 'manageNodes')) {
      input.openPage(message.openPage)
      return
    }
    if (message.id === undefined && message.saveFile) {
      const { fileName, content } = message.saveFile
      if (isSavableFile(fileName, content)) input.saveFile(fileName as string, content)
      else console.warn(`Extensions: refused a file for ${input.extensionId}: only a .conf file of at most 64 KB is saved`)
      return
    }
    const { id, call } = message
    if (typeof id !== 'string') return
    const answer = async (output: () => Promise<unknown>): Promise<void> => {
      try {
        page.postMessage({ id, ok: true, output: JSON.parse(JSON.stringify((await output()) ?? null)) }, '*')
      } catch (cause) {
        page.postMessage({ id, ok: false, error: cause instanceof Error ? cause.message : String(cause), code: codeOf(cause) }, '*')
      }
    }
    if (message.pickFolder === true) {
      const pick = input.folderPicker()
      if (!pick) {
        page.postMessage({ id, ok: false, error: 'NOT_OWN_COMPUTER', code: 'NOT_OWN_COMPUTER' }, '*')
        return
      }
      await answer(async () => ({ path: await pick() }))
      return
    }
    if (typeof call !== 'string') return
    await answer(() => input.call(call, message.input ?? null))
  }
  window.addEventListener('message', onMessage)
  return Object.freeze({
    pageLoaded: ({ locale, ownComputer, nodeName, open }: ExtensionPageWindow) =>
      input.frame()?.contentWindow?.postMessage({ locale, ownComputer, nodeName, open }, '*'),
    dispose: () => window.removeEventListener('message', onMessage),
  })
}
