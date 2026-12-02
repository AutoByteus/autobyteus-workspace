import * as fs from 'fs'
import * as os from 'os'
import * as path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PRODUCTION_EMBEDDED_SERVER_PORT } from '../../../shared/embeddedServerClientEndpoint'
import { resolveElectronLaunchProfile } from '../electronLaunchProfile'
import { applyElectronLaunchProfilePaths } from '../electronLaunchProfilePaths'

describe('Electron launch profile', () => {
  const cleanupRoots: string[] = []
  const fixture = () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'autobyteus-launch-profile-test-'))
    cleanupRoots.push(root)
    const production = path.join(root, 'production')
    const selected = path.join(root, 'selected')
    fs.mkdirSync(production)
    fs.mkdirSync(selected)
    return { production, selected, accountHome: path.join(root, 'account-home') }
  }

  afterEach(() => {
    for (const root of cleanupRoots.splice(0)) {
      fs.rmSync(root, { recursive: true, force: true })
    }
  })

  it('preserves production defaults only when no E2E-only values are present', () => {
    const { production, accountHome } = fixture()
    const profile = resolveElectronLaunchProfile({
      env: {},
      protectedPaths: [production], accountHome,
      productionBaseDataRoot: production,
    })
    expect(profile.name).toBe('production')
    expect(profile.clientEndpoint.port).toBe(PRODUCTION_EMBEDDED_SERVER_PORT)
    expect(() => resolveElectronLaunchProfile({
      env: { AUTOBYTEUS_ELECTRON_SERVER_PORT: '31001' },
      protectedPaths: [production], accountHome,
      productionBaseDataRoot: production,
    })).toThrow('valid only')
  })

  it('requires a non-default port and existing safe root as one E2E contract', () => {
    const { production, selected, accountHome } = fixture()
    const profile = resolveElectronLaunchProfile({
      env: {
        AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e',
        AUTOBYTEUS_ELECTRON_SERVER_PORT: '31001',
        AUTOBYTEUS_ELECTRON_DATA_ROOT: selected,
      },
      protectedPaths: [production], accountHome,
      productionBaseDataRoot: production,
    })
    expect(profile.name).toBe('e2e')
    expect(profile.clientEndpoint).toEqual({ host: '127.0.0.1', port: 31001 })
    expect(profile.baseDataRoot).toBe(fs.realpathSync(selected))

    expect(() => resolveElectronLaunchProfile({
      env: {
        AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e',
        AUTOBYTEUS_ELECTRON_SERVER_PORT: String(PRODUCTION_EMBEDDED_SERVER_PORT),
        AUTOBYTEUS_ELECTRON_DATA_ROOT: selected,
      },
      protectedPaths: [production], accountHome,
    })).toThrow('must differ from production port')
  })

  it('creates and applies only verified E2E descendants', () => {
    const { production, selected, accountHome } = fixture()
    const profile = resolveElectronLaunchProfile({
      env: {
        AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e',
        AUTOBYTEUS_ELECTRON_SERVER_PORT: '31002',
        AUTOBYTEUS_ELECTRON_DATA_ROOT: selected,
      },
      protectedPaths: [production], accountHome,
    })
    const setPath = vi.fn()
    const setAppLogsPath = vi.fn()
    const plan = applyElectronLaunchProfilePaths({ setPath, setAppLogsPath }, profile)
    expect(plan?.serverData).toBe(path.join(fs.realpathSync(selected), 'server-data'))
    expect(setPath).toHaveBeenCalledWith('userData', plan?.userData)
    expect(setPath).toHaveBeenCalledWith('sessionData', plan?.sessionData)
    expect(setAppLogsPath).toHaveBeenCalledWith(plan?.logs)
  })

  it('keeps app updates disabled in e2e unless a loopback test update feed is given (REQ-019)', () => {
    const { production, selected, accountHome } = fixture()
    const e2eEnv = {
      AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e',
      AUTOBYTEUS_ELECTRON_SERVER_PORT: '31003',
      AUTOBYTEUS_ELECTRON_DATA_ROOT: selected,
    }
    const resolve = (extra: Record<string, string>) => resolveElectronLaunchProfile({
      env: { ...e2eEnv, ...extra }, protectedPaths: [production], accountHome,
    })
    const quiet = resolve({})
    expect(quiet.name === 'e2e' && quiet.testUpdateFeedUrl).toBeNull()
    expect(quiet.updaterEnabled).toBe(false)

    const withFeed = resolve({ AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL: 'http://127.0.0.1:8123' })
    expect(withFeed.name === 'e2e' && withFeed.testUpdateFeedUrl).toBe('http://127.0.0.1:8123/')
    expect(resolve({ AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL: 'http://localhost:9000/feed/' }))
      .toMatchObject({ testUpdateFeedUrl: 'http://localhost:9000/feed/' })

    for (const rejected of ['https://127.0.0.1:8123', 'http://example.com:8123', 'http://127.0.0.1', 'not a url',
      'http://user:pw@127.0.0.1:8123']) {
      expect(() => resolve({ AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL: rejected })).toThrow('AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL')
    }
  })

  it('rejects the test update feed in the production profile', () => {
    const { production, accountHome } = fixture()
    expect(() => resolveElectronLaunchProfile({
      env: { AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL: 'http://127.0.0.1:8123' },
      protectedPaths: [production], accountHome,
      productionBaseDataRoot: production,
    })).toThrow('valid only')
  })

  it('refuses an e2e data root under the account home\'s app folders even when HOME is a scratch folder (autobyteus-623 REQ-007)', () => {
    const { production, accountHome } = fixture()
    const scratchHome = path.join(path.dirname(accountHome), 'scratch-home')
    fs.mkdirSync(scratchHome)
    const e2e = (dataRoot: string) => resolveElectronLaunchProfile({
      env: {
        HOME: scratchHome,
        AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e',
        AUTOBYTEUS_ELECTRON_SERVER_PORT: '31004',
        AUTOBYTEUS_ELECTRON_DATA_ROOT: dataRoot,
      },
      protectedPaths: [production],
      accountHome,
    })
    const underAppFolder = path.join(accountHome, '.autobyteus', 'server-data')
    fs.mkdirSync(underAppFolder, { recursive: true })
    expect(() => e2e(underAppFolder)).toThrow(`E2E data root overlaps protected production path: ${path.join(accountHome, '.autobyteus')}`)

    const fresh = fs.mkdtempSync(path.join(path.dirname(accountHome), 'fresh-'))
    expect(e2e(fresh).name).toBe('e2e')
  })
})
