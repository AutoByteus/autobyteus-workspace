/**
 * A stand-in for the screen's full screen in tests (autobyteus-749): the test DOM has none. `requestFullscreen` on any
 * element makes it the full-screen element and fires `fullscreenchange`; `exitFullscreen` ends it the same way, as Esc
 * does. `refuse()` makes the next request fail, as a browser that refuses full screen.
 */
export type FullScreenDouble = Readonly<{
  /** The browser's Esc: ends full screen as the user would. */
  pressEsc: () => void
  /** Another element (a video in the page, say) goes full screen. */
  enterElement: (element: Element) => void
  refuse: () => void
  element: () => Element | null
  restore: () => void
}>

export const installFullScreenDouble = (doc: Document = document): FullScreenDouble => {
  let current: Element | null = null
  let refuseNext = false
  const change = (next: Element | null): void => {
    current = next
    doc.dispatchEvent(new Event('fullscreenchange'))
  }
  const proto = Element.prototype as Element & { requestFullscreen?: () => Promise<void> }
  const originalRequest = proto.requestFullscreen
  Object.defineProperty(doc, 'fullscreenElement', { configurable: true, get: () => current })
  Object.defineProperty(doc, 'exitFullscreen', {
    configurable: true,
    value: async () => { if (current) change(null) },
  })
  proto.requestFullscreen = async function requestFullscreen(this: Element) {
    if (refuseNext) {
      refuseNext = false
      throw new TypeError('Permissions check failed')
    }
    change(this)
  }
  return {
    pressEsc: () => { if (current) change(null) },
    enterElement: (element) => change(element),
    refuse: () => { refuseNext = true },
    element: () => current,
    restore: () => {
      current = null
      delete (doc as { fullscreenElement?: unknown }).fullscreenElement
      delete (doc as { exitFullscreen?: unknown }).exitFullscreen
      if (originalRequest) proto.requestFullscreen = originalRequest
      else delete (proto as { requestFullscreen?: unknown }).requestFullscreen
    },
  }
}
