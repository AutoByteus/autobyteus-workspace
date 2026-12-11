import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { isolateTestEnvironment } from "../../setup/test-environment-isolation.js";

// autobyteus-623 REQ-001 (AC-001): a test file outside the isolated folders loses every inherited variable that names
// the user's live data, nodes or settings, and keeps the test knobs and gates a person passes in. All values are made up.
const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const fileIn = (...segments: string[]) => path.join(PACKAGE_ROOT, "tests", ...segments);

const inherited = (): NodeJS.ProcessEnv => ({
  PATH: "/usr/bin:/bin",
  HOME: "/made-up/home",
  DATABASE_URL: "file:/made-up/home/.autobyteus/server-data/db/production.db",
  DB_TYPE: "sqlite",
  APP_ENV: "production",
  ENABLE_X: "true",
  AUTOBYTEUS_DATA_DIR: "/made-up/home/.autobyteus/server-data",
  AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "/made-up/agents-repository",
  AUTOBYTEUS_SERVER_HOST: "http://127.0.0.1:29695",
  AUTOBYTEUS_BROWSER_BRIDGE_TOKEN: "made-up-token",
  // autobyteus-779: the editable-test-vault launch setting never reaches a test server (not an AUTOBYTEUS_TEST_ knob).
  AUTOBYTEUS_EDIT_TEST_VAULT: "true",
  AUTOBYTEUS_E2E_MODEL: "made-up-model",
  AUTOBYTEUS_TEST_SERVER_URL: "http://127.0.0.1:1",
  AUTOBYTEUS_LIVE_E2E_SCENARIOS: "made-up",
  AUTOBYTEUS_LIVE_STRICT: "1",
  AUTOBYTEUS_VOICE_INPUT_REAL_E2E: "1",
  AUTOBYTEUS_EXTENSIONS_CATALOG_URL: "http://127.0.0.1:2/catalog.json",
  AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: "made-up-public-key",
  AUTOBYTEUS_DOWNLOAD_TEST_URL: "http://127.0.0.1:3/file",
  AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL: "http://127.0.0.1:4/repo",
  RUN_AUTOBYTEUS_SEMANTIC_MEMORY_E2E: "1",
  RUN_CODEX_E2E: "1",
});

const LIVE_DATA = ["DATABASE_URL", "DB_TYPE", "APP_ENV", "ENABLE_X", "AUTOBYTEUS_DATA_DIR", "AUTOBYTEUS_AGENT_PACKAGE_ROOTS",
  "AUTOBYTEUS_SERVER_HOST", "AUTOBYTEUS_BROWSER_BRIDGE_TOKEN", "AUTOBYTEUS_EDIT_TEST_VAULT"];
const KEPT = ["PATH", "HOME", "AUTOBYTEUS_E2E_MODEL", "AUTOBYTEUS_TEST_SERVER_URL", "AUTOBYTEUS_LIVE_E2E_SCENARIOS", "AUTOBYTEUS_LIVE_STRICT",
  "AUTOBYTEUS_VOICE_INPUT_REAL_E2E", "AUTOBYTEUS_EXTENSIONS_CATALOG_URL", "AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY",
  "AUTOBYTEUS_DOWNLOAD_TEST_URL", "AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL", "RUN_AUTOBYTEUS_SEMANTIC_MEMORY_E2E", "RUN_CODEX_E2E"];

describe("isolateTestEnvironment", () => {
  it.each([
    ["tests/e2e", fileIn("e2e", "runtime", "made-up.e2e.test.ts")],
    ["tests/real-release", fileIn("real-release", "made-up.real-release.test.ts")],
    ["tests/release", fileIn("release", "made-up.test.ts")],
    ["tests/architecture", fileIn("architecture", "made-up.test.ts")],
    ["tests/agent-work-journal", fileIn("agent-work-journal", "made-up.test.ts")],
  ])("a file in %s loses the live-data variables and keeps the test knobs and gates", (_folder, testPath) => {
    const env = inherited();
    isolateTestEnvironment(testPath, env);
    for (const name of LIVE_DATA) expect(env, name).not.toHaveProperty(name);
    for (const name of KEPT) expect(env[name], name).toBe(inherited()[name]);
  });

  // AUTOBYTEUS_LIVE_STRICT is in the allowlisted folders' list too since autobyteus-685 E2-6 (strict live mode reaches the
  // server's live suites).
  it("a unit file keeps only its allowlist, as before", () => {
    const env = inherited();
    isolateTestEnvironment(fileIn("unit", "made-up.test.ts"), env);
    expect(Object.keys(env).sort()).toEqual(["AUTOBYTEUS_DOWNLOAD_TEST_URL", "AUTOBYTEUS_GITHUB_AGENT_PACKAGE_TEST_URL",
      "AUTOBYTEUS_LIVE_E2E_SCENARIOS", "AUTOBYTEUS_LIVE_STRICT", "HOME", "PATH", "RUN_AUTOBYTEUS_SEMANTIC_MEMORY_E2E",
      "RUN_CODEX_E2E"]);
  });
});
