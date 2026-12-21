import type { ProviderRelayAccessGrant } from "../credential-proxy/provider-relays/provider-relay-access.js";

/** What an `agy` process that calls Gemini through the relay gets: arguments before its command, and its environment. */
export type AgyRelayLaunch = Readonly<{ args: readonly string[]; env: NodeJS.ProcessEnv }>;

/**
 * Antigravity on an API key (agy 1.6.1): its settings name the provider `gemini`, the relay is Gemini's address and the
 * pass stands in the key's variable, which `agy` sends as `x-goog-api-key`. An inherited `GOOGLE_API_KEY` goes.
 */
export const agyRelayLaunch = (env: NodeJS.ProcessEnv, relay: ProviderRelayAccessGrant): AgyRelayLaunch => {
  const { GOOGLE_API_KEY: _ownKey, ...inherited } = env;
  return Object.freeze({
    args: Object.freeze(["--settings", JSON.stringify({ modelProvider: "gemini" })]),
    env: { ...inherited, GOOGLE_GEMINI_BASE_URL: relay.baseUrl, GEMINI_API_KEY: relay.pass },
  });
};
