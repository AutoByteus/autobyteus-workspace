import { describe, expect, it } from "vitest";
import { buildClaudeRelaySpawnEnvironment, buildClaudeSignInSpawnEnvironment } from "../../../../../src/runtime-management/claude/client/claude-sdk-spawn-environment.js";

const SHELL_TIME_LIMITS = { BASH_DEFAULT_TIMEOUT_MS: "7200000", BASH_MAX_TIMEOUT_MS: "7200000" };

const API_KEY_VARIABLES = {
  ANTHROPIC_API_KEY: "synthetic-api-key",
  CLAUDE_CODE_API_KEY: "synthetic-code-key",
};

describe.each(["sign-in", "api-key"] as const)("Claude child environment: %s", (choice) => {
  const spawn = (env: NodeJS.ProcessEnv) => choice === "sign-in"
    ? buildClaudeSignInSpawnEnvironment(env)
    : buildClaudeRelaySpawnEnvironment(env, { baseUrl: "http://127.0.0.1/relay/anthropic", pass: "rp_run", relayCredentialKind: "apiKey" });

  it("defaults the prompt cache and shell time limits, and keeps explicit settings", () => {
    const child = spawn(API_KEY_VARIABLES);
    expect(child).toMatchObject({ ENABLE_PROMPT_CACHING_1H: "1", ...SHELL_TIME_LIMITS });
    expect(child).not.toHaveProperty("CLAUDE_CODE_PROMPT_CACHE_TTL");
    expect(child.CLAUDE_CODE_API_KEY).toBeUndefined();
    expect(child.ANTHROPIC_API_KEY).toBe(choice === "sign-in" ? undefined : "rp_run");
    expect(spawn({ CLAUDE_AGENT_SDK_ONE_HOUR_PROMPT_CACHE: "false" })).not.toHaveProperty("ENABLE_PROMPT_CACHING_1H");
    expect(spawn({ ENABLE_PROMPT_CACHING_1H: "0" }).ENABLE_PROMPT_CACHING_1H).toBe("0");
  });

  it.each([
    [{ BASH_MAX_TIMEOUT_MS: "900000" }, { BASH_MAX_TIMEOUT_MS: "900000", BASH_DEFAULT_TIMEOUT_MS: "7200000" }],
    [{ BASH_DEFAULT_TIMEOUT_MS: "60000" }, { BASH_DEFAULT_TIMEOUT_MS: "60000", BASH_MAX_TIMEOUT_MS: "7200000" }],
    [{ BASH_DEFAULT_TIMEOUT_MS: "", BASH_MAX_TIMEOUT_MS: "900000" }, { BASH_DEFAULT_TIMEOUT_MS: "", BASH_MAX_TIMEOUT_MS: "900000" }],
  ])("keeps a value the environment already sets %o and fills in only the other (AC-003)", (set, expected) => {
    expect(spawn(set)).toMatchObject(expected);
  });
});
