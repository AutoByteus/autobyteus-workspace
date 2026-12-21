import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildIsolatedLaunchEnvironment,
  hasTestVaultSelector,
  TEST_VAULT_SETTING_ENV,
} from '../launchEnvironment.mjs'

test('isolated launch environment: the Electron main gets only the baseline, the vault selector, extras and the launch values (autobyteus-623; CHROME_DEVEL_SANDBOX, autobyteus-22 E)', () => {
  const sourceEnv = {
    PATH: '/bin',
    HOME: '/home/tester',
    LC_ALL: 'en_US.UTF-8',
    DISPLAY: ':0',
    XAUTHORITY: '/run/user/1000/.mutter-Xwaylandauth.ABC',
    CHROME_DEVEL_SANDBOX: '/opt/google/chrome/chrome-sandbox',
    CODEX_HOME: '/caller/codex-home',
    CLAUDE_CONFIG_DIR: '/caller/claude-config',
    AUTOBYTEUS_TEST_VAULT: 'https://studio.invalid:29695',
    NODE_OPTIONS: '--require caller-hook',
    ELECTRON_RUN_AS_NODE: 'caller-value',
    DATABASE_URL: 'file:/home/tester/.autobyteus/server-data/db/production.db',
    AUTOBYTEUS_DATA_DIR: '/home/tester/.autobyteus/server-data',
    ENABLE_X: 'true',
    OPENAI_API_KEY: 'non-secret-openai-sentinel',
    NPM_CONFIG_USERCONFIG: '/caller/npmrc',
    AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'production',
    AUTOBYTEUS_ELECTRON_SERVER_PORT: '32000',
    AUTOBYTEUS_ELECTRON_DATA_ROOT: '/caller/root',
  }
  const sourceBefore = { ...sourceEnv }
  const extraEnv = {
    PATH: '/fixture/bin',
    AUTOBYTEUS_E2E_FIXTURE_ID: 'fixture-1',
    AUTOBYTEUS_ELECTRON_SERVER_PORT: '32001',
  }

  const env = buildIsolatedLaunchEnvironment({
    sourceEnv,
    launch: { port: 31001, dataRoot: '/tmp/autobyteus-e2e-test' },
    extraEnv,
  })

  assert.deepEqual({ ...env }, {
    PATH: '/fixture/bin',
    HOME: '/home/tester',
    LC_ALL: 'en_US.UTF-8',
    DISPLAY: ':0',
    XAUTHORITY: '/run/user/1000/.mutter-Xwaylandauth.ABC',
    CHROME_DEVEL_SANDBOX: '/opt/google/chrome/chrome-sandbox',
    CODEX_HOME: '/caller/codex-home',
    CLAUDE_CONFIG_DIR: '/caller/claude-config',
    AUTOBYTEUS_TEST_VAULT: 'https://studio.invalid:29695',
    AUTOBYTEUS_E2E_FIXTURE_ID: 'fixture-1',
    AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE: 'e2e',
    AUTOBYTEUS_ELECTRON_SERVER_PORT: '31001',
    AUTOBYTEUS_ELECTRON_DATA_ROOT: '/tmp/autobyteus-e2e-test',
  })
  assert.deepEqual(sourceEnv, sourceBefore)
  assert.equal(Object.isFrozen(env), true)
})

test('the test update feed reaches the app only through an explicit launch opt-in', () => {
  const sourceEnv = { PATH: '/bin', AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL: 'http://127.0.0.1:9999' }
  const quiet = buildIsolatedLaunchEnvironment({ sourceEnv, launch: { port: 31001, dataRoot: '/tmp/root' } })
  assert.equal(Object.hasOwn(quiet, 'AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL'), false)

  const withFeed = buildIsolatedLaunchEnvironment({
    sourceEnv,
    launch: { port: 31001, dataRoot: '/tmp/root', testUpdateFeedUrl: 'http://127.0.0.1:8123' },
  })
  assert.equal(withFeed.AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL, 'http://127.0.0.1:8123')
})

test('a selector is an address; a blank one is not forwarded', () => {
  assert.equal(TEST_VAULT_SETTING_ENV, 'AUTOBYTEUS_TEST_VAULT')
  assert.equal(hasTestVaultSelector({ AUTOBYTEUS_TEST_VAULT: '   ' }), false)
})
