import {
  OpenAICompatibleEndpointDiscovery,
  OpenAICompatibleEndpointProbeError,
} from "autobyteus-ts/llm/openai-compatible-endpoint-discovery.js";
import { resolveQwenBaseUrl } from "autobyteus-ts/llm/qwen-provider-config.js";
import type { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { KeyVaultRefusal } from "./key-vault-refusal.js";

export type QwenKeyCheck = (key: Readonly<{ baseUrl: string | undefined; value: SecretValue }>) => Promise<void>;

/** The address as it is saved; refused when it is not a web address. */
export const checkedQwenBaseUrl = (baseUrl: string): string => {
  try {
    return resolveQwenBaseUrl(baseUrl);
  } catch {
    throw new KeyVaultRefusal("VAULT_INPUT_INVALID", "Enter a valid address.", "baseUrl");
  }
};

/** Tries a Qwen key at its address before it is saved (DEC-020): a Qwen key works at one region's address only. */
export const checkQwenKey: QwenKeyCheck = async ({ baseUrl, value }) => {
  try {
    await OpenAICompatibleEndpointDiscovery.probeEndpoint({
      baseUrl: resolveQwenBaseUrl(baseUrl), apiKey: value.revealToTrustedConsumer(),
    });
  } catch (error) {
    if (!(error instanceof OpenAICompatibleEndpointProbeError)) throw error;
    throw error.reason === "KEY_REFUSED"
      ? new KeyVaultRefusal("QWEN_KEY_REFUSED", "Qwen refused this key at this address.")
      : new KeyVaultRefusal("QWEN_ADDRESS_NO_ANSWER", "Qwen gave no answer at this address.");
  }
};
