import { onBeforeUnmount, watch } from 'vue'
import { useStartSurfaceTools } from '~/composables/layout/useStartSurfaceTools'
import { useRightPanel } from '~/composables/useRightPanel'
import { useRightSideTabs } from '~/composables/useRightSideTabs'

/**
 * The app's right side while the Agent Builder's page is open (autobyteus-927): open at first, with the tab Builder each
 * time he comes, and open or closed as he left it here. What the page does by itself says nothing about the rest of the
 * app: a conversation, also one of the Agent Builder, has its right side as every conversation. When he opens or closes
 * it himself, that counts there too, as in New chat.
 */
export function useBuilderSide(place: 'builder' | 'apps' = 'builder') {
  const { isRightPanelVisible, setRightPanelVisible } = useRightPanel()
  const { activeTab, setActiveTab } = useRightSideTabs()
  const { startToolsOpen, writeStored } = useStartSurfaceTools(place)
  const before = { visible: isRightPanelVisible.value, tab: activeTab.value }
  let ours = isRightPanelVisible.value
  /** The tab Builder, also where the window is too narrow for the panel and only its button shows. */
  const showBuilder = (): void => {
    ours = startToolsOpen.value
    setRightPanelVisible(ours)
    setActiveTab(place)
  }
  watch(isRightPanelVisible, (visible) => {
    writeStored(visible)
    if (visible !== ours) before.visible = visible
    ours = visible
  })
  onBeforeUnmount(() => {
    setRightPanelVisible(before.visible)
    if (activeTab.value === place) setActiveTab(before.tab)
  })
  return { showBuilder }
}
