import type { ProviderRelayAccessGrant } from "../../../../credential-proxy/provider-relays/provider-relay-access.js";
import { asObject, asString, type JsonObject } from "../codex-app-server-json.js";

/** The model provider one Codex conversation calls through the node's OpenAI relay, instead of Codex's own sign-in. */
export type CodexConversationProvider = Readonly<{
  name: string;
  baseUrl: string;
  /** The run's pass, which Codex sends as its bearer; never a key. */
  pass: string;
}>;

const KEY_PROVIDER_PREFIX = "autobyteus_key_";
const RELAYED_PROVIDER_NAME = "autobyteus_relay";

/** Only a relayed node using an API key sets a provider per conversation. */
export const codexConversationProvider = (relay: ProviderRelayAccessGrant | null): CodexConversationProvider | null =>
  relay?.relayCredentialKind === "apiKey"
    ? Object.freeze({
      name: RELAYED_PROVIDER_NAME,
      baseUrl: `${relay.baseUrl}/v1`,
      pass: relay.pass,
    })
    : null;

/** The `modelProvider` and `config` of a `thread/start` or `thread/resume`. */
export const codexProviderRequestFields = (
  provider: CodexConversationProvider | null,
  appServerConfig: JsonObject | null,
): Readonly<{ modelProvider: string | null; config: JsonObject | null }> => {
  // Without a name: a person may have set an own provider in Codex.
  if (!provider) return { modelProvider: null, config: appServerConfig };
  return {
    modelProvider: provider.name,
    config: {
      ...appServerConfig,
      [`model_providers.${provider.name}`]: {
        name: "AutoByteus", base_url: provider.baseUrl, experimental_bearer_token: provider.pass, wire_api: "responses",
      },
    },
  };
};

/** Codex resumed the conversation with another provider than the run's: no turn may go there. */
export class CodexConversationProviderMismatchError extends Error {
  constructor(expected: string | null, actual: string | null) {
    super(`Codex resumed the conversation with the provider '${actual ?? "none"}' instead of '${expected ?? "its sign-in"}'.`);
    this.name = "CodexConversationProviderMismatchError";
  }
}

/** Also detect a saved conversation that silently retained a beta build's key provider. */
export const assertCodexConversationProvider = (provider: CodexConversationProvider | null, response: unknown): void => {
  const actual = asString(asObject(response)?.modelProvider);
  const matches = provider ? actual === provider.name : !actual?.startsWith(KEY_PROVIDER_PREFIX);
  if (!matches) throw new CodexConversationProviderMismatchError(provider?.name ?? null, actual);
};
