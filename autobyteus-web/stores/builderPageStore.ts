import { defineStore } from 'pinia'
import type { BuilderPageId } from '~/utils/builder/builderPages'
import { ref } from 'vue'

/** Nothing (the page is not open), that no builder is on this node, or the field. */
export type BuilderPageState = 'closed' | 'missing' | 'ready'

/**
 * Which builder page is open and whether to show its own tab. Only the page writes it; the right side reads it. It
 * imports no other store, so that the tabs of every run view do not come to depend on the draft and launch code.
 */
export const useBuilderPageStore = defineStore('builderPage', () => {
  const state = ref<BuilderPageState>('closed')
  const page = ref<BuilderPageId>('agentBuilder')
  return { page, state }
})
