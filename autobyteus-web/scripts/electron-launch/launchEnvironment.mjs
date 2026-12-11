import { createRequire } from 'node:module'

export const LAUNCH_PROFILE_ENV = 'AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE'
export const SERVER_PORT_ENV = 'AUTOBYTEUS_ELECTRON_SERVER_PORT'
export const DATA_ROOT_ENV = 'AUTOBYTEUS_ELECTRON_DATA_ROOT'
export const TEST_UPDATE_FEED_URL_ENV = 'AUTOBYTEUS_ELECTRON_TEST_UPDATE_FEED_URL'

/** The isolated baseline's single list, shared with the embedded server's environment (`serverRuntimeEnv.ts`). */
const isolatedBaseline = createRequire(import.meta.url)('../../electron/server/isolatedBaselineEnv.json')
const BASELINE_NAMES = new Set(isolatedBaseline.names.map((name) => name.toUpperCase()))

/** The test-vault selector (a directory, never a key). */
export const TEST_VAULT_SETTING_ENV = isolatedBaseline.testVaultSetting
/** Makes the selected test vault editable for provider keys; set only from `launch.editTestVault`. */
export const TEST_VAULT_EDIT_SETTING_ENV = isolatedBaseline.testVaultEditSetting

/** True when the caller selects a test vault. */
export const hasTestVaultSelector = (sourceEnv) => {
  const value = sourceEnv[TEST_VAULT_SETTING_ENV]
  return typeof value === 'string' && value.trim() !== ''
}

const isBaselineName = (name) => {
  const upper = name.toUpperCase()
  return BASELINE_NAMES.has(upper) || isolatedBaseline.prefixes.some((prefix) => upper.startsWith(prefix))
}

/**
 * Environment for launching an isolated (`e2e` profile) AutoByteus desktop process.
 *
 * The Electron main gets only the isolated baseline from the caller (system essentials, locale, proxies, display,
 * the agent CLIs' config folders; `isolatedBaselineEnv.json`) and the test-vault selector, then the caller's
 * explicit `extraEnv`, then the launch values (autobyteus-623). Everything else the caller inherited (the live app's
 * database, data and memory roots, settings, provider keys, `ELECTRON_RUN_AS_NODE`) stays out. The test update feed
 * is set only by an explicit `launch.testUpdateFeedUrl`, so an isolated instance stays quiet without the opt-in. The
 * test-vault edit setting is set only by `launch.editTestVault` (autobyteus-779): an inherited or extra value is
 * dropped, so only `--edit-test-vault` makes an instance's Settings save into the test vault.
 */
export function buildIsolatedLaunchEnvironment({
  sourceEnv,
  launch,
  extraEnv = {},
}) {
  const output = {}
  for (const [name, value] of Object.entries(sourceEnv)) {
    if (typeof value === 'string' && isBaselineName(name)) output[name] = value
  }
  if (hasTestVaultSelector(sourceEnv)) output[TEST_VAULT_SETTING_ENV] = sourceEnv[TEST_VAULT_SETTING_ENV]
  Object.assign(output, extraEnv, {
    [LAUNCH_PROFILE_ENV]: 'e2e',
    [SERVER_PORT_ENV]: String(launch.port),
    [DATA_ROOT_ENV]: launch.dataRoot,
  })
  delete output[TEST_UPDATE_FEED_URL_ENV]
  if (launch.testUpdateFeedUrl) output[TEST_UPDATE_FEED_URL_ENV] = launch.testUpdateFeedUrl
  delete output[TEST_VAULT_EDIT_SETTING_ENV]
  if (launch.editTestVault) output[TEST_VAULT_EDIT_SETTING_ENV] = 'true'
  return Object.freeze(output)
}
