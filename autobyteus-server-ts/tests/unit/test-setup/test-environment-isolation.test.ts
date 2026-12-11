/**
 * The test setup's environment allowlist (autobyteus-685 E2-6, FU-E1): strict live mode (`AUTOBYTEUS_LIVE_STRICT`,
 * TESTING.md § Test vault) reaches the live suites under the isolated folders; the app's own `AUTOBYTEUS_*` settings and
 * the test-vault selector still do not.
 */
import { describe, expect, it } from "vitest";
import { isAllowedTestEnvironmentVariable, TEST_ENVIRONMENT_ALLOWLIST } from "../../setup/test-environment-isolation.js";

describe("test environment allowlist", () => {
  it("lets strict live mode through", () => {
    expect(TEST_ENVIRONMENT_ALLOWLIST).toContain("AUTOBYTEUS_LIVE_STRICT");
    expect(isAllowedTestEnvironmentVariable("AUTOBYTEUS_LIVE_STRICT")).toBe(true);
  });

  it("keeps the app's settings, the vault selector and credentials out", () => {
    for (const name of ["AUTOBYTEUS_SERVER_HOST", "AUTOBYTEUS_TEST_VAULT", "AUTOBYTEUS_EDIT_TEST_VAULT", "AUTOBYTEUS_LIVE_STRICTNESS", "ANTHROPIC_API_KEY", "DATABASE_URL"]) {
      expect(isAllowedTestEnvironmentVariable(name), name).toBe(false);
    }
  });
});
