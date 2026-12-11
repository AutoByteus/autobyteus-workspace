import isolatedBaseline from './isolatedBaselineEnv.json'

/**
 * How the embedded server child environment relates to the Electron caller environment.
 *
 * - `inherit-caller`: the server receives the complete caller environment (production launches).
 * - `isolated-baseline`: the server receives only system-baseline variables from the caller
 *   (isolated `e2e` launches), plus the test-vault selector and edit setting when the caller sets them. AutoByteus
 *   settings then come from the isolated data root's own `.env`, never from a production
 *   environment the caller happened to inherit.
 */
export type ServerEnvironmentPolicy = 'inherit-caller' | 'isolated-baseline'

/**
 * Caller variables an isolated server may inherit: OS/user identity, locale, terminal,
 * temporary directories, proxies/certificates, display/session buses, the agent CLIs' own config
 * folders (`CODEX_HOME`, `CLAUDE_CONFIG_DIR`, so a launcher can point them at scratch folders) and
 * Windows system paths. Every other caller variable (AutoByteus settings, database,
 * provider/runtime configuration) is intentionally dropped. `LC_*` variables are inherited as well.
 * The list is `isolatedBaselineEnv.json`, which the isolated launcher reads for the Electron main too.
 */
export const ISOLATED_SERVER_BASELINE_ENV_NAMES: readonly string[] = Object.freeze([...isolatedBaseline.names])

/**
 * The test-vault selector: a directory, never a key. An isolated instance started with it reads
 * the test vault (read-only) for provider keys. A production launch inherits it like any caller
 * variable; the server itself ignores it on the real app data.
 */
export const TEST_VAULT_SETTING_NAME: string = isolatedBaseline.testVaultSetting

/**
 * The test-vault edit setting: an isolated instance started with `pnpm isolated-app start --edit-test-vault` gets
 * it from the launcher. Forwarded by name only; the server validates it and decides (autobyteus-779).
 */
export const TEST_VAULT_EDIT_SETTING_NAME: string = isolatedBaseline.testVaultEditSetting

// Matched case-insensitively: Windows environment names are case-insensitive (`Path`, `SystemRoot`).
const BASELINE_ENV_NAME_SET = new Set(ISOLATED_SERVER_BASELINE_ENV_NAMES.map((name) => name.toUpperCase()))

function isBaselineEnvName(name: string): boolean {
  const upper = name.toUpperCase()
  return BASELINE_ENV_NAME_SET.has(upper) || isolatedBaseline.prefixes.some((prefix) => upper.startsWith(prefix))
}

function pickBaselineEnv(callerEnv: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const picked: NodeJS.ProcessEnv = {}
  for (const [name, value] of Object.entries(callerEnv)) {
    if (typeof value === 'string' && isBaselineEnvName(name)) {
      picked[name] = value
    }
  }
  for (const name of [TEST_VAULT_SETTING_NAME, TEST_VAULT_EDIT_SETTING_NAME]) {
    const value = callerEnv[name]
    if (typeof value === 'string' && value.trim()) picked[name] = value
  }
  return picked
}

/** Former settings of the server's state locations; the server derives them from `--data-dir` (autobyteus-623). */
const RETIRED_LOCATION_ENV_NAMES = ['DATABASE_URL', 'DB_TYPE', 'AUTOBYTEUS_DATA_DIR', 'AUTOBYTEUS_MEMORY_DIR', 'AUTOBYTEUS_LOG_DIR'] as const

/**
 * Tells the server it is the desktop's own node (the only node that checks and updates the
 * installed agent runtimes). Set last, so no inherited or override value can change it.
 */
export const DESKTOP_EMBEDDED_NODE_ENV = 'AUTOBYTEUS_DESKTOP_EMBEDDED_NODE'

/** The node setting listing the browser origins it accepts besides its own and the packaged app's. */
const ALLOWED_ORIGINS_SETTING_NAME = 'AUTOBYTEUS_ALLOWED_ORIGINS'

export type BuildServerProcessEnvInput = Readonly<{
  policy: ServerEnvironmentPolicy
  callerEnv: NodeJS.ProcessEnv
  /** PATH resolved from the user's login shell; `null` when unavailable or not used (Windows). */
  loginShellPath: string | null
  publicServerUrl: string
  /** Appended to `AUTOBYTEUS_ALLOWED_ORIGINS`, so the node accepts the development renderer (autobyteus-416). */
  developmentRendererOrigin: string | null
  runtimeOverrides: Record<string, string>
}>

/**
 * Compose the complete environment of the embedded server child process.
 * This is the only place that decides which caller variables reach the server.
 */
export function buildServerProcessEnv({
  policy,
  callerEnv,
  loginShellPath,
  publicServerUrl,
  developmentRendererOrigin,
  runtimeOverrides,
}: BuildServerProcessEnvInput): NodeJS.ProcessEnv {
  const inherited = policy === 'inherit-caller' ? { ...callerEnv } : pickBaselineEnv(callerEnv)
  // The server's state locations are its data folder's own (autobyteus-623 REQ-010): an inherited former location
  // setting is not passed on, where it would only reach the agent shells this server spawns.
  for (const name of RETIRED_LOCATION_ENV_NAMES) delete inherited[name]
  const allowedOrigins = [inherited[ALLOWED_ORIGINS_SETTING_NAME]?.trim(), developmentRendererOrigin]
    .filter((origin): origin is string => Boolean(origin))
    .join(',')

  return {
    ...inherited,
    ...(loginShellPath ? { PATH: loginShellPath } : {}),
    ELECTRON_RUN_AS_NODE: '1',
    // The server takes its port only from `--port` (see the spawn call in BaseServerManager).
    // Do not add generic PORT/SERVER_PORT here: every agent runtime and tool shell this
    // process spawns inherits this env, and a generic PORT would steer their own programs
    // (e.g. a Nuxt dev server) onto the backend's port instead of their own default.
    // The server's database, memory and logs are its data folder's own (`--data-dir`, autobyteus-623): no location
    // setting is passed.
    AUTOBYTEUS_SERVER_HOST: publicServerUrl,
    ...(allowedOrigins ? { [ALLOWED_ORIGINS_SETTING_NAME]: allowedOrigins } : {}),
    ...runtimeOverrides,
    [DESKTOP_EMBEDDED_NODE_ENV]: '1',
  }
}
