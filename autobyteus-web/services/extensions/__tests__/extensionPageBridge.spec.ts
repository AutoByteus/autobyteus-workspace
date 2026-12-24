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
    let picker: (() => Promise<string | null>) | null = null
    const statusChanged = vi.fn()
    const bridge = connectExtensionPage({ extensionId, frame: () => frame, call, resize, openUrl, folderPicker: () => picker, statusChanged, now: () => clock })
    const setPicker = (next: typeof picker) => { picker = next }
    const send = (data: unknown, source: unknown = page) => window.dispatchEvent(new MessageEvent('message', { data, source: source as Window }))
    return { bridge, call, resize, openUrl, statusChanged, setPicker, posted, send }
  }

  it('turns its own frame\'s { id, call, input } into one action and replies to that frame', async () => {
    const { bridge, call, posted, send } = setup()
    send({ id: '7', call: 'setLanguage', input: { language: 'en' } })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ id: '7', ok: true, output: { language: 'en' } }, '*'))
    expect(call).toHaveBeenCalledWith('setLanguage', { language: 'en' })
    bridge.dispose()
  })

  it('answers a refused action with { ok: false, error, code }', async () => {
    const { bridge, posted, send } = setup(vi.fn(async () => { throw new Error('voice-input has no action nothing.') }))
    send({ id: '8', call: 'nothing', input: null })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ id: '8', ok: false, error: 'voice-input has no action nothing.', code: 'ACTION_FAILED' }, '*'))
    bridge.dispose()
  })

  it('autobyteus-834: gives the node\'s code of a refused call to the page', async () => {
    const { bridge, posted, send } = setup(vi.fn(async () => { throw Object.assign(new Error('It is turned off.'), { code: 'EXTENSION_OFF' }) }))
    send({ id: '8', call: 'state', input: null })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ id: '8', ok: false, error: 'It is turned off.', code: 'EXTENSION_OFF' }, '*'))
    bridge.dispose()
  })

  it('autobyteus-834: opens the folder window for the computer\'s own window only; a closed one answers no path', async () => {
    const { bridge, call, setPicker, posted, send } = setup()
    send({ id: '1', pickFolder: true })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith(expect.objectContaining({ id: '1', ok: false, code: 'NOT_OWN_COMPUTER' }), '*'))
    setPicker(async () => '/Volumes/Big Disk/shared')
    send({ id: '2', pickFolder: true })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ id: '2', ok: true, output: { path: '/Volumes/Big Disk/shared' } }, '*'))
    setPicker(async () => null)
    send({ id: '3', pickFolder: true })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith({ id: '3', ok: true, output: { path: null } }, '*'))
    setPicker(async () => { throw new Error('The folder window could not be opened.') })
    send({ id: '4', pickFolder: true })
    await vi.waitFor(() => expect(posted).toHaveBeenCalledWith(expect.objectContaining({ id: '4', ok: false, code: 'ACTION_FAILED' }), '*'))
    send({ id: '5', pickFolder: true }, window)
    expect(call).not.toHaveBeenCalled()
    bridge.dispose()
  })

  it('autobyteus-834: { statusChanged } has the card read its status, with no reply, only from its own frame', () => {
    const { bridge, call, statusChanged, posted, send } = setup()
    send({ statusChanged: true }, window)
    send({ statusChanged: true })
    expect(statusChanged).toHaveBeenCalledTimes(1)
    expect(call).not.toHaveBeenCalled()
    expect(posted).not.toHaveBeenCalled()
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

  it('tells the page its window once when it loads, and stops listening when disposed', async () => {
    const { bridge, call, posted, send } = setup()
    bridge.pageLoaded({ locale: 'zh-CN', ownComputer: false, nodeName: 'linux-box' })
    expect(posted).toHaveBeenCalledExactlyOnceWith({ locale: 'zh-CN', ownComputer: false, nodeName: 'linux-box' }, '*')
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
