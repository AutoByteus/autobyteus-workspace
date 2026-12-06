import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectExtensionPage } from '../extensionPageBridge'

/** The page bridge (extension-contract.md §5): only its own frame, replies to that frame, `resize` clamped, `locale` once. */
describe('connectExtensionPage', () => {
  const frames: HTMLIFrameElement[] = []
  afterEach(() => frames.splice(0).forEach((frame) => frame.remove()))
  let clock = 0
  let nextExtension = 0
  const setup = (call = vi.fn(async () => ({ language: 'en' })), extensionId = `extension-${++nextExtension}`) => {
    const frame = document.createElement('iframe')
    document.body.appendChild(frame)
    frames.push(frame)
    const page = frame.contentWindow!
    const posted = vi.spyOn(page, 'postMessage')
    const resize = vi.fn()
    const openUrl = vi.fn()
    const bridge = connectExtensionPage({ extensionId, frame: () => frame, call, resize, openUrl, now: () => clock })
    const send = (data: unknown, source: unknown = page) => window.dispatchEvent(new MessageEvent('message', { data, source: source as Window }))
    return { bridge, call, resize, openUrl, posted, send }
  }

  it('turns its own frame\'s { id, call, input } into one action and replies to that frame', async () => {
    const { bridge, call, posted, send } = setup()
    send({ id: '7', call: 'setLanguage', input: { language: 'en' } })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ id: '7', ok: true, output: { language: 'en' } }, '*'))
    expect(call).toHaveBeenCalledWith('setLanguage', { language: 'en' })
    bridge.dispose()
  })

  it('answers a refused action with { ok: false, error }', async () => {
    const { bridge, posted, send } = setup(vi.fn(async () => { throw new Error('voice-input has no action nothing.') }))
    send({ id: '8', call: 'nothing', input: null })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ id: '8', ok: false, error: 'voice-input has no action nothing.' }, '*'))
    bridge.dispose()
  })

  it('ignores messages from any other window', async () => {
    const { bridge, call, posted, send } = setup()
    send({ id: '9', call: 'setLanguage', input: {} }, window)
    send({ id: '9', call: 'setLanguage', input: {} }, null)
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(call).not.toHaveBeenCalled()
    expect(posted).not.toHaveBeenCalled()
    bridge.dispose()
  })

  it('takes { resize } without an id as the page height, clamped to 48–2000 px, with no reply', () => {
    const { bridge, call, resize, posted, send } = setup()
    send({ resize: { height: 320.4 } })
    send({ resize: { height: 10 } })
    send({ resize: { height: 99999 } })
    send({ resize: { height: 'tall' } })
    expect(resize.mock.calls).toEqual([[320], [48], [2000]])
    expect(call).not.toHaveBeenCalled()
    expect(posted).not.toHaveBeenCalled()
    bridge.dispose()
  })

  it('sends the app\'s language once when the page loads, and stops listening when disposed', async () => {
    const { bridge, call, posted, send } = setup()
    bridge.pageLoaded('zh-CN')
    expect(posted).toHaveBeenCalledExactlyOnceWith({ locale: 'zh-CN' }, '*')
    bridge.dispose()
    send({ id: '1', call: 'getSettings', input: null })
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(call).not.toHaveBeenCalled()
  })

  it('autobyteus-661 openUrl: an https link opens, with no reply; http, javascript, file and data links are refused', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { bridge, openUrl, posted, send } = setup()
    for (const url of ['http://login.tailscale.com/a/x', 'javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,hi', 'not a url', 42]) send({ openUrl: url })
    expect(openUrl).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledTimes(6)
    expect(warn.mock.calls.every(([line]) => !String(line).includes('tailscale.com'))).toBe(true)
    send({ openUrl: 'https://login.tailscale.com/a/made-up' })
    expect(openUrl).toHaveBeenCalledWith('https://login.tailscale.com/a/made-up')
    expect(posted).not.toHaveBeenCalled()
    send({ openUrl: 'https://login.tailscale.com/a/made-up' }, window)
    expect(openUrl).toHaveBeenCalledTimes(1)
    warn.mockRestore()
    bridge.dispose()
  })

  it('autobyteus-661 openUrl: at most one link per extension every 3 seconds', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    clock = 100_000
    const first = setup(undefined, 'private-network-tailscale')
    first.send({ openUrl: 'https://login.tailscale.com/a/one' })
    clock += 2_999
    first.send({ openUrl: 'https://login.tailscale.com/a/two' })
    expect(first.openUrl).toHaveBeenCalledTimes(1)
    const other = setup(undefined, 'another-extension')
    other.send({ openUrl: 'https://example.com/' })
    expect(other.openUrl).toHaveBeenCalledTimes(1)
    clock += 1
    first.send({ openUrl: 'https://login.tailscale.com/a/three' })
    expect(first.openUrl).toHaveBeenLastCalledWith('https://login.tailscale.com/a/three')
    expect(first.openUrl).toHaveBeenCalledTimes(2)
    warn.mockRestore()
    first.bridge.dispose()
    other.bridge.dispose()
  })
})
