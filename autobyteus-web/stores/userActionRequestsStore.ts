import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { useUserActionAnswersStore } from './userActionAnswersStore'
import type { ListedUserActionRequest, UserActionRequestsMessage } from '~/types/userActionRequests'

export const useUserActionRequestsStore = defineStore('userActionRequests', () => {
  const received = ref<ListedUserActionRequest[]>([])
  const answeredHere = reactive(new Set<string>())
  const answers = useUserActionAnswersStore()
  const requests = computed(() => received.value.filter(r => !answeredHere.has(r.requestId)))
  const anyOpen = computed(() => requests.value.length !== 0)
  const waitingRunIds = computed(() => new Set(requests.value.flatMap(r => r.runIds)))
  const waitingRunsKey = computed(() => JSON.stringify([...waitingRunIds.value].sort()))
  const isWaiting = (id: string) => waitingRunIds.value.has(id)
  function forget(id: string) {
    answeredHere.delete(id)
    answers.entries.delete(id)
  }
  function applyMessage(message: UserActionRequestsMessage) {
    const incoming = message.payload.requests
    const present = new Set(incoming.map(r => r.requestId))
    // Only the IDs this node has previously listed are its to retire.
    for (const request of received.value) if (!present.has(request.requestId)) forget(request.requestId)
    received.value = incoming
  }
  function markAnswered(id: string) {
    answeredHere.add(id)
    answers.entries.delete(id)
  }
  function reset() {
    received.value = []
    answeredHere.clear()
    answers.entries.clear()
  }
  return { received, answeredHere, requests, anyOpen, waitingRunIds, waitingRunsKey, isWaiting,
    applyMessage, markAnswered, forgetPeerRequest: forget, reset }
})
