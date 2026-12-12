import { describe, it, type TestContext } from 'vitest';
import { classifyProviderAccessError, type ProviderAccessRefusal } from './provider-access-classification.js';
import { TEST_VAULT_SETTING_NAME } from '../../autobyteus-ts/src/secrets/test-vault-setting.js';
import type { ProviderApiKeySlot } from '../../autobyteus-ts/src/secrets/provider-api-key-resolver.js';
import { providerSecretId } from '../../autobyteus-ts/src/secrets/vault/provider-secret-id.js';

/*
 * Live provider test policy (gate, reasoned skip, strict mode). The default
 * autobyteus-ts suite loads this module through every live test file, so it
 * must stay free of server code: no vault, runtime or Prisma import. The one
 * vault module it reads is the provider-key naming (`provider-secret-id.ts`,
 * pure constants), to name the key a refusal asks to replace.
 */

export const LIVE_PROVIDER_TESTS_GATE = 'RUN_LIVE_PROVIDER_TESTS';
export const LIVE_STRICT_GATE = 'AUTOBYTEUS_LIVE_STRICT';

export type LiveTestBody = (context: TestContext) => Promise<void> | void;

export type LiveProviderTest = Readonly<{
  /** True when the run opted in to paid provider calls (`RUN_LIVE_PROVIDER_TESTS=1`). */
  enabled: boolean;
  describe: typeof describe;
  /**
   * A live test. A missing credential or a classified provider refusal is
   * reported as a skip with its reason, never as a pass; with
   * `AUTOBYTEUS_LIVE_STRICT=1` it fails instead.
   */
  it(name: string, body: LiveTestBody, timeout?: number): void;
}>;

/*
 * Classification is by `kind` and `code`, never `instanceof`: server code and
 * tests may load different copies of autobyteus-ts (dist and src).
 */
const isMissingApiKeyError = (error: unknown): error is Error =>
  error instanceof Error && (error as { kind?: unknown }).kind === 'missing_api_key';

/** A test-vault or vault-format failure (missing or unusable vault, unknown provider): a real failure. */
const isVaultError = (error: unknown): boolean => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string'
    && (code.startsWith('TEST_VAULT_') || ['PROVIDER_UNKNOWN', 'CORRUPT_VAULT', 'VAULT_UNAVAILABLE', 'VAULT_LOCKED', 'INCOMPATIBLE_FORMAT'].includes(code));
};

const PROVIDER_KEY_SLOTS: readonly ProviderApiKeySlot[] = ['apiKey', 'geminiAiStudioApiKey', 'geminiVertexExpressApiKey'];

/** Refusals a new key fixes: the key is wrong, or its account has no credit. */
const KEY_REPLACING_REFUSALS: ReadonlySet<ProviderAccessRefusal> = new Set<ProviderAccessRefusal>([
  'invalid_or_missing_credentials',
  'quota_or_billing_blocked',
]);

/** The test-vault keys of `provider` (Gemini has two, by slot); none for a provider the naming does not know. */
const providerTestVaultKeys = (provider: string): string[] => PROVIDER_KEY_SLOTS.flatMap((slot) => {
  try {
    return [String(providerSecretId(provider, slot))];
  } catch {
    return [];
  }
});

/** Which test-vault key to replace, and the two ways to do it (TESTING.md#test-vault). Value-free. */
const testVaultReplaceHint = (provider: string): string => {
  const keys = providerTestVaultKeys(provider);
  const target = keys.length > 0 ? `test-vault key ${keys.join(' or ')}` : 'its test-vault key';
  return `replace ${target} (Settings of an isolated instance started with --edit-test-vault, `
    + 'or pnpm test-vault setup --source <file> --replace)';
};

/** The reason a live test could not exercise its provider, or `null` for a real failure. */
export const liveUnavailableReason = (provider: string, error: unknown): string | null => {
  if (isMissingApiKeyError(error)) return error.message;
  if (isVaultError(error)) return null;
  const refusal = classifyProviderAccessError(error);
  if (!refusal) return null;
  const reason = `provider refused ${provider}: ${refusal}`;
  return KEY_REPLACING_REFUSALS.has(refusal) ? `${reason}; ${testVaultReplaceHint(provider)}` : reason;
};

const reportUnavailable = (
  context: TestContext,
  reason: string,
  strict: boolean,
  cause?: unknown,
): never => {
  console.warn(`[live provider skip] ${reason}`);
  if (strict) throw new Error(`LIVE_PROVIDER_UNAVAILABLE: ${reason}`, { cause });
  return context.skip(reason);
};

/**
 * Live tests for one provider. They run only with the gate; keys come from
 * the test vault that `AUTOBYTEUS_TEST_VAULT` selects (the test setup installs
 * it as the default key source).
 */
export const liveProviderTest = (
  provider: string,
  env: NodeJS.ProcessEnv = process.env,
): LiveProviderTest => {
  const enabled = env[LIVE_PROVIDER_TESTS_GATE] === '1';
  const strict = env[LIVE_STRICT_GATE] === '1';
  const selected = Boolean(env[TEST_VAULT_SETTING_NAME]?.trim());
  return Object.freeze({
    enabled,
    describe: enabled ? describe : describe.skip,
    it: (name: string, body: LiveTestBody, timeout?: number) => {
      (enabled ? it : it.skip)(name, async (context) => {
        if (!selected) {
          reportUnavailable(
            context,
            `no test vault selected for ${provider}: set ${TEST_VAULT_SETTING_NAME} (TESTING.md#test-vault)`,
            strict,
          );
        }
        try {
          await body(context);
        } catch (error) {
          const reason = liveUnavailableReason(provider, error);
          if (!reason) throw error;
          reportUnavailable(context, reason, strict, error);
        }
      }, timeout);
    },
  });
};
