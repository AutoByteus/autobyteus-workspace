import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import type { NodeRow as Row } from '~/stores/nodeRowStatus'

const h = vi.hoisted(() => ({ list: null as any }))
vi.mock('~/stores/nodeListStore', () => ({ useNodeListStore: () => h.list }))

import NodeAccessNotice from '../../NodeAccessNotice.vue'
import { useNodeAccessStore } from '~/stores/nodeAccessStore'
import { localizationRuntime } from '~/localization/runtime/localizationRuntime'

/**
 * autobyteus-437 NAS-02/NAS-03, autobyteus-661 REQ-021: "Needs connecting" takes the access code the node's computer
 * printed; a malformed, expired or another node's code is refused before connecting, a used one by the node; a bare
 * setup code (a node older than access codes) is exchanged as it is.
 */
const B = 'srv_studioBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'
const row = (overrides: Partial<Row> = {}): Row => ({
  key: B, nodeId: B, entryIds: ['remote-1'], windowAddress: 'http://192.168.2.31:8001', peer: null, name: 'studio', isEmbedded: false, ...overrides,
})
const encode = (value: unknown): string => `abps_${Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')}`
const inAnHour = (): string => new Date(Date.now() + 3_600_000).toISOString()
const code = (overrides: Record<string, unknown> = {}): string =>
  encode({ nodeId: B, address: '192.168.2.31:8001', setupCode: 'made-up-setup-code', expiresAt: inAnHour(), ...overrides })

const submit = async (current: Row, text: string) => {
  const wrapper = mount(NodeAccessNotice, { props: { row: current } })
  await wrapper.get(`[data-testid="node-access-code-${current.key}"]`).setValue(text)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  return wrapper
}
const errorText = (wrapper: Awaited<ReturnType<typeof submit>>) => wrapper.find(`[data-testid="node-access-error-${B}"]`)

describe('NodeAccessNotice', () => {
  let connect: ReturnType<typeof vi.fn>
  beforeEach(() => {
    h.list = reactive({ askAgain: vi.fn() })
    const access = useNodeAccessStore()
    access.states = { 'remote-1': 'needs_connecting' }
    connect = vi.fn(async () => ({ ok: true, states: { 'remote-1': 'connected' } }))
    access.connect = connect as never
  })

  it('exchanges the setup code inside the access code, then asks the row again', async () => {
    const wrapper = await submit(row(), `  ${code()}  `)
    expect(wrapper.get(`[data-testid="node-access-${B}"]`).text()).toContain('Needs connecting.')
    expect(connect).toHaveBeenCalledWith('remote-1', 'made-up-setup-code')
    expect(h.list.askAgain).toHaveBeenCalledWith(B)
  })

  describe('autobyteus-950 (U "Notices of node-connect-start-952"): one short line, and the ways to get a code when asked for', () => {
    afterEach(async () => { await localizationRuntime.setPreference('en') })
    const open = async () => {
      const wrapper = mount(NodeAccessNotice, { props: { row: row() } })
      const line = wrapper.get('form').text().replace(/\s+/g, ' ')
      expect(wrapper.find(`[data-testid="node-access-help-${B}-ways"]`).exists()).toBe(false)
      const help = wrapper.get(`[data-testid="node-access-help-${B}"]`)
      expect(help.attributes('aria-expanded')).toBe('false')
      await help.trigger('click')
      expect(help.attributes('aria-expanded')).toBe('true')
      return { wrapper, line, ways: wrapper.get(`[data-testid="node-access-help-${B}-ways"]`).text().replace(/\s+/g, ' ') }
    }

    it('en: the line, then the app, the Docker node (with how to find its name, autobyteus-22 D.1) and the server install', async () => {
      const { wrapper, line, ways } = await open()
      expect(line).toContain('Needs connecting. Paste an access code from studio.')
      expect(line).toContain('How to get one')
      expect(ways).toContain('In its own AutoByteus window: Nodes → This node → Create access code')
      expect(ways).toContain('autobyteus-docker access-code --name <node>')
      expect(ways).toContain('Its name is listed by autobyteus-docker status')
      expect(ways).toContain('node dist/node-access-cli.js access-code --data-dir <data folder>')
      expect(wrapper.get(`[data-testid="node-access-code-${B}"]`).attributes()).toMatchObject({ 'aria-label': 'Access code for studio', placeholder: 'Access code (abps_…)' })
    })

    it('zh-CN: the same parts', async () => {
      await localizationRuntime.setPreference('zh-CN')
      const { line, ways } = await open()
      expect(line).toContain('studio')
      expect(ways).toContain('autobyteus-docker access-code --name <节点名>')
      expect(ways).toContain('查看节点名： autobyteus-docker status')
    })
  })

  it('refuses a malformed, an expired or another node\'s code without connecting', async () => {
    const cases: Array<[string, string]> = [
      [code().slice(0, 25), 'This is not an access code. Copy the whole code from the node, starting with abps_.'],
      [code({ expiresAt: new Date(Date.now() - 1000).toISOString() }), 'This access code expired before it was used. Create a new one on the node.'],
      [code({ nodeId: 'srv_anotherNodeXXXXXXXX' }), 'This access code is for another node, not studio. Create one on studio.'],
    ]
    for (const [text, message] of cases) {
      expect(errorText(await submit(row(), text)).text()).toBe(message)
    }
    expect(connect).not.toHaveBeenCalled()
  })

  it('a used code is refused by the node; a row whose node ID is unknown takes any node\'s code', async () => {
    connect.mockResolvedValueOnce({ ok: false, code: 'NODE_SETUP_CODE_INVALID', message: 'x' })
    expect(errorText(await submit(row(), code())).text()).toBe('This access code is not valid: it was used, expired or mistyped. Create a new one on the node.')
    await submit(row({ nodeId: null }), code({ nodeId: 'srv_anotherNodeXXXXXXXX' }))
    expect(connect).toHaveBeenLastCalledWith('remote-1', 'made-up-setup-code')
  })

  it('a bare setup code, as an older node prints, is exchanged as it is', async () => {
    await submit(row(), 'a-bare-setup-code')
    expect(connect).toHaveBeenCalledWith('remote-1', 'a-bare-setup-code')
  })

  it('REQ-010 / autobyteus-944 DEC-007: the row\'s own address decides: a private-network one waits for this computer to join first (no connect)', async () => {
    const wrapper = await submit(row({ windowAddress: 'http://100.88.1.2:8000' }), code())
    expect(connect).not.toHaveBeenCalled()
    expect(wrapper.get(`[data-testid="node-access-connect-${B}"]`).attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="node-join-first"]').text()).toContain('100.88.1.2')

    // The row sends the setup code to its own address, whatever the code names (its default is a private one here).
    const local = await submit(row(), code({ address: '100.88.1.2:8000', otherAddresses: ['192.168.2.31:8001'] }))
    expect(local.find('[data-testid="node-join-first"]').exists()).toBe(false)
    expect(connect).toHaveBeenCalledWith('remote-1', 'made-up-setup-code')
  })

  it('autobyteus-661 CR-T6-003: a node the exchange did not reach reads in plain words, never "fetch failed"', async () => {
    connect.mockResolvedValueOnce({ ok: false, code: 'NODE_UNREACHABLE', message: 'fetch failed', reason: 'unreachable' })
    const text = errorText(await submit(row(), code())).text()
    expect(text).toBe('studio could not be connected: No answer from that address.')
    expect(text).not.toContain('fetch failed')
  })
})
