import { nextTick, onMounted, watch } from 'vue'
import type { ShownOpenRequest } from './useShownOpenRequest'
import type { EarlierHistoryState } from '~/services/agentStreaming/earlierHistory'

/** One opening move. Losing a row later still retrieves its page without moving the reader. */
export function useRequestInFeed(
  props: { formRequestId?: string | null; openRequest?: ShownOpenRequest | null; canLoadEarlier?: boolean; historyState?: EarlierHistoryState },
  anchoring: () => boolean,
  loadEarlier: () => void,
  container: () => HTMLElement | null,
  write: (move: (feed: HTMLElement) => void) => void,
) {
  let locating = true
  const stop = () => { locating = false }
  const reset = () => { locating = true; void nextTick(check) }
  const row = (id: string) => container()?.querySelector<HTMLElement>(`[data-user-action-request="${id}"]`)
  const place = (id: string) => {
    const card = row(id)
    if (!card) return false
    write(feed => { feed.scrollTop += card.getBoundingClientRect().top - feed.getBoundingClientRect().top })
    return true
  }

  // Capture before the two rows change, even if the old form is about to lose focus.
  watch(() => props.formRequestId, (next, previous) => {
    if (!next || !previous) return
    const feed = container()
    const old = row(previous)
    if (!feed || !old) return
    const frame = feed.getBoundingClientRect()
    const before = old.getBoundingClientRect()
    const visible = before.bottom > frame.top && before.top < frame.bottom
    const focused = old.contains(document.activeElement)
    const offset = Math.max(0, before.top - frame.top)
    stop()
    void nextTick(() => {
      if (props.formRequestId !== next || feed !== container()) return
      const form = row(next)
      const card = row(previous)
      if (!form || !card) return
      if (focused) form.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true })
      if (!visible) return
      write(el => {
        const view = el.getBoundingClientRect()
        const shift = card.getBoundingClientRect().top - view.top - offset
        const rect = form.getBoundingClientRect()
        const needed = rect.bottom - view.bottom
        el.scrollTop += Math.min(rect.top - view.top, Math.max(shift, needed))
      })
    })
  })

  const check = () => {
    const request = props.openRequest
    if (!request || anchoring() || props.historyState !== 'idle') return
    if (request.row === 'missing') {
      if (props.canLoadEarlier) loadEarlier()
    } else if (locating && place(request.id)) stop()
  }
  onMounted(() => { void nextTick(check) })
  watch([() => props.openRequest, () => props.canLoadEarlier, () => props.historyState, anchoring],
    () => nextTick(check), { flush: 'post' })
  return { stop, reset }
}
