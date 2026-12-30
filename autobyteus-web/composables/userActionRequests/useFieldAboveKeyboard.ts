import { onBeforeUnmount, watch, type Ref } from 'vue'

export const useFieldAboveKeyboard = (card: Ref<HTMLElement | null>, phone: boolean): void => {
  const feedOf = (element: HTMLElement) => element.closest<HTMLElement>('[data-testid="agent-conversation-feed"]')
  let observer: ResizeObserver | null = null

  watch(card, (element) => {
    observer?.disconnect()
    if (!element) return
    const feed = feedOf(element)
    if (!phone || !feed) return
    observer = new ResizeObserver(() => {
      const field = document.activeElement
      if (field instanceof HTMLTextAreaElement && element.contains(field)) {
        window.requestAnimationFrame(() => (field.closest('[data-testid="user-request-question"]') ?? field).scrollIntoView({ block: 'nearest' }))
      }
    })
    observer.observe(feed)
  }, { flush: 'post' })
  onBeforeUnmount(() => { observer?.disconnect() })
}
