import { defineStore } from 'pinia'
import { ref } from 'vue'

/** Nothing (the page is not open), that no builder is on this node, or the field. */
export type AgentBuilderPageState = 'closed' | 'missing' | 'ready'

/**
 * What the Agent Builder's main page shows now (autobyteus-927). Only the page writes it; the right side reads it. It
 * imports no other store, so that the tabs of every run view do not come to depend on the draft and launch code.
 */
export const useAgentBuilderPageStore = defineStore('agentBuilderPage', () => {
  const state = ref<AgentBuilderPageState>('closed')
  return { state }
})
