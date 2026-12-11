/**
 * Isolated-launch capability marker shipped with every desktop build.
 *
 * `isolatedLaunchContract` states the isolated-launch contract this build honors: in the `e2e`
 * launch profile the embedded server gets only the system-baseline environment, and updates
 * report the quiet `disabled` state. `pnpm isolated-app` refuses builds without it. Bump the
 * integer when the contract gains something the launcher must be able to rely on.
 *
 * - 1: the isolated environment policy and the disabled update state.
 * - 2: also forwards the test-vault edit setting (`AUTOBYTEUS_EDIT_TEST_VAULT`) to the embedded
 *   server, which `pnpm isolated-app start --edit-test-vault` needs (autobyteus-779). Builds with
 *   only contract 1 stay launchable without `--edit-test-vault`.
 */
export const ISOLATED_LAUNCH_MARKER_FILE = 'isolated-launch.json'

export const ISOLATED_LAUNCH_CONTRACT = 2

export const ISOLATED_LAUNCH_MARKER_SOURCE_PATH = `build/isolated-launch/${ISOLATED_LAUNCH_MARKER_FILE}`

/** electron-builder resource: `<resources>/isolated-launch.json` (macOS, Linux unpacked, AppImage). */
export const ISOLATED_LAUNCH_MARKER_EXTRA_RESOURCE = {
  from: ISOLATED_LAUNCH_MARKER_SOURCE_PATH,
  to: ISOLATED_LAUNCH_MARKER_FILE,
} as const
