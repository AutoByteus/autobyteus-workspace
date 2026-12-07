import { describe, expect, it, vi } from 'vitest'
import {
  APPLICATION_LINK_OPEN_GUARD_MS,
  APPLICATION_LINK_QUIET_MS,
  createApplicationExternalLinkOpener,
  type ApplicationExternalLinkOpenerDependencies,
  type PendingApplicationLink,
} from '../applicationExternalLinkOpener'

const APP = 'bundle-app__pkg__lead-radar'
const URL_OUT = 'https://www.reddit.com/r/startups/comments/abc/'

/** A window whose facts the test sets: the shown app runs, nothing is open, the click is recent, the app asks. */
const setUp = (overrides: Partial<ApplicationExternalLinkOpenerDependencies> = {}) => {
  let clock = 10_000
  let activation = true
  let pending: PendingApplicationLink | null = null
  const facts = { shown: true, open: false, trusted: false }
  const deps = {
    isDesktop: true,
    openInDesktop: vi.fn(),
    openInBrowser: vi.fn(() => { activation = false }),
    consumeActivation: vi.fn(() => { activation = false }),
    hasActivation: () => activation,
    autobyteusOrigins: () => ['http://localhost:3000', 'http://127.0.0.1:43123'],
    isShownAndRunning: (id: string) => facts.shown && id === APP,
    isSomethingOpen: () => facts.open,
    isTrusted: vi.fn(async () => facts.trusted),
    trust: vi.fn(async () => undefined),
    onPendingChange: (next: PendingApplicationLink | null) => { pending = next },
    now: () => clock,
    ...overrides,
  }
  const opener = createApplicationExternalLinkOpener(deps)
  return {
    opener,
    deps,
    facts,
    pending: () => pending,
    click: () => { activation = true },
    advance: (ms: number) => { clock += ms },
  }
}

describe('application link opener (autobyteus-749, Link Opening Rules)', () => {
  it('an app that asks gets the box; Open after 500 ms opens once, consuming the click before the link leaves', async () => {
    const t = setUp()
    await expect(t.opener.request({ applicationId: APP, url: URL_OUT })).resolves.toEqual({ kind: 'asking' })
    expect(t.pending()).toMatchObject({ applicationId: APP, url: URL_OUT })
    expect(t.deps.openInDesktop).not.toHaveBeenCalled()

    t.advance(APPLICATION_LINK_OPEN_GUARD_MS - 1)
    expect(t.opener.confirm(false)).toBe(false)
    expect(t.pending()).not.toBeNull()

    t.advance(1)
    expect(t.opener.confirm(false)).toBe(true)
    expect(t.pending()).toBeNull()
    expect(t.deps.consumeActivation).toHaveBeenCalledTimes(1)
    expect(vi.mocked(t.deps.consumeActivation).mock.invocationCallOrder[0])
      .toBeLessThan(vi.mocked(t.deps.openInDesktop).mock.invocationCallOrder[0]!)
    expect(t.deps.openInDesktop).toHaveBeenCalledWith(APP, URL_OUT)
    expect(t.deps.trust).not.toHaveBeenCalled()
    expect(t.opener.confirm(false)).toBe(false)
  })

  it('"Don\'t ask again" counts only with Open: it trusts the app; Cancel never does', async () => {
    const t = setUp()
    await t.opener.request({ applicationId: APP, url: URL_OUT })
    t.opener.cancel()
    expect(t.deps.trust).not.toHaveBeenCalled()

    t.advance(APPLICATION_LINK_QUIET_MS)
    t.click()
    await t.opener.request({ applicationId: APP, url: URL_OUT })
    t.advance(APPLICATION_LINK_OPEN_GUARD_MS)
    t.opener.confirm(true)
    expect(t.deps.trust).toHaveBeenCalledWith(APP)
  })

  it('a trusted app opens at once, one per click: a second request on the same click is refused', async () => {
    const t = setUp()
    t.facts.trusted = true
    await expect(t.opener.request({ applicationId: APP, url: URL_OUT })).resolves.toEqual({ kind: 'opened' })
    expect(t.pending()).toBeNull()
    expect(t.deps.openInDesktop).toHaveBeenCalledTimes(1)

    await expect(t.opener.request({ applicationId: APP, url: 'https://example.com/' }))
      .resolves.toEqual({ kind: 'refused', reason: 'no_activation' })
    t.click()
    await expect(t.opener.request({ applicationId: APP, url: 'https://example.com/' })).resolves.toEqual({ kind: 'opened' })
  })

  it('in a browser the link opens with window.open (noopener), which is what consumes the click', async () => {
    const t = setUp({ isDesktop: false })
    t.facts.trusted = true
    await t.opener.request({ applicationId: APP, url: URL_OUT })
    expect(t.deps.openInBrowser).toHaveBeenCalledWith(URL_OUT)
    expect(t.deps.consumeActivation).not.toHaveBeenCalled()
    expect(t.deps.openInDesktop).not.toHaveBeenCalled()
  })

  it.each([
    ['not_shown', (t: ReturnType<typeof setUp>) => { t.facts.shown = false }, URL_OUT],
    ['something_open', (t: ReturnType<typeof setUp>) => { t.facts.open = true }, URL_OUT],
    ['not_web', () => undefined, 'file:///etc/passwd'],
    ['not_web', () => undefined, 'javascript:alert(1)'],
    ['not_web', () => undefined, 'mailto:a@b.c'],
    ['not_web', () => undefined, 'not a url'],
    ['autobyteus_address', () => undefined, 'http://127.0.0.1:43123/rest/applications'],
    ['autobyteus_address', () => undefined, 'http://localhost:3000/settings'],
  ])('refuses silently: %s (%s)', async (reason, arrange, url) => {
    const t = setUp()
    arrange(t)
    await expect(t.opener.request({ applicationId: APP, url })).resolves.toEqual({ kind: 'refused', reason })
    expect(t.pending()).toBeNull()
    expect(t.deps.isTrusted).not.toHaveBeenCalled()
  })

  it('refuses without a recent click in AutoByteus\'s window (a timer or a page that loops)', async () => {
    const t = setUp({ hasActivation: () => false })
    await expect(t.opener.request({ applicationId: APP, url: URL_OUT })).resolves.toEqual({ kind: 'refused', reason: 'no_activation' })
  })

  it('a request from another application, even a running one, is refused', async () => {
    const t = setUp()
    await expect(t.opener.request({ applicationId: 'bundle-app__pkg__other', url: URL_OUT }))
      .resolves.toEqual({ kind: 'refused', reason: 'not_shown' })
  })

  it('holds one request at a time: while the box is open or a request is being decided, others are busy', async () => {
    let answer!: (trusted: boolean) => void
    const t = setUp({ isTrusted: vi.fn(() => new Promise<boolean>((resolve) => { answer = resolve })) })
    const first = t.opener.request({ applicationId: APP, url: URL_OUT })
    await expect(t.opener.request({ applicationId: APP, url: 'https://example.com/' })).resolves.toEqual({ kind: 'refused', reason: 'busy' })
    answer(false)
    await expect(first).resolves.toEqual({ kind: 'asking' })
    await expect(t.opener.request({ applicationId: APP, url: 'https://example.com/' })).resolves.toEqual({ kind: 'refused', reason: 'busy' })
    expect(t.pending()?.url).toBe(URL_OUT)
  })

  it('checks again after the node answers: a menu opened meanwhile refuses; a failed lookup asks', async () => {
    let answer!: (trusted: boolean) => void
    const t = setUp({ isTrusted: vi.fn(() => new Promise<boolean>((resolve) => { answer = resolve })) })
    const decided = t.opener.request({ applicationId: APP, url: URL_OUT })
    t.facts.open = true
    answer(true)
    await expect(decided).resolves.toEqual({ kind: 'refused', reason: 'something_open' })
    expect(t.deps.openInDesktop).not.toHaveBeenCalled()

    const failing = setUp({ isTrusted: vi.fn(async () => { throw new Error('node down') }) })
    await expect(failing.opener.request({ applicationId: APP, url: URL_OUT })).resolves.toEqual({ kind: 'asking' })
  })

  it('a looping page cannot trap the user: 3 s quiet after a Cancel, then quiet for the visit after two Cancels in a row', async () => {
    const t = setUp()
    const loop = () => t.opener.request({ applicationId: APP, url: URL_OUT })

    await expect(loop()).resolves.toEqual({ kind: 'asking' })
    t.opener.cancel()
    // The page asks again at once, and on every later click within 3 s: refused, no box.
    t.click()
    await expect(loop()).resolves.toEqual({ kind: 'refused', reason: 'quiet' })
    t.advance(APPLICATION_LINK_QUIET_MS - 1)
    t.click()
    await expect(loop()).resolves.toEqual({ kind: 'refused', reason: 'quiet' })

    t.advance(1)
    t.click()
    await expect(loop()).resolves.toEqual({ kind: 'asking' })
    t.opener.cancel()

    // Two Cancels in a row: quiet for the rest of the visit, however long the user stays.
    t.advance(60 * 60_000)
    t.click()
    await expect(loop()).resolves.toEqual({ kind: 'refused', reason: 'quiet' })
    expect(t.pending()).toBeNull()

    // A new visit (leaving, or another app shown) starts the count over.
    t.opener.endVisit()
    t.click()
    await expect(loop()).resolves.toEqual({ kind: 'asking' })
  })

  it('an Open resets the Cancel count', async () => {
    const t = setUp()
    await t.opener.request({ applicationId: APP, url: URL_OUT })
    t.opener.cancel()
    t.advance(APPLICATION_LINK_QUIET_MS)
    t.click()
    await t.opener.request({ applicationId: APP, url: URL_OUT })
    t.advance(APPLICATION_LINK_OPEN_GUARD_MS)
    t.opener.confirm(false)

    t.click()
    await t.opener.request({ applicationId: APP, url: URL_OUT })
    t.opener.cancel()
    t.advance(APPLICATION_LINK_QUIET_MS)
    t.click()
    await expect(t.opener.request({ applicationId: APP, url: URL_OUT })).resolves.toEqual({ kind: 'asking' })
  })

  it('ending the visit closes an open box without counting a Cancel', async () => {
    const t = setUp()
    await t.opener.request({ applicationId: APP, url: URL_OUT })
    t.opener.endVisit()
    expect(t.pending()).toBeNull()
    t.click()
    await expect(t.opener.request({ applicationId: APP, url: URL_OUT })).resolves.toEqual({ kind: 'asking' })
  })
})
