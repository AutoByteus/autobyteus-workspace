import { describe, expect, it } from 'vitest'
import {
  buildServerProcessEnv,
  ISOLATED_SERVER_BASELINE_ENV_NAMES,
  TEST_VAULT_EDIT_SETTING_NAME,
  type BuildServerProcessEnvInput,
} from '../serverRuntimeEnv'

const productionLikeCallerEnv: NodeJS.ProcessEnv = {
  HOME: '/Users/tester',
  USER: 'tester',
  PATH: '/caller/bin',
  LANG: 'en_US.UTF-8',
  LC_ALL: 'en_US.UTF-8',
  LC_CTYPE: 'UTF-8',
  TMPDIR: '/tmp/tester',
  HTTPS_PROXY: 'http://proxy.local:3128',
  CODEX_HOME: '/Users/tester/.codex',
  ELECTRON_RUN_AS_NODE: '1',
  DB_TYPE: 'sqlite',
  DB_NAME: '/Users/tester/.autobyteus/server-data/db/production.db',
  DATABASE_URL: 'file:/Users/tester/.autobyteus/server-data/db/production.db',
  AUTOBYTEUS_MEMORY_DIR: '/Users/tester/.autobyteus/server-data/memory',
  AUTOBYTEUS_AGENT_PACKAGE_ROOTS: '/Users/tester/agent-packages',
  AUTOBYTEUS_SKILLS_PATHS: '/Users/tester/skills',
  AUTOBYTEUS_DATA_DIR: '/Users/tester/.autobyteus/server-data',
  AUTOBYTEUS_SERVER_HOST: 'http://localhost:29695',
  OPENAI_API_KEY: 'non-secret-openai-sentinel',
  CODEX_APP_SERVER_COMMAND: '/Users/tester/bin/codex',
  APP_ENV: 'production',
  LOG_LEVEL: 'debug',
}

function input(overrides: Partial<BuildServerProcessEnvInput> = {}): BuildServerProcessEnvInput {
  return {
    policy: 'inherit-caller',
    callerEnv: productionLikeCallerEnv,
    loginShellPath: '/login-shell/bin',
    publicServerUrl: 'http://127.0.0.1:31041',
    developmentRendererOrigin: null,
    runtimeOverrides: {
      AUTOBYTEUS_BROWSER_BRIDGE_BASE_URL: 'http://127.0.0.1:41234',
      AUTOBYTEUS_BROWSER_BRIDGE_TOKEN: 'browser-token',
    },
    ...overrides,
  }
}

describe('buildServerProcessEnv — inherit-caller (production)', () => {
  it('matches the established production composition exactly', () => {
    const callerEnv = productionLikeCallerEnv
    const runtimeOverrides = input().runtimeOverrides
    // The production composition, spelled out literally: the caller's environment without the former location
    // settings (autobyteus-623 REQ-010; the server takes its locations from --data-dir), then the Electron-owned values.
    const { DATABASE_URL, DB_TYPE, AUTOBYTEUS_DATA_DIR, AUTOBYTEUS_MEMORY_DIR, ...callerWithoutLocations } = callerEnv
    const established = {
      ...callerWithoutLocations,
      PATH: '/login-shell/bin',
      ELECTRON_RUN_AS_NODE: '1',
      AUTOBYTEUS_SERVER_HOST: 'http://127.0.0.1:31041',
      ...runtimeOverrides,
      AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1',
    }

    const env = buildServerProcessEnv(input())

    expect(env).toEqual(established)
    expect(Object.keys(env)).toEqual(Object.keys(established))
  })

  it('never sets generic PORT/SERVER_PORT: the server takes its port only from --port, and every agent runtime or tool shell this process spawns would otherwise inherit them (AC-001)', () => {
    expect(productionLikeCallerEnv).not.toHaveProperty('PORT')
    expect(productionLikeCallerEnv).not.toHaveProperty('SERVER_PORT')

    const env = buildServerProcessEnv(input())

    expect(env).not.toHaveProperty('PORT')
    expect(env).not.toHaveProperty('SERVER_PORT')
  })

  it('keeps the caller PATH when no login-shell PATH is available', () => {
    const env = buildServerProcessEnv(input({ loginShellPath: null }))
    expect(env.PATH).toBe('/caller/bin')
  })

  it('passes no location of the server\'s state, own or inherited (autobyteus-623 REQ-010)', () => {
    for (const policy of ['inherit-caller', 'isolated-baseline'] as const) {
      const env = buildServerProcessEnv(input({
        policy,
        callerEnv: { ...productionLikeCallerEnv, AUTOBYTEUS_LOG_DIR: '/Users/tester/logs' },
      }))
      for (const name of ['DATABASE_URL', 'DB_TYPE', 'AUTOBYTEUS_DATA_DIR', 'AUTOBYTEUS_MEMORY_DIR', 'AUTOBYTEUS_LOG_DIR']) {
        expect(env, `${policy} ${name}`).not.toHaveProperty(name)
      }
    }
  })

  it('merges runtime override values last', () => {
    const env = buildServerProcessEnv(input({ runtimeOverrides: { AUTOBYTEUS_SERVER_HOST: 'http://override' } }))
    expect(env.AUTOBYTEUS_SERVER_HOST).toBe('http://override')
  })

  it('marks the server as the desktop\'s own node; no inherited or override value changes it (AR-005)', () => {
    for (const policy of ['inherit-caller', 'isolated-baseline'] as const) {
      const env = buildServerProcessEnv(input({
        policy,
        callerEnv: { ...productionLikeCallerEnv, AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '0' },
        runtimeOverrides: { AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '' },
      }))
      expect(env.AUTOBYTEUS_DESKTOP_EMBEDDED_NODE).toBe('1')
    }
  })
})

describe('buildServerProcessEnv — isolated-baseline (e2e)', () => {
  it('inherits only baseline caller variables plus Electron-owned values', () => {
    const env = buildServerProcessEnv(input({ policy: 'isolated-baseline' }))

    expect(env).toEqual({
      HOME: '/Users/tester',
      USER: 'tester',
      PATH: '/login-shell/bin',
      LANG: 'en_US.UTF-8',
      LC_ALL: 'en_US.UTF-8',
      LC_CTYPE: 'UTF-8',
      TMPDIR: '/tmp/tester',
      HTTPS_PROXY: 'http://proxy.local:3128',
      CODEX_HOME: '/Users/tester/.codex',
      ELECTRON_RUN_AS_NODE: '1',
      AUTOBYTEUS_SERVER_HOST: 'http://127.0.0.1:31041',
      AUTOBYTEUS_BROWSER_BRIDGE_BASE_URL: 'http://127.0.0.1:41234',
      AUTOBYTEUS_BROWSER_BRIDGE_TOKEN: 'browser-token',
      AUTOBYTEUS_DESKTOP_EMBEDDED_NODE: '1',
    })
  })

  it('never sets generic PORT/SERVER_PORT either, for the same reason as the inherit-caller policy (AC-001)', () => {
    const env = buildServerProcessEnv(input({ policy: 'isolated-baseline' }))
    expect(env).not.toHaveProperty('PORT')
    expect(env).not.toHaveProperty('SERVER_PORT')
  })

  it('never passes production AutoByteus, database, provider or runtime settings', () => {
    const env = buildServerProcessEnv(input({ policy: 'isolated-baseline' }))

    for (const name of [
      'DB_NAME',
      'AUTOBYTEUS_MEMORY_DIR',
      'AUTOBYTEUS_AGENT_PACKAGE_ROOTS',
      'AUTOBYTEUS_SKILLS_PATHS',
      'OPENAI_API_KEY',
      'CODEX_APP_SERVER_COMMAND',
      'APP_ENV',
      'LOG_LEVEL',
    ]) {
      expect(env, name).not.toHaveProperty(name)
    }
    expect(env).not.toHaveProperty('DATABASE_URL')
    expect(env).not.toHaveProperty('AUTOBYTEUS_DATA_DIR')
  })

  it('forwards the test-vault selector so an isolated instance uses the test vault', () => {
    const env = buildServerProcessEnv(input({
      policy: 'isolated-baseline',
      callerEnv: { ...productionLikeCallerEnv, AUTOBYTEUS_TEST_VAULT: '/Users/tester/.autobyteus-test/vault' },
    }))
    expect(env.AUTOBYTEUS_TEST_VAULT).toBe('/Users/tester/.autobyteus-test/vault')
    expect(env).not.toHaveProperty('OPENAI_API_KEY')
  })

  it('does not forward a blank test-vault selector', () => {
    const env = buildServerProcessEnv(input({
      policy: 'isolated-baseline',
      callerEnv: { ...productionLikeCallerEnv, AUTOBYTEUS_TEST_VAULT: '  ' },
    }))
    expect(env).not.toHaveProperty('AUTOBYTEUS_TEST_VAULT')
  })

  it('forwards the test-vault edit setting by name; the server validates it (autobyteus-779)', () => {
    expect(TEST_VAULT_EDIT_SETTING_NAME).toBe('AUTOBYTEUS_EDIT_TEST_VAULT')
    const env = buildServerProcessEnv(input({
      policy: 'isolated-baseline',
      callerEnv: {
        ...productionLikeCallerEnv,
        AUTOBYTEUS_TEST_VAULT: '/Users/tester/.autobyteus-test/vault',
        AUTOBYTEUS_EDIT_TEST_VAULT: 'true',
      },
    }))
    expect(env.AUTOBYTEUS_EDIT_TEST_VAULT).toBe('true')
    const blank = buildServerProcessEnv(input({
      policy: 'isolated-baseline',
      callerEnv: { ...productionLikeCallerEnv, AUTOBYTEUS_EDIT_TEST_VAULT: ' ' },
    }))
    expect(blank).not.toHaveProperty('AUTOBYTEUS_EDIT_TEST_VAULT')
  })

  it('falls back to the caller PATH when no login-shell PATH is available', () => {
    const env = buildServerProcessEnv(input({ policy: 'isolated-baseline', loginShellPath: null }))
    expect(env.PATH).toBe('/caller/bin')
  })

  it('matches baseline names case-insensitively for Windows environments', () => {
    expect(ISOLATED_SERVER_BASELINE_ENV_NAMES).toEqual(expect.arrayContaining([
      'SystemRoot', 'ComSpec', 'PATHEXT', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA',
    ]))
    const env = buildServerProcessEnv(input({
      policy: 'isolated-baseline',
      loginShellPath: null,
      callerEnv: { SystemRoot: 'C:\\Windows', PATHEXT: '.EXE', Path: 'C:\\bin', AutoByteus_Memory_Dir: 'x' },
    }))
    expect(env.SystemRoot).toBe('C:\\Windows')
    expect(env.PATHEXT).toBe('.EXE')
    expect(env.Path).toBe('C:\\bin')
    expect(env).not.toHaveProperty('AutoByteus_Memory_Dir')
  })

  it('passes CLAUDE_CONFIG_DIR, so a launcher can point the Claude CLI at a scratch folder (autobyteus-623 REQ-006)', () => {
    const env = buildServerProcessEnv(input({
      policy: 'isolated-baseline',
      callerEnv: { PATH: '/caller/bin', CLAUDE_CONFIG_DIR: '/tmp/c', CODEX_HOME: '/tmp/x' },
    }))
    expect(env.CLAUDE_CONFIG_DIR).toBe('/tmp/c')
    expect(env.CODEX_HOME).toBe('/tmp/x')
  })

  it('passes the X display and its credential (DISPLAY, XAUTHORITY), which an X11 or XWayland window needs (autobyteus-623 CR-001)', () => {
    const env = buildServerProcessEnv(input({
      policy: 'isolated-baseline',
      callerEnv: { PATH: '/caller/bin', DISPLAY: ':0', XAUTHORITY: '/run/user/1000/.mutter-Xwaylandauth.ABC' },
    }))
    expect(env.DISPLAY).toBe(':0')
    expect(env.XAUTHORITY).toBe('/run/user/1000/.mutter-Xwaylandauth.ABC')
  })
})

describe('buildServerProcessEnv — development renderer origin (autobyteus-416 D7)', () => {
  const DEV_ORIGIN = 'http://localhost:3000'

  it('lists the development renderer origin in AUTOBYTEUS_ALLOWED_ORIGINS', () => {
    const env = buildServerProcessEnv(input({ developmentRendererOrigin: DEV_ORIGIN }))
    expect(env.AUTOBYTEUS_ALLOWED_ORIGINS).toBe(DEV_ORIGIN)
  })

  it('appends it after the caller value under inherit-caller', () => {
    const env = buildServerProcessEnv(input({
      callerEnv: { ...productionLikeCallerEnv, AUTOBYTEUS_ALLOWED_ORIGINS: ' https://gateway.example ' },
      developmentRendererOrigin: DEV_ORIGIN,
    }))
    expect(env.AUTOBYTEUS_ALLOWED_ORIGINS).toBe(`https://gateway.example,${DEV_ORIGIN}`)
  })

  it('does not inherit the caller value under isolated-baseline', () => {
    const callerEnv = { ...productionLikeCallerEnv, AUTOBYTEUS_ALLOWED_ORIGINS: 'https://gateway.example' }
    expect(buildServerProcessEnv(input({ policy: 'isolated-baseline', callerEnv, developmentRendererOrigin: DEV_ORIGIN }))
      .AUTOBYTEUS_ALLOWED_ORIGINS).toBe(DEV_ORIGIN)
    expect(buildServerProcessEnv(input({ policy: 'isolated-baseline', callerEnv })))
      .not.toHaveProperty('AUTOBYTEUS_ALLOWED_ORIGINS')
  })

  it('adds nothing when packaged (no development renderer) and the caller lists none', () => {
    expect(buildServerProcessEnv(input())).not.toHaveProperty('AUTOBYTEUS_ALLOWED_ORIGINS')
  })
})
