import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useStartSurfaceTools } from '~/composables/layout/useStartSurfaceTools'
import { useRightPanel } from '~/composables/useRightPanel'
import { useRightSideTabs } from '~/composables/useRightSideTabs'
import { useBuilderPageStore } from '~/stores/builderPageStore'
import { builderPages, type BuilderPageId } from '~/utils/builder/builderPages'

/** Each builder has its own tab and remembered visibility. Only a user's change of the
 * shared panel also counts outside the page, not opening a builder with its stored choice. */
export function useBuilderSide(id: BuilderPageId, presence: () => 'unknown' | 'missing' | 'ready') {
  const page = useBuilderPageStore()
  const place = builderPages[id].tools
  const { isRightPanelVisible, setRightPanelVisible } = useRightPanel()
  const { activeTab, setActiveTab } = useRightSideTabs()
  const { startToolsOpen, writeStored } = useStartSurfaceTools(place)

  // Nuxt sets up the incoming page before unmounting the previous one. Only on mount
  // has the outgoing builder restored the panel and tab from outside the two pages.
  onMounted(() => {
    const before = { visible: isRightPanelVisible.value, tab: activeTab.value }
    let ours = before.visible
    page.page = id
    page.state = 'missing'
    watch(presence, state => {
      if (state === 'unknown') return // Keep the last known state during a reread.
      page.state = state
      if (state !== 'ready') return
      ours = startToolsOpen.value
      setRightPanelVisible(ours)
      setActiveTab(place)
    }, { immediate: true })
    watch(isRightPanelVisible, visible => {
      if (visible === ours) return
      writeStored(visible)
      before.visible = ours = visible
    })
    onBeforeUnmount(() => {
      page.state = 'closed'
      setRightPanelVisible(before.visible)
      if (activeTab.value === place) setActiveTab(before.tab)
    })
  })
}
