import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import SettingsPage from '../settings.vue'
import { Icon } from '@iconify/vue'

const settingsPageSource = readFileSync(resolve(process.cwd(), 'pages/settings.vue'), 'utf8')

const translationMap: Record<string, string> = {
  'settings.page.backAriaLabel': 'Back to workspace',
  'settings.page.backLabel': 'Back to Workspace',
  'settings.page.resizeNavigationLabel': 'Resize Settings menu',
  'settings.page.empty.title': 'Settings',
  'settings.page.empty.description': 'Select a category to configure settings.',
  'settings.page.sections.profile': 'Profile',
  'settings.page.sections.apiKeys': 'API Keys',
  'settings.page.sections.tokenUsage': 'Token Statistics',
  'settings.page.sections.display': 'Display',
  'settings.page.sections.language': 'Language',
  'settings.page.sections.localTools': 'Local Tools',
  'settings.page.sections.mcpServers': 'MCP Servers',
  'settings.page.sections.applications': 'Applications',
  'settings.page.sections.agentPackages': 'Agent Packages',
  'settings.page.sections.serverSettings': 'Server Settings',
  'settings.page.sections.extensions': 'Extensions',
  'settings.page.sections.updates': 'Updates',
  'settings.page.serverSettings.quick': 'Basics',
  'settings.page.serverSettings.embedding': 'Embedding',
  'settings.page.serverSettings.advanced': 'Advanced',
  'settings.page.serverSettings.migrations': 'Migrations',
}

const {
  routeMock,
  routerMock,
  serverStoreMock,
  windowNodeContextStoreMock,
} = vi.hoisted(() => ({
  routeMock: {
    query: {} as Record<string, unknown>,
  },
  routerMock: {
    push: vi.fn().mockResolvedValue(undefined),
  },
  serverStoreMock: {
    status: 'running',
  },
  windowNodeContextStoreMock: {
    isEmbeddedWindow: true,
  },
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeMock,
  useRouter: () => routerMock,
}))

vi.mock('~/stores/serverStore', () => ({
  useServerStore: () => serverStoreMock,
}))

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => windowNodeContextStoreMock,
}))

const mountSettings = () =>
  mount(SettingsPage, {
    global: {
      stubs: {
        ProfileSettings: { template: '<div data-testid="section-profile" />' },
        ProviderAPIKeyManager: { template: '<div data-testid="section-api-keys" />' },
        TokenUsageStatistics: { template: '<div data-testid="section-token-usage" />' },
        ConversationHistoryManager: { template: '<div data-testid="section-conversation-logs" />' },
        DisplaySettingsManager: { template: '<div data-testid="section-display" />' },
        LanguageSettingsManager: { template: '<div data-testid="section-language" />' },
        AboutSettingsManager: { template: '<div data-testid="section-updates" />' },
        ApplicationsManager: {
          emits: ['openServerSettings'],
          template: '<div data-testid="section-applications"><button data-testid="applications-open-server-settings" @click="$emit(\'openServerSettings\')" /></div>',
        },
        AgentPackagesManager: { template: '<div data-testid="section-agent-packages" />' },
        ExtensionsManager: { template: '<div data-testid="section-extensions" />' },
        ToolsManagementWorkspace: { template: '<div data-testid="section-tools-management" />' },
        ServerSettingsManager: {
          props: ['sectionMode'],
          template: '<div data-testid="section-server-settings">mode={{ sectionMode }}</div>',
        },
      },
      mocks: {
        $t: (key: string) => translationMap[key] ?? key,
      },
    },
  })

describe('settings page', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      media: '(min-width: 768px)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 })
    routeMock.query = {}
    serverStoreMock.status = 'running'
    windowNodeContextStoreMock.isEmbeddedWindow = true
    vi.clearAllMocks()
  })

  it('shows server settings section in remote windows', () => {
    windowNodeContextStoreMock.isEmbeddedWindow = false
    const wrapper = mountSettings()

    expect(wrapper.text()).toContain('API Keys')
    expect(wrapper.text()).not.toContain('Nodes')
    expect(wrapper.text()).toContain('Display')
    expect(wrapper.text()).toContain('Language')
    expect(wrapper.text()).toContain('Updates')
    expect(wrapper.text()).toContain('Local Tools')
    expect(wrapper.text()).toContain('MCP Servers')
    expect(wrapper.text()).toContain('Applications')
    expect(wrapper.text()).toContain('Agent Packages')
    expect(wrapper.text()).toContain('Server Settings')
    const sidebarText = wrapper.text()
    expect(sidebarText.indexOf('Server Settings')).toBeLessThan(sidebarText.indexOf('Updates'))
    expect(wrapper.get('[data-testid="settings-nav-back"]').attributes('aria-label')).toBe('Back to workspace')
  })

  it('shows the Settings menu items as text only and keeps the Back to Workspace arrow (autobyteus-320, AC-001)', () => {
    windowNodeContextStoreMock.isEmbeddedWindow = false
    const wrapper = mountSettings()
    const nav = wrapper.get('nav')

    const icons = nav.findAllComponents(Icon)
    expect(icons).toHaveLength(1)
    expect(icons[0]!.props('icon')).toBe('heroicons:arrow-left-20-solid')
    expect(wrapper.get('[data-testid="settings-nav-back"]').findComponent(Icon).exists()).toBe(true)
    // Every menu item (the top-level buttons other than Back) is its label alone.
    const menuItems = nav.findAll('li > button').filter((button) => button.attributes('data-testid') !== 'settings-nav-back')
    expect(menuItems.length).toBeGreaterThanOrEqual(12)
    for (const item of menuItems) {
      expect(item.findAll('svg, [class*="iconify"]'), item.text()).toHaveLength(0)
      expect(item.element.children).toHaveLength(1)
      expect(item.element.children[0]!.tagName).toBe('SPAN')
    }
  })

  it('gives navigation and content usable full-width regions at narrow viewports while preserving the desktop row', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 })
    const wrapper = mountSettings()
    const layout = wrapper.get('[data-testid="settings-page-layout"]')
    const navigation = wrapper.get('[data-testid="settings-page-navigation"]')
    const content = wrapper.get('[data-testid="settings-page-content"]')

    expect(layout.classes()).toEqual(expect.arrayContaining(['flex-col', 'min-w-0', 'md:flex-row']))
    expect(navigation.classes()).toEqual(expect.arrayContaining([
      'settings-page-navigation-resizable',
      'w-full',
      'max-h-[38dvh]',
      'overflow-y-auto',
      'md:max-h-none',
    ]))
    expect(content.classes()).toEqual(expect.arrayContaining(['min-h-0', 'min-w-0', 'flex-1']))
    expect(wrapper.get('[data-testid="settings-navigation-separator-anchor"]').classes()).toEqual(
      expect.arrayContaining(['hidden', 'w-0', 'md:block']),
    )
  })

  it('renders the original Settings layout with an overlaid semantic separator at 256px', async () => {
    const wrapper = mountSettings()
    await nextTick()
    const layout = wrapper.get('[data-testid="settings-page-layout"]')
    const navigation = wrapper.get('[data-testid="settings-page-navigation"]')
    const anchor = wrapper.get('[data-testid="settings-navigation-separator-anchor"]')
    const line = wrapper.get('[data-testid="settings-navigation-separator-line"]')
    const feedback = wrapper.get('[data-testid="settings-navigation-separator-feedback"]')
    const separator = wrapper.get('[data-testid="settings-navigation-resize-handle"]')

    expect(layout.attributes('style')).toContain('--settings-navigation-width: 256px')
    expect(navigation.classes()).not.toContain('md:border-r')
    expect(navigation.attributes('inert')).toBeUndefined()
    expect(navigation.attributes('aria-hidden')).toBeUndefined()
    expect(anchor.classes()).toEqual(expect.arrayContaining(['relative', 'w-0', 'overflow-visible', 'z-20']))
    expect(line.classes()).toEqual(expect.arrayContaining([
      'settings-navigation-separator-edge',
      'pointer-events-none',
      'w-px',
    ]))
    expect(line.attributes('style')).toContain('left: -1px')
    expect(feedback.classes()).toEqual(expect.arrayContaining([
      'settings-navigation-separator-feedback',
      'pointer-events-none',
      'w-1',
      'bg-transparent',
    ]))
    expect(feedback.attributes('style')).toContain('left: -2px')
    expect(separator.attributes('style')).toContain('left: -4px')
    expect(separator.attributes('role')).toBe('separator')
    expect(separator.attributes('aria-orientation')).toBe('vertical')
    expect(separator.attributes('aria-label')).toBe('Resize Settings menu')
    expect(separator.attributes('aria-valuemin')).toBe('0')
    expect(separator.attributes('aria-valuemax')).toBe('256')
    expect(separator.attributes('aria-valuenow')).toBe('256')
    expect(wrapper.find('[data-testid="settings-collapsed-header"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="left-panel-toggle-icon"]').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('blue-')
  })

  it('defines the exact workspace-gray separator feedback and focus state precedence', () => {
    const hoverSelector = [
      '.settings-navigation-separator-anchor:hover .settings-navigation-separator-feedback,',
      '.settings-navigation-separator-anchor:focus-within .settings-navigation-separator-feedback {',
      '  background-color: #9ca3af;',
      '}',
    ].join('\n')
    const activeSelector = [
      '.settings-navigation-separator-anchor .settings-navigation-separator-feedback.is-resizing {',
      '  background-color: #6b7280;',
      '}',
    ].join('\n')

    expect(settingsPageSource).toContain([
      '.settings-navigation-separator-edge {',
      '  background: #e5e7eb;',
      '  box-shadow: 1px 0 3px rgb(0 0 0 / 10%);',
      '}',
    ].join('\n'))
    expect(settingsPageSource).toContain([
      '.settings-navigation-separator-feedback {',
      '  background-color: transparent;',
      '  transition: background-color 0.2s ease;',
      '}',
    ].join('\n'))
    expect(settingsPageSource).toContain(hoverSelector)
    expect(settingsPageSource).toContain(activeSelector)
    expect(settingsPageSource.indexOf(activeSelector)).toBeGreaterThan(
      settingsPageSource.indexOf(hoverSelector),
    )
    expect(settingsPageSource).toContain([
      '.settings-navigation-resize-target:focus-visible {',
      '  outline: 2px solid #6b7280;',
      '  outline-offset: -2px;',
      '}',
    ].join('\n'))
    expect(settingsPageSource).not.toContain('blue-')
  })

  it('keeps direct Token Statistics at the default manual width', async () => {
    routeMock.query = { section: 'token-usage' }
    const wrapper = mountSettings()
    await flushPromises()

    expect(wrapper.find('[data-testid="section-token-usage"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="settings-page-layout"]').attributes('style')).toContain(
      '--settings-navigation-width: 256px',
    )
    expect(wrapper.get('[data-testid="settings-navigation-resize-handle"]').attributes('aria-valuenow')).toBe('256')
  })

  it('supports zero, partial, and restored widths without remounting the active manager', async () => {
    const wrapper = mountSettings()
    await nextTick()
    const managerElement = wrapper.get('[data-testid="section-api-keys"]').element
    const separator = wrapper.get('[data-testid="settings-navigation-resize-handle"]')
    const navigation = wrapper.get('[data-testid="settings-page-navigation"]')

    await separator.trigger('keydown', { key: 'Home' })
    expect(separator.attributes('aria-valuenow')).toBe('0')
    expect(separator.attributes('style')).toContain('left: 0px')
    expect(wrapper.get('[data-testid="settings-navigation-separator-line"]').attributes('style')).toContain('left: 0px')
    expect(wrapper.get('[data-testid="settings-navigation-separator-feedback"]').attributes('style')).toContain('left: 0px')
    expect(navigation.attributes('inert')).toBe('')
    expect(navigation.attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('[data-testid="section-api-keys"]').element).toBe(managerElement)

    await separator.trigger('keydown', { key: 'ArrowRight' })
    expect(separator.attributes('aria-valuenow')).toBe('16')
    expect(separator.attributes('style')).toContain('left: -4px')
    expect(wrapper.get('[data-testid="settings-navigation-separator-feedback"]').attributes('style')).toContain('left: -2px')
    expect(navigation.attributes('inert')).toBeUndefined()
    expect(navigation.attributes('aria-hidden')).toBeUndefined()
    expect(wrapper.get('[data-testid="section-api-keys"]').element).toBe(managerElement)

    await separator.trigger('keydown', { key: 'End' })
    expect(separator.attributes('aria-valuenow')).toBe('256')
    expect(wrapper.get('[data-testid="section-api-keys"]').element).toBe(managerElement)
  })

  it('retains the manual width across section selection and resets it on remount', async () => {
    const wrapper = mountSettings()
    const separator = wrapper.get('[data-testid="settings-navigation-resize-handle"]')
    await separator.trigger('keydown', { key: 'Home' })
    await separator.trigger('keydown', { key: 'ArrowRight' })
    await wrapper.findAll('button').find((button) => button.text() === 'Token Statistics')!.trigger('click')

    expect(wrapper.find('[data-testid="section-token-usage"]').exists()).toBe(true)
    expect(separator.attributes('aria-valuenow')).toBe('16')
    wrapper.unmount()

    const remounted = mountSettings()
    await nextTick()
    expect(remounted.get('[data-testid="settings-navigation-resize-handle"]').attributes('aria-valuenow')).toBe('256')
  })


  it('treats legacy nodes section query as invalid and falls back to the default settings section', async () => {
    routeMock.query = { section: 'nodes' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('api-keys')
    expect(wrapper.find('[data-testid="section-nodes"]').exists()).toBe(false)
  })

  it('normalizes legacy server-status route query to server-settings in remote windows', async () => {
    windowNodeContextStoreMock.isEmbeddedWindow = false
    routeMock.query = { section: 'server-status' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('server-settings')
  })

  it('defaults to server-settings when embedded server is not running', async () => {
    windowNodeContextStoreMock.isEmbeddedWindow = true
    serverStoreMock.status = 'starting'
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('server-settings')
  })

  it('renders the server settings manager without a separate top-level applications card shell', async () => {
    routeMock.query = { section: 'server-settings' }
    const wrapper = mountSettings()
    await nextTick()

    expect(wrapper.find('[data-testid="section-server-settings"]').exists()).toBe(true)
  })

  it('normalizes legacy server-status route query to server-settings in embedded windows', async () => {
    windowNodeContextStoreMock.isEmbeddedWindow = true
    routeMock.query = { section: 'server-status' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('server-settings')
  })


  it('supports server settings migrations mode query', async () => {
    routeMock.query = { section: 'server-settings', mode: 'migrations' }
    const wrapper = mountSettings()
    await nextTick()

    expect(wrapper.get('[data-testid="section-server-settings"]').text()).toContain('mode=migrations')
  })

  it('supports the server settings embedding mode query and lists Embedding after Basics', async () => {
    routeMock.query = { section: 'server-settings', mode: 'embedding' }
    const wrapper = mountSettings()
    await nextTick()

    expect(wrapper.get('[data-testid="section-server-settings"]').text()).toContain('mode=embedding')
    const items = wrapper.findAll('[data-testid^="settings-nav-server-settings-"]').map((item) => item.attributes('data-testid'))
    expect(items).toEqual([
      'settings-nav-server-settings-quick', 'settings-nav-server-settings-embedding',
      'settings-nav-server-settings-advanced', 'settings-nav-server-settings-migrations',
    ])
    expect(wrapper.get('[data-testid="settings-nav-server-settings-embedding"]').text()).toBe('Embedding')
    expect(wrapper.get('[data-testid="settings-nav-server-settings-embedding"]').classes()).toContain('font-medium')
  })

  it('keeps the default section for an unknown section query', async () => {
    routeMock.query = { section: 'retired-section' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('api-keys')
    expect(wrapper.find('[data-testid="section-api-keys"]').exists()).toBe(true)
  })

  it('supports language section query and activates language section', async () => {
    routeMock.query = { section: 'language' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('language')
    expect(wrapper.find('[data-testid="section-language"]').exists()).toBe(true)
  })

  it('lists Profile first and opens it from the menu and the profile section query (autobyteus-674 W-4)', async () => {
    const wrapper = mountSettings()
    const menuItems = wrapper.get('nav').findAll('li > button').filter((button) => button.attributes('data-testid') !== 'settings-nav-back')
    expect(menuItems[0]!.attributes('data-testid')).toBe('settings-nav-profile')
    expect(menuItems[0]!.text()).toBe('Profile')
    await wrapper.get('[data-testid="settings-nav-profile"]').trigger('click')
    expect(wrapper.find('[data-testid="section-profile"]').exists()).toBe(true)

    routeMock.query = { section: 'profile' }
    const fromQuery = mountSettings()
    await nextTick()
    expect(fromQuery.find('[data-testid="section-profile"]').exists()).toBe(true)
  })

  it('supports display section query and activates the display settings section', async () => {
    routeMock.query = { section: 'display' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('display')
    expect(wrapper.find('[data-testid="section-display"]').exists()).toBe(true)
  })

  it('supports updates section query and activates updates section', async () => {
    routeMock.query = { section: 'updates' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('updates')
  })

  it('maps legacy about section query to updates section', async () => {
    routeMock.query = { section: 'about' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('updates')
  })

  it('supports mcp-servers section query and activates mcp-servers section', async () => {
    routeMock.query = { section: 'mcp-servers' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('mcp-servers')
  })

  it('supports applications section query and activates the Applications section (autobyteus-46)', async () => {
    routeMock.query = { section: 'applications' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('applications')
    expect(wrapper.find('[data-testid="section-applications"]').exists()).toBe(true)
  })

  it('names the section Applications in the menu and opens it; the retired application-packages query falls back to the default', async () => {
    const wrapper = mountSettings()
    expect(wrapper.get('[data-testid="settings-nav-applications"]').text()).toBe('Applications')
    expect(wrapper.find('[data-testid="settings-nav-application-packages"]').exists()).toBe(false)
    await wrapper.get('[data-testid="settings-nav-applications"]').trigger('click')
    expect(wrapper.find('[data-testid="section-applications"]').exists()).toBe(true)

    routeMock.query = { section: 'application-packages' }
    const retired = mountSettings()
    await nextTick()
    expect(retired.find('[data-testid="section-applications"]').exists()).toBe(false)
    expect(retired.find('[data-testid="section-api-keys"]').exists()).toBe(true)
  })

  it('opens Server Settings Basics when the Applications section links to the switch (REQ-001)', async () => {
    routeMock.query = { section: 'applications' }
    const wrapper = mountSettings()
    await nextTick()
    await wrapper.get('[data-testid="applications-open-server-settings"]').trigger('click')
    expect(wrapper.get('[data-testid="section-server-settings"]').text()).toContain('mode=quick')
  })

  it('supports agent-packages section query and activates agent-packages section', async () => {
    routeMock.query = { section: 'agent-packages' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('agent-packages')
  })

  it('supports extensions section query and activates extensions section', async () => {
    routeMock.query = { section: 'extensions' }
    const wrapper = mountSettings()
    await nextTick()
    const setupState = (wrapper.vm as any).$?.setupState

    expect(setupState.activeSection).toBe('extensions')
    expect(wrapper.find('[data-testid="section-extensions"]').exists()).toBe(true)
  })

  it('navigates back to workspace when back item is clicked', async () => {
    const wrapper = mountSettings()
    await wrapper.get('[data-testid="settings-nav-back"]').trigger('click')

    expect(routerMock.push).toHaveBeenCalledWith('/workspace')
  })
})
