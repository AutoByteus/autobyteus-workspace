import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { computed, defineComponent, h, inject, nextTick } from 'vue'
import WorkspaceToolShell from '../WorkspaceToolShell.vue'
import { START_SURFACE_SIDE, useStartSurfaceTools, type StartSurfaceSide, type StartToolsOf } from '~/composables/layout/useStartSurfaceTools'
import { RESPONSIVE_WORKSPACE_SHELL_KEY } from '~/composables/layout/useResponsiveWorkspaceShell'
import { useRightPanel } from '~/composables/useRightPanel'
import { useAgentBuilderPageStore } from '~/stores/agentBuilderPageStore'
import { resolveResponsiveWorkspaceShellState } from '~/utils/layout/responsiveLayoutPolicy'

const Drawer = defineComponent({
  props: { aside: Boolean },
  emits: ['close'],
  setup(props, { emit }) {
    return () => h('button', { 'data-test': 'drawer', 'data-aside': String(props.aside), onClick: () => emit('close') })
  },
})

const wrappers: ReturnType<typeof mount>[] = []
/** A start surface in a window too narrow for the tools beside it. */
const mountNarrowShell = (props: { startToolsOf?: StartToolsOf; toolsAside?: boolean }) => {
  const right = useRightPanel()
  const policy = computed(() => resolveResponsiveWorkspaceShellState({
    viewportWidth: 800, viewportHeight: 700, leftPanelPreference: 'visible', leftPanelPreferredWidth: 320,
    rightPanelPreference: right.isRightPanelVisible.value ? 'visible' : 'hidden-by-user',
    rightPanelPreferredWidth: right.preferredRightPanelWidth.value, rightPanelResizeIntent: 'automatic',
  }))
  let side!: StartSurfaceSide
  const Page = defineComponent({ setup() { side = inject(START_SURFACE_SIDE)!; return () => h('div', 'page') } })
  const wrapper = mount(WorkspaceToolShell, {
    props: { startSurface: true, ...props },
    slots: { default: Page },
    global: {
      provide: { [RESPONSIVE_WORKSPACE_SHELL_KEY as symbol]: policy },
      stubs: {
        WorkspaceRightToolDrawer: Drawer, RightSideTabs: true, RightSidebarStrip: true,
        StartSurfaceToolsToggle: { emits: ['open'], template: '<button data-test="open-tools" @click="$emit(\'open\')" />' },
      },
    },
  })
  wrappers.push(wrapper)
  return { wrapper, side: () => side }
}

describe('the tool shell of the Agent Builder page (autobyteus-927)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    window.localStorage.clear()
    useRightPanel().setRightPanelVisible(true)
    useStartSurfaceTools('builder').writeStored(true)
    useStartSurfaceTools('chat').writeStored(false)
    useAgentBuilderPageStore().state = 'ready'
  })
  afterEach(() => { wrappers.splice(0).forEach((wrapper) => wrapper.unmount()) })

  it('does not take closing the tools over the page as closing them beside it', async () => {
    const { wrapper } = mountNarrowShell({ startToolsOf: 'builder' })
    await wrapper.get('[data-test="open-tools"]').trigger('click')

    await wrapper.get('[data-test="drawer"]').trigger('click')

    expect(wrapper.find('[data-test="drawer"]').exists()).toBe(false)
    expect(window.localStorage.getItem('autobyteus.agentBuilder.toolsOpen')).toBe('1')
    // What he does here says nothing about New chat's.
    expect(window.localStorage.getItem('autobyteus.chat.startToolsOpen')).toBe('0')
  })

  it('still takes it as closing them on New chat', async () => {
    useAgentBuilderPageStore().state = 'closed'
    const { wrapper } = mountNarrowShell({})
    await wrapper.get('[data-test="open-tools"]').trigger('click')
    expect(window.localStorage.getItem('autobyteus.chat.startToolsOpen')).toBe('1')

    await wrapper.get('[data-test="drawer"]').trigger('click')

    expect(window.localStorage.getItem('autobyteus.chat.startToolsOpen')).toBe('0')
  })

  it('tells the page that the tools open over it, and lets it close them', async () => {
    const { wrapper, side } = mountNarrowShell({ startToolsOf: 'builder' })
    expect(side().over.value).toBe(true)
    expect(side().width.value).toBe(0)

    side().open()
    await nextTick()
    expect(side().drawer.value).toBe(true)
    expect(wrapper.find('[data-test="drawer"]').exists()).toBe(true)

    side().closeDrawer()
    await nextTick()
    expect(wrapper.find('[data-test="drawer"]').exists()).toBe(false)
  })

  it('passes on to the drawer that it has to make way', async () => {
    const { wrapper } = mountNarrowShell({ startToolsOf: 'builder', toolsAside: true })
    await wrapper.get('[data-test="open-tools"]').trigger('click')

    expect(wrapper.get('[data-test="drawer"]').attributes('data-aside')).toBe('true')
  })
})
