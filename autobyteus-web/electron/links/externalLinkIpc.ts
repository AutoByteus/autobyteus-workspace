import type { IpcMain } from 'electron'

type OpenExternal = (url: string) => Promise<void>
type Log = (line: string) => void

/** `extension-page:open-url` takes `{ extensionId, url }` (extension contract §5 `openUrl`, autobyteus-661). */
export const EXTENSION_PAGE_OPEN_URL_CHANNEL = 'extension-page:open-url'

/** `application-page:open-url` takes `{ applicationId, url }` (autobyteus-749, L-IPC): a link an application asked for. */
export const APPLICATION_PAGE_OPEN_URL_CHANNEL = 'application-page:open-url'

/** Only `https:` links leave an extension page; anything else (http, javascript, file, data, …) is refused. */
export const isOpenableExtensionLink = (url: unknown): url is string => {
  if (typeof url !== 'string') return false
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

/** An application's link opens only as an `http:` or `https:` address (javascript, file, data, mailto, … are refused). */
export const isOpenableApplicationLink = (url: unknown): url is string => {
  if (typeof url !== 'string') return false
  try {
    const protocol = new URL(url).protocol
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * The main process's link openers:
 * - `open-external-link`: the app's own links (unchanged behavior);
 * - `extension-page:open-url`: a link an extension page asked for (contract §5 `openUrl`). It is checked here again
 *   (`https:` only) and opened with `shell.openExternal`. The link itself is never logged: only that one was opened for
 *   that extension, or why it was refused. The renderer's bridge keeps the per-extension rate limit.
 * - `application-page:open-url`: a link an application's page asked for, after AutoByteus's renderer allowed it (the
 *   Link Opening Rules, autobyteus-749). The scheme is checked here again (`http:`/`https:`); the link is never logged.
 */
export const registerExternalLinkIpc = (ipc: Pick<IpcMain, 'handle'>, openExternal: OpenExternal, log: Log): void => {
  ipc.handle('open-external-link', async (_event, url: string) => {
    try {
      await openExternal(url)
      return { success: true }
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) }
    }
  })
  ipc.handle(EXTENSION_PAGE_OPEN_URL_CHANNEL, async (_event, input: { extensionId?: unknown; url?: unknown } | null) => {
    const extensionId = typeof input?.extensionId === 'string' ? input.extensionId.slice(0, 80) : 'an extension'
    if (!isOpenableExtensionLink(input?.url)) {
      log(`Extensions: refused a link for ${extensionId}: only https links open`)
      return { opened: false }
    }
    try {
      await openExternal(input.url)
      log(`Extensions: opened a link for ${extensionId}`)
      return { opened: true }
    } catch (error) {
      log(`Extensions: could not open a link for ${extensionId}: ${error instanceof Error ? error.name : 'error'}`)
      return { opened: false }
    }
  })
  ipc.handle(APPLICATION_PAGE_OPEN_URL_CHANNEL, async (_event, input: { applicationId?: unknown; url?: unknown } | null) => {
    const applicationId = typeof input?.applicationId === 'string' ? input.applicationId.slice(0, 120) : 'an application'
    if (!isOpenableApplicationLink(input?.url)) {
      log(`Applications: refused a link for ${applicationId}: only http and https links open`)
      return { opened: false }
    }
    try {
      await openExternal(input.url)
      log(`Applications: opened a link for ${applicationId}`)
      return { opened: true }
    } catch (error) {
      log(`Applications: could not open a link for ${applicationId}: ${error instanceof Error ? error.name : 'error'}`)
      return { opened: false }
    }
  })
}
