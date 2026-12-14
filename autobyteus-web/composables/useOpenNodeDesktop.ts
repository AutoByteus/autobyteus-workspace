import { nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useComputerFocus } from '~/composables/useComputerFocus'
import { useRightSideTabs } from '~/composables/useRightSideTabs'
import { useAgentSelectionStore } from '~/stores/agentSelectionStore'
import { resolveSelectionRoute } from '~/services/workspace/workspaceNavigationService'

/** Same conversation and Computers tab as a kept computer, but the node's own View only tile. */
export function useOpenNodeDesktop() {
  const router = useRouter()
  const selection = useAgentSelectionStore()
  const tabs = useRightSideTabs()
  const { openNodeDesktop } = useComputerFocus()
  return async () => {
    const { selectedType: type, selectedRunId: runId } = selection
    await router.push(runId && (type === 'agent' || type === 'team') ? resolveSelectionRoute({ type, runId }) : '/chat')
    await nextTick()
    await openNodeDesktop(tab => tabs.selectTabExplicitly(tab))
  }
}
