import { applyClaudeOneHourPromptCacheDefault } from "../claude-prompt-cache-setting.js";
import { applyClaudeShellTimeLimitDefaults } from "../claude-shell-time-limit-setting.js";
import type { ProviderRelayAccessGrant } from "../../../credential-proxy/provider-relays/provider-relay-access.js";

const CLAUDE_OAUTH_TOKEN_ENV_KEYS = [
  "CLAUDE_CODE_OAUTH_TOKEN",
  "CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR",
] as const;
const CLAUDE_API_KEY_ENV_KEYS = [
  "ANTHROPIC_API_KEY",
  "CLAUDE_CODE_API_KEY",
  "CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR",
] as const;

/** The defaults of both forms: the one-hour prompt cache and the 2-hour shell time limit. */
const withClaudeDefaults = (spawnEnv: Record<string, string | undefined>): Record<string, string | undefined> => {
  applyClaudeOneHourPromptCacheDefault(spawnEnv);
  applyClaudeShellTimeLimitDefaults(spawnEnv);
  return spawnEnv;
};

/** The Claude Code child environment with Claude's own sign-in: no inherited API key may take its place. */
export const buildClaudeSignInSpawnEnvironment = (
  env: NodeJS.ProcessEnv = process.env,
): Record<string, string | undefined> => {
  const spawnEnv: Record<string, string | undefined> = { ...env };
  for (const key of CLAUDE_API_KEY_ENV_KEYS) delete spawnEnv[key];
  return withClaudeDefaults(spawnEnv);
};

/**
 * The Claude Code child environment through the Anthropic relay (an API key of the Key Vault, or a relayed node): none
 * of the node's own Claude credentials; the relay as `ANTHROPIC_BASE_URL` and the pass in the variable of the relay
 * credential kind, which decides Claude Code's request shape (P-3 `x-api-key`, P-4 Bearer with the OAuth beta).
 */
export const buildClaudeRelaySpawnEnvironment = (
  env: NodeJS.ProcessEnv,
  relay: ProviderRelayAccessGrant,
): Record<string, string | undefined> => {
  const spawnEnv: Record<string, string | undefined> = { ...env };
  for (const key of [...CLAUDE_OAUTH_TOKEN_ENV_KEYS, ...CLAUDE_API_KEY_ENV_KEYS, "ANTHROPIC_AUTH_TOKEN"]) delete spawnEnv[key];
  spawnEnv.ANTHROPIC_BASE_URL = relay.baseUrl;
  if (relay.relayCredentialKind === "loginToken") spawnEnv.CLAUDE_CODE_OAUTH_TOKEN = relay.pass;
  else spawnEnv.ANTHROPIC_API_KEY = relay.pass;
  return withClaudeDefaults(spawnEnv);
};
