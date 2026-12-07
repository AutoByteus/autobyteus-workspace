/**
 * Full screen for an entered application (autobyteus-749, DS-002): the screen's own full screen of AutoByteus's page
 * (`document.documentElement`), left with Esc by the browser, or by Chromium in the desktop app (A-02). The screen is the
 * source of truth: only its own document element counts, never another element's full screen.
 */
export type ApplicationFullScreen = Readonly<{
  /** Asks the screen for full screen (call it from the user's click); answers whether it went full screen. */
  request: () => Promise<boolean>
  exit: () => void
  isActive: () => boolean
  /** Follows the screen's `fullscreenchange`; returns the unsubscribe. */
  onChange: (listener: (active: boolean) => void) => () => void
}>

type FullScreenDocument = Pick<Document, 'documentElement' | 'addEventListener' | 'removeEventListener'> & {
  fullscreenElement?: Element | null
  exitFullscreen?: () => Promise<void>
}

export const createApplicationFullScreen = (doc: FullScreenDocument): ApplicationFullScreen => {
  const isActive = (): boolean => Boolean(doc.fullscreenElement) && doc.fullscreenElement === doc.documentElement
  return {
    request: async () => {
      const element = doc.documentElement as Element & { requestFullscreen?: () => Promise<void> }
      if (typeof element.requestFullscreen !== 'function') return false
      try {
        await element.requestFullscreen()
      } catch {
        return false
      }
      return isActive()
    },
    exit: () => {
      if (isActive()) void doc.exitFullscreen?.().catch(() => undefined)
    },
    isActive,
    onChange: (listener) => {
      const handle = (): void => listener(isActive())
      doc.addEventListener('fullscreenchange', handle)
      return () => doc.removeEventListener('fullscreenchange', handle)
    },
  }
}
