import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";
import { stripCredentialEnvironment } from "../../../test-support/test-vault/credential-environment.js";
import { captureTestVaultSelection } from "../../../test-support/test-vault/test-vault-selection.js";

/**
 * Unit and integration test files, and the per-migration test folders (unit and integration), run with a
 * reduced environment.
 *
 * Agent shells spawned by the AutoByteus app inherit the live app's variables
 * (data, memory and database paths, package/skill roots, settings, provider
 * modes and keys). Production code reads several of them straight from
 * `process.env`, so an inherited variable can change a test's result or point
 * it at the user's real data (TESTING.md Rule 2).
 *
 * Before a unit or integration test file imports anything, every variable is
 * removed except the names below:
 * - system essentials the OS, Node, pnpm and Vitest need;
 * - test-owned knobs: opt-in gates, fake-CLI controls and fixture inputs that
 *   unit/integration files read as their own input.
 *
 * Tests that need an app variable (for example `AUTOBYTEUS_MEMORY_DIR` or
 * `DATABASE_URL`) set and restore it themselves. When a new opt-in gated test
 * reads its own variable, add that name here.
 *
 * Every other folder (`tests/e2e`, `tests/real-release`, `tests/release`,
 * `tests/architecture`, `tests/agent-work-journal`, any later one) keeps the
 * inherited environment except the live-data variables (autobyteus-623):
 * `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, every `ENABLE_*` and every
 * `AUTOBYTEUS_*` that is not a test knob (`TEST_KNOBS`). They name the user's
 * database, data, memory and package roots, nodes and settings.
 *
 * For every test file (all folders):
 * - credential variables (`*_API_KEY`) are deleted: test keys come only from
 *   the test vault, never from the environment;
 * - the test-vault selector `AUTOBYTEUS_TEST_VAULT` is captured and deleted,
 *   so deterministic code always uses its own vault. Only live opt-ins apply
 *   it (`initializeLiveServerVault`, `startBuiltTestServer({ testVaultSetting })`).
 */
export const TEST_ENVIRONMENT_ALLOWLIST: ReadonlyArray<string | RegExp> = [
  // System essentials.
  "PATH",
  "HOME",
  "USER",
  "LOGNAME",
  "SHELL",
  "PWD",
  "TMPDIR",
  "TMP",
  "TEMP",
  "LANG",
  /^LC_/,
  "TZ",
  "TERM",
  "COLORTERM",
  "CI",
  "FORCE_COLOR",
  "NO_COLOR",
  "FORCE_TTY",
  "__CF_USER_TEXT_ENCODING",
  /^XDG_/,
  /^(HTTP|HTTPS|NO|ALL)_PROXY$/i,
  // Windows essentials.
  "USERPROFILE",
  "APPDATA",
  "LOCALAPPDATA",
  "SystemRoot",
  "SYSTEMROOT",
  "PATHEXT",
  "ComSpec",
  "COMSPEC",
  "windir",
  "WINDIR",
  // Node, package manager and Vitest/Vite runtime.
  /^NODE_/,
  /^npm_/i,
  /^PNPM_/,
  /^VITEST/,
  "TEST",
  "MODE",
  "BASE_URL",
  "DEV",
  "PROD",
  "SSR",
  // Test-owned knobs read by unit/integration files and their fixtures.
  // CODEX_, CLAUDE_ and LMSTUDIO_ are listed by exact test-owned names only:
  // the same prefixes carry live-app and provider settings
  // (CODEX_APP_SERVER_SANDBOX, CLAUDE_CODE_*, LMSTUDIO_HOSTS), which must not
  // reach the code under test. Tests that exercise those settings set them.
  /^RUN_/,
  /^TEST_/,
  /^FAKE_/,
  /^AGY_/,
  /^IR055_/,
  /^CODEX_(BACKEND|PAIRED_PROBE|NATIVE_SURFACE)_/,
  /^CLAUDE_(FLOW_TEST|BACKEND_EVENT|APPROVAL_STEP)_/,
  /^LMSTUDIO_(FLOW_TEST|EVENT_WAIT|FILE_WAIT)_TIMEOUT_MS$/,
  "LMSTUDIO_MODEL_ID",
  "LMSTUDIO_TARGET_TEXT_MODEL",
  "GROK_BUILD_COMMAND",
  "ANTIGRAVITY_CLI_COMMAND",
  "AUTOBYTEUS_LIVE_E2E_SCENARIOS",
  // TESTING.md § Test vault: strict live mode turns a missing capability into a failure (`requireLiveCapability`),
  // in the live suites under these folders too (autobyteus-685 E2-6).
  "AUTOBYTEUS_LIVE_STRICT",
  "AUTOBYTEUS_DOWNLOAD_TEST_URL",
  "AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL",
  // Opt-in gate of tests/integration/mcp-server-management/mcp-config-service.integration.test.ts.
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REFRESH_TOKEN",
];

/**
 * `AUTOBYTEUS_*` test knobs a person passes in on purpose to a test outside the
 * isolated folders: gates, a strictness switch, a model choice, a catalog
 * location and fixture URLs, none of which names the user's data. A new
 * caller-supplied knob uses a kept prefix or joins this list.
 */
export const TEST_KNOBS: ReadonlyArray<string | RegExp> = [
  /^AUTOBYTEUS_TEST_/,
  /^AUTOBYTEUS_E2E_/,
  /^AUTOBYTEUS_LIVE_E2E_/,
  // Read through LIVE_STRICT_GATE (test-support/test-vault/live-provider-test.ts).
  "AUTOBYTEUS_LIVE_STRICT",
  // tests/real-release/voice-input-extension.real-release.test.ts and the catalog it points the server at.
  "AUTOBYTEUS_VOICE_INPUT_REAL_E2E",
  "AUTOBYTEUS_EXTENSIONS_CATALOG_URL",
  "AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY",
  "AUTOBYTEUS_DOWNLOAD_TEST_URL",
  "AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL",
];

const LIVE_DATA_VARIABLE = /^(DATABASE_URL|DB_TYPE|APP_ENV|ENABLE_.+|AUTOBYTEUS_.+)$/;

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ISOLATED_TEST_ROOTS = [
  path.join(PACKAGE_ROOT, "tests", "unit") + path.sep,
  path.join(PACKAGE_ROOT, "tests", "integration") + path.sep,
  path.join(PACKAGE_ROOT, "tests", "app-data-migrations") + path.sep,
];

const matches = (entries: ReadonlyArray<string | RegExp>, name: string): boolean =>
  entries.some((entry) => (typeof entry === "string" ? entry === name : entry.test(name)));

export const isAllowedTestEnvironmentVariable = (name: string): boolean =>
  matches(TEST_ENVIRONMENT_ALLOWLIST, name);

/** A variable outside the isolated folders that names the user's live data, nodes or settings. */
export const isLiveDataVariable = (name: string): boolean =>
  LIVE_DATA_VARIABLE.test(name) && !matches(TEST_KNOBS, name);

const isIsolatedTestFile = (testPath: string | undefined): boolean => {
  if (!testPath) {
    return false;
  }
  const resolved = path.resolve(testPath);
  return ISOLATED_TEST_ROOTS.some((root) => resolved.startsWith(root));
};

/** Removes from `env` what a test file at `testPath` must not see (after credentials and the vault selector). */
export const isolateTestEnvironment = (testPath: string | undefined, env: NodeJS.ProcessEnv = process.env): void => {
  const keep = isIsolatedTestFile(testPath) ? isAllowedTestEnvironmentVariable : (name: string) => !isLiveDataVariable(name);
  for (const name of Object.keys(env)) {
    if (!keep(name)) {
      delete env[name];
    }
  }
};

captureTestVaultSelection();
stripCredentialEnvironment();
isolateTestEnvironment(expect.getState().testPath);
