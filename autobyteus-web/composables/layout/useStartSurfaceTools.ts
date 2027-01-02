import { computed, ref, watch, type ComputedRef, type InjectionKey, type Ref } from 'vue'
import { useRightPanel } from '~/composables/useRightPanel'
import { knownRunWorkspaceOf } from '~/services/workspace/runWorkspaceChoice'
import { builderPages } from '~/utils/builder/builderPages'
import { useBuilderPageStore } from '~/stores/builderPageStore'
import type { RunWorkspaceChoice } from '~/types/runSettings/RunWorkspaceChoice'
import type { WorkspaceMetadata } from '~/types/workspace/WorkspaceMetadata'

/**
 * REQ-020: the start surfaces (New chat, the Org launch page) keep the right tools (Files,
 * Terminal, …) behind one small icon. Closed until opened; the choice is remembered, holds across
 * switches, and opening also opens the shared panel, so a run started from the page keeps it.
 * Each builder page keeps its own choice, with its tools open at first.
 */
export type StartToolsOf = 'chat' | 'builder' | 'apps'

const PLACES: Record<StartToolsOf, { key: string; openAtFirst: boolean }> = {
  chat: { key: 'autobyteus.chat.startToolsOpen', openAtFirst: false },
  apps: { key: builderPages.appBuilder.storage + '.toolsOpen', openAtFirst: true },
  builder: { key: builderPages.agentBuilder.storage + '.toolsOpen', openAtFirst: true },
}

const readStored = ({ key, openAtFirst }: { key: string; openAtFirst: boolean }): boolean => {
  try {
    const value = localStorage.getItem(key)
    return value === '1' || (openAtFirst && value !== '0')
  } catch { return openAtFirst }
}
const stored: Record<StartToolsOf, Ref<boolean>> = {
  chat: ref(readStored(PLACES.chat)),
  apps: ref(readStored(PLACES.apps)),
  builder: ref(readStored(PLACES.builder)),
}

export function useStartSurfaceTools(of: StartToolsOf = 'chat') {
  const { isRightPanelVisible, setRightPanelVisible } = useRightPanel()
  const page = useBuilderPageStore()
  const startToolsOpen = stored[of]
  const writeStored = (open: boolean) => {
    startToolsOpen.value = open
    try { localStorage.setItem(PLACES[of].key, open ? '1' : '0') } catch { /* private mode */ }
  }
  const toolsOpen = computed(() => startToolsOpen.value && isRightPanelVisible.value)
  // The panel's own close button hides the shared panel; the start surface it was closed on remembers that.
  watch(isRightPanelVisible, (visible) => {
    const current = page.state === 'closed' ? 'chat' : builderPages[page.page].tools
    if (!visible && startToolsOpen.value && of === current) writeStored(false)
  })
  const openTools = () => {
    writeStored(true)
    setRightPanelVisible(true)
  }
  const closeTools = () => writeStored(false)
  return { toolsOpen, startToolsOpen, writeStored, openTools, closeTools }
}

/** What a start surface knows of the tools beside it. */
export interface StartSurfaceSide {
  /** What the docked tools take from the window; 0 when they are not beside the page. */
  width: Ref<number>
  /** Shows the tools beside the page or in a drawer if the window is narrow. */
  open: () => void
  /** Closes the tools when they are open over the page. */
  closeDrawer: () => void
}
export const START_SURFACE_SIDE: InjectionKey<StartSurfaceSide> = Symbol('startSurfaceSide')

/** The workspace Files and Terminal use on a start surface: the one chosen there. */
export type StartSurfaceWorkspace = Readonly<{ workspaceId: string | null; workspaceMetadata: WorkspaceMetadata | null }>
export const START_SURFACE_WORKSPACE: InjectionKey<ComputedRef<StartSurfaceWorkspace | null>> = Symbol('startSurfaceWorkspace')

/** Read-only: a typed folder that is not a known workspace yet has no files to show. */
export const startSurfaceWorkspaceOf = (choice: RunWorkspaceChoice | null | undefined): StartSurfaceWorkspace =>
  knownRunWorkspaceOf(choice)
