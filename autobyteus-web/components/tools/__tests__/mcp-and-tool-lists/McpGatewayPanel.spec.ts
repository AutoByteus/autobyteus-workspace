import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { setActivePinia } from 'pinia'
const { apiMock } = vi.hoisted(() => ({ apiMock: { get: vi.fn(), post: vi.fn() } }))
vi.mock('~/services/api', () => ({ default: apiMock }))

import McpGatewayPanel from '../../McpGatewayPanel.vue'
import { useToolManagementStore } from '~/stores/toolManagementStore'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'

const NODE_TOKEN = { token: 'mcpg_secretvalue1234567890', source: 'node' }
const part = `#cert-sha256=${'f'.repeat(43)}`
const httpsAt = (host: string) => `https://${host}:8000/mcp/gateway${part}`
const DOCKER = httpsAt('host.docker.internal')
const LOCAL = httpsAt('192.168.2.158')
const PRIVATE = httpsAt('100.127.30.107')
const NODE_ADDRESSES = {
  addresses: [
    { reach: 'docker-same-computer', url: DOCKER },
    { reach: 'local-network', url: LOCAL },
    { reach: 'private-network', url: PRIVATE },
  ],
  localNetworkRefused: false,
}

/** The node's answers by route: the token and the addresses for other nodes (none unless a test gives some). */
const answer = (routes: { token?: unknown; addresses?: () => unknown } = {}) =>
  apiMock.get.mockImplementation(async (path: string) => path === '/mcp-gateway/token'
    ? { data: routes.token ?? NODE_TOKEN }
    : { data: await (routes.addresses?.() ?? { addresses: [], localNetworkRefused: false }) })

const mountPanel = async (nodeBaseUrl = 'http://127.0.0.1:8000/') => {
  const pinia = createTestingPinia({ createSpy: vi.fn, stubActions: true })
  setActivePinia(pinia)
  const windowNodeContextStore = useWindowNodeContextStore()
  windowNodeContextStore.initialized = true
  windowNodeContextStore.nodeBaseUrl = nodeBaseUrl
  const wrapper = mount(McpGatewayPanel, { global: { plugins: [pinia], stubs: { NuxtLink: RouterLinkStub } } })
  await flushPromises()
  return wrapper
}

const clipboard = () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  return writeText
}

describe('McpGatewayPanel', () => {
  beforeEach(() => {
    apiMock.get.mockReset()
    answer()
    apiMock.post.mockReset().mockResolvedValue({ data: { token: 'mcpg_regenerated0987654321', source: 'node' } })
  })

  it('NAS-25 shows the node\'s gateway token masked, with Show, Copy and Regenerate (autobyteus-437 M-5)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const pinia = createTestingPinia({ createSpy: vi.fn, stubActions: true })
    setActivePinia(pinia)
    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.initialized = true
    windowNodeContextStore.nodeBaseUrl = 'http://127.0.0.1:8000/'
    const wrapper = mount(McpGatewayPanel, { global: { plugins: [pinia] } })
    await flushPromises()
    await flushPromises()

    expect(apiMock.get).toHaveBeenCalledWith('/mcp-gateway/token')
    const value = wrapper.get('[data-testid="mcp-gateway-token-value"]')
    expect(value.text()).toMatch(/^mcpg_•+$/)
    await wrapper.get('[data-testid="mcp-gateway-token-show"]').trigger('click')
    expect(value.text()).toBe('mcpg_secretvalue1234567890')
    await wrapper.get('[data-testid="mcp-gateway-token-copy"]').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('mcpg_secretvalue1234567890')
    await wrapper.get('[data-testid="mcp-gateway-token-regenerate"]').trigger('click')
    await flushPromises()
    expect(apiMock.post).toHaveBeenCalledWith('/mcp-gateway/token/regenerate')
    expect(wrapper.get('[data-testid="mcp-gateway-token-value"]').text()).toBe('mcpg_regenerated0987654321')
  })

  it('a token from the node\'s environment has no Regenerate and says where to change it', async () => {
    answer({ token: { token: 'from-env-token', source: 'environment' } })
    const pinia = createTestingPinia({ createSpy: vi.fn, stubActions: true })
    setActivePinia(pinia)
    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.initialized = true
    windowNodeContextStore.nodeBaseUrl = 'http://127.0.0.1:8000/'
    const wrapper = mount(McpGatewayPanel, { global: { plugins: [pinia] } })
    await flushPromises()
    await flushPromises()
    expect(wrapper.find('[data-testid="mcp-gateway-token-regenerate"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="mcp-gateway-token"]').text()).toContain('AUTOBYTEUS_MCP_GATEWAY_TOKEN')
  })

  it('renders concise gateway endpoint/config guidance without fetching duplicate tool list data', async () => {
    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: true,
      initialState: {
        toolManagement: {
          loading: false,
          mcpGatewayTools: [
            {
              name: 'db_query',
              description: 'Query the configured database',
              origin: 'MCP',
              category: 'sqlite',
              argumentSchema: null,
            },
            {
              name: 'browser_search',
              description: 'Search through configured MCP server',
              origin: 'MCP',
              category: 'browser',
              argumentSchema: null,
            },
          ],
        },
      },
    })
    setActivePinia(pinia)
    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.initialized = true
    windowNodeContextStore.nodeBaseUrl = 'http://127.0.0.1:8000/'

    const wrapper = mount(McpGatewayPanel, { global: { plugins: [pinia] } })
    await flushPromises()
    const store = useToolManagementStore()

    const endpoint = wrapper.get('[data-testid="mcp-gateway-endpoint"]')
    expect(endpoint.text()).toContain('http://127.0.0.1:8000/mcp/gateway')
    expect(wrapper.text()).toContain('Pick the address for where the client runs, then copy it or the JSON below.')
    expect(wrapper.text()).not.toContain('Configure Cursor, Antigravity, Claude Code')
    expect(wrapper.text()).not.toContain('Manage and inspect exposed tools in the MCP Servers tab.')
    expect(wrapper.text()).not.toContain('Exposed MCP-origin tools')
    expect(wrapper.text()).not.toContain('db_query')
    expect(wrapper.text()).not.toContain('Query the configured database')
    expect(wrapper.text()).not.toContain('browser_search')
    expect(wrapper.text()).toContain('Authorization')
    expect(wrapper.text()).toContain('Bearer <the gateway token>')
    expect(store.fetchMcpGatewayTools).not.toHaveBeenCalled()
  })

  it('shows visible copied feedback for endpoint and JSON copy actions', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    const pinia = createTestingPinia({
      createSpy: vi.fn,
      stubActions: true,
    })
    setActivePinia(pinia)
    const windowNodeContextStore = useWindowNodeContextStore()
    windowNodeContextStore.initialized = true
    windowNodeContextStore.nodeBaseUrl = 'http://127.0.0.1:8000/'

    const wrapper = mount(McpGatewayPanel, { global: { plugins: [pinia] } })
    await flushPromises()

    const endpointCopyButton = wrapper.get('[data-testid="mcp-gateway-copy-endpoint"]')
    await endpointCopyButton.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenCalledWith('http://127.0.0.1:8000/mcp/gateway')
    expect(endpointCopyButton.text()).toBe('Copied')

    const jsonCopyButton = wrapper.get('[data-testid="mcp-gateway-copy-json"]')
    await jsonCopyButton.trigger('click')
    await flushPromises()

    expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('"type": "streamable-http"'))
    expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('"url": "http://127.0.0.1:8000/mcp/gateway"'))
    expect(jsonCopyButton.text()).toBe('Copied')
  })

  it('shows the window\'s own address at once, then the node\'s https addresses for other nodes (autobyteus-916 AC-001)', async () => {
    let listed: (value: unknown) => void = () => {}
    answer({ addresses: () => new Promise((resolve) => { listed = resolve }) })
    const wrapper = await mountPanel()
    const rows = () => wrapper.findAll('[data-testid="mcp-gateway-endpoint-row"]')

    expect(apiMock.get).toHaveBeenCalledWith('/mcp-gateway/addresses', { params: { address: 'http://127.0.0.1:8000/' } })
    expect(rows().map(row => row.text())).toEqual([expect.stringContaining('http://127.0.0.1:8000/mcp/gateway')])
    expect(wrapper.find('input[type="radio"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="mcp-gateway-https-note"]').exists()).toBe(false)

    listed(NODE_ADDRESSES)
    await flushPromises()

    expect(rows().map(row => [row.get('label').text(), row.get('[data-testid="mcp-gateway-endpoint"]').text()])).toEqual([
      ['For this computer', 'http://127.0.0.1:8000/mcp/gateway'],
      ['For Docker on the same computer', DOCKER],
      ['For your local network', LOCAL],
      ['For your private network', PRIVATE],
    ])
    expect(wrapper.get('legend').text()).toBe('Endpoint')
    expect(wrapper.findAll<HTMLInputElement>('input[type="radio"]').map(input => input.element.checked))
      .toEqual([true, false, false, false])
    expect(wrapper.get('[data-testid="mcp-gateway-https-note"]').text())
      .toBe('The https addresses are for other AutoByteus nodes.')
    expect(wrapper.find('[data-testid="mcp-gateway-local-network-refused"]').exists()).toBe(false)
  })

  it('puts the picked address in the config, and each Copy copies its own whole address', async () => {
    answer({ addresses: () => NODE_ADDRESSES })
    const writeText = clipboard()
    const wrapper = await mountPanel()
    const config = () => JSON.parse(wrapper.get('pre').text()).mcpServers.autobyteus.url
    const copyButtons = wrapper.findAll('[data-testid="mcp-gateway-copy-endpoint"]')

    expect(config()).toBe('http://127.0.0.1:8000/mcp/gateway')
    await wrapper.findAll('input[type="radio"]')[2]!.setValue()
    expect(config()).toBe(LOCAL)

    await copyButtons[3]!.trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenLastCalledWith(PRIVATE)
    expect(copyButtons.map(button => button.text())).toEqual(['Copy', 'Copy', 'Copy', 'Copied'])
    expect(config()).toBe(LOCAL)

    await wrapper.get('[data-testid="mcp-gateway-copy-json"]').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining(`"url": "${LOCAL}"`))
  })

  it('keeps the own address and the config, without an error, when the node does not answer the list', async () => {
    answer({ addresses: () => Promise.reject(new Error('Request failed with status code 404')) })
    const wrapper = await mountPanel()

    expect(wrapper.findAll('[data-testid="mcp-gateway-endpoint-row"]')).toHaveLength(1)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.get('pre').text()).toContain('http://127.0.0.1:8000/mcp/gateway')
  })

  it('says that the local network is not accepted yet and links to Phone Setup (AC-004)', async () => {
    answer({ addresses: () => ({ addresses: [NODE_ADDRESSES.addresses[0]], localNetworkRefused: true }) })
    const wrapper = await mountPanel()

    const line = wrapper.get('[data-testid="mcp-gateway-local-network-refused"]')
    expect(line.text()).toContain("This node doesn't accept your local network yet.")
    expect(line.getComponent(RouterLinkStub).props('to')).toBe('/nodes?nodeTab=phoneSetup')
    expect(line.getComponent(RouterLinkStub).text()).toBe('Allow it in Phone Setup')
    expect(wrapper.text()).not.toContain('For your local network')
  })
})
