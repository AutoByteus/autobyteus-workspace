import { nextTick, onMounted, watch } from 'vue'
import type { ShownOpenRequest } from './useShownOpenRequest'
import type { EarlierHistoryState } from '~/services/agentStreaming/earlierHistory'

/** One opening move. Losing a row later still retrieves its page without moving the reader. */
export function useRequestInFeed(
  props: { openRequest?: ShownOpenRequest | null; canLoadEarlier?: boolean; historyState?: EarlierHistoryState },
  anchoring: () => boolean,
  loadEarlier: () => void,
  place: (id: string) => boolean,
) {
  let locating = true
  const stop = () => { locating = false }
  const reset = () => { locating = true; void nextTick(check) }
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
