import {
  PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES_SETTING,
  PROVIDER_RELAY_LOGIN_TOKENS_SETTING,
} from "../credential-proxy/provider-relays/provider-relay-settings.js";

/** The effective context ceiling override, a count of context tokens. */
export const ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY = "AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE";

/** A setting whose name matches this holds a secret: write-only, refused by the settings API and never listed. */
const SENSITIVE_SETTING_NAME = /(API[_-]?KEY|TOKEN|PASSWORD|SECRET|PRIVATE[_-]?KEY|CREDENTIAL)/i;

/**
 * Exact names that match the pattern but hold no secret: a token count, a list of runtime kinds and an on/off switch.
 * Only these exact names are exempt; any other name with the same words stays secret.
 */
const NON_SECRET_SETTING_NAMES: ReadonlySet<string> = new Set([
  ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY,
  PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES_SETTING,
  PROVIDER_RELAY_LOGIN_TOKENS_SETTING,
]);

export const isSensitiveSettingName = (key: string): boolean =>
  !NON_SECRET_SETTING_NAMES.has(key) && SENSITIVE_SETTING_NAME.test(key);
