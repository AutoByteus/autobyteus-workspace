import { describe, expect, it, vi } from 'vitest'
import {
  APPLICATION_PAGE_OPEN_URL_CHANNEL,
  EXTENSION_PAGE_OPEN_URL_CHANNEL,
  isOpenableApplicationLink,
  isOpenableExtensionLink,
  registerExternalLinkIpc,
} from '../externalLinkIpc'

/** Extension contract §5 `openUrl` (autobyteus-661): the main process opens only https links and never logs the link. */
describe('registerExternalLinkIpc', () => {
  const setup = () => {
    const handlers = new Map<string, (event: unknown, input: unknown) => Promise<unknown>>()
    const openExternal = vi.fn(async () => undefined)
    const log = vi.fn()
    registerExternalLinkIpc({ handle: (channel: string, handler: never) => { handlers.set(channel, handler) } } as never, openExternal, log)
    return { handlers, openExternal, log }
  }

  it('opens an https link for an extension page and logs only that it did', async () => {
    const { handlers, openExternal, log } = setup()
    await expect(handlers.get(EXTENSION_PAGE_OPEN_URL_CHANNEL)!({}, { extensionId: 'private-network-tailscale', url: 'https://login.tailscale.com/a/made-up' }))
      .resolves.toEqual({ opened: true })
    expect(openExternal).toHaveBeenCalledWith('https://login.tailscale.com/a/made-up')
    expect(log).toHaveBeenCalledWith('Extensions: opened a link for private-network-tailscale')
    expect(log.mock.calls.flat().join(' ')).not.toContain('tailscale.com')
  })

  it('refuses http, javascript, file and data links without opening or logging them', async () => {
    const { handlers, openExternal, log } = setup()
    for (const url of ['http://example.com', 'javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,x', null]) {
      await expect(handlers.get(EXTENSION_PAGE_OPEN_URL_CHANNEL)!({}, { extensionId: 'private-network-tailscale', url })).resolves.toEqual({ opened: false })
    }
    expect(openExternal).not.toHaveBeenCalled()
    expect(log.mock.calls.flat().join(' ')).not.toMatch(/example\.com|passwd|alert/)
    expect(isOpenableExtensionLink('https://example.com')).toBe(true)
  })

  it('keeps the app\'s own open-external-link as it was', async () => {
    const { handlers, openExternal } = setup()
    await expect(handlers.get('open-external-link')!({}, 'https://example.com/docs')).resolves.toEqual({ success: true })
    expect(openExternal).toHaveBeenCalledWith('https://example.com/docs')
  })

  it('autobyteus-749: opens an application\'s http or https link once and logs only the application', async () => {
    const { handlers, openExternal, log } = setup()
    for (const url of ['https://news.ycombinator.com/item?id=1', 'http://127.0.0.1:4790/landed']) {
      await expect(handlers.get(APPLICATION_PAGE_OPEN_URL_CHANNEL)!({}, { applicationId: 'bundle-app__pkg__desk', url })).resolves.toEqual({ opened: true })
    }
    expect(openExternal.mock.calls).toEqual([['https://news.ycombinator.com/item?id=1'], ['http://127.0.0.1:4790/landed']])
    expect(log.mock.calls).toEqual([
      ['Applications: opened a link for bundle-app__pkg__desk'],
      ['Applications: opened a link for bundle-app__pkg__desk'],
    ])
  })

  it('autobyteus-749: checks the scheme again in main and refuses everything else without opening or logging it', async () => {
    const { handlers, openExternal, log } = setup()
    for (const url of ['javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,x', 'mailto:a@b.test', 'not a url', 42, null]) {
      await expect(handlers.get(APPLICATION_PAGE_OPEN_URL_CHANNEL)!({}, { applicationId: 'bundle-app__pkg__desk', url })).resolves.toEqual({ opened: false })
    }
    await expect(handlers.get(APPLICATION_PAGE_OPEN_URL_CHANNEL)!({}, null)).resolves.toEqual({ opened: false })
    expect(openExternal).not.toHaveBeenCalled()
    expect(log.mock.calls.flat().join(' ')).not.toMatch(/passwd|alert|a@b/)
    expect(log).toHaveBeenCalledWith('Applications: refused a link for an application: only http and https links open')
    expect(isOpenableApplicationLink('https://example.com')).toBe(true)
  })
})
