import { describe, expect, it } from 'vitest';
import { MissingApiKeyError } from 'autobyteus-ts';
import { LOCAL_IMPORT_CREDENTIAL_ALIAS_NAMES } from '../../../../src/secret-management/provisioning/local-import-credential-alias-registry.js';
import { TEST_VAULT_SETTING_NAME } from 'autobyteus-ts/secrets/test-vault-setting.js';
import {
  captureTestVaultSelection,
  capturedTestVaultSetting,
  isCredentialEnvironmentName,
  liveUnavailableReason,
  stripCredentialEnvironment,
} from '../../../../../test-support/test-vault/test-vault.js';

const REPLACE_STEPS = '(Settings of an isolated instance started with --edit-test-vault, '
  + 'or pnpm test-vault setup --source <file> --replace)';

describe('test-vault test policy', () => {
  it('treats every importer credential alias as a credential variable', () => {
    for (const alias of LOCAL_IMPORT_CREDENTIAL_ALIAS_NAMES) expect(isCredentialEnvironmentName(alias)).toBe(true);
    expect(isCredentialEnvironmentName('RUN_DEEPSEEK_E2E')).toBe(false);
    expect(isCredentialEnvironmentName(TEST_VAULT_SETTING_NAME)).toBe(false);
  });

  it('deletes inherited credential variables and reports only their names', () => {
    const env: NodeJS.ProcessEnv = {
      PATH: '/bin',
      OPENAI_API_KEY: 'synthetic-openai',
      DEEPSEEK_API_KEY: 'synthetic-deepseek',
      ZHIPU_API_KEY: 'synthetic-unrecognized-alias',
      RUN_LIVE_PROVIDER_TESTS: '1',
    };
    expect(stripCredentialEnvironment(env)).toEqual(['DEEPSEEK_API_KEY', 'OPENAI_API_KEY', 'ZHIPU_API_KEY']);
    expect(env).toEqual({ PATH: '/bin', RUN_LIVE_PROVIDER_TESTS: '1' });
  });

  it('moves the selector out of the environment and keeps it for live opt-ins only', () => {
    const env: NodeJS.ProcessEnv = { [TEST_VAULT_SETTING_NAME]: ' /srv/vault ' };
    captureTestVaultSelection(env);
    expect(env).toEqual({});
    expect(capturedTestVaultSetting()).toBe('/srv/vault');
    // A later file in the same worker process no longer sees the variable; the capture stays.
    captureTestVaultSelection({});
    expect(capturedTestVaultSetting()).toBe('/srv/vault');
    captureTestVaultSelection({ [TEST_VAULT_SETTING_NAME]: '' });
    expect(capturedTestVaultSetting()).toBeUndefined();
  });

  it('reports a missing key or a classified refusal as a reason, and nothing else', () => {
    expect(liveUnavailableReason('DeepSeek', new MissingApiKeyError('DEEPSEEK')))
      .toContain('API key not provided for DEEPSEEK');
    expect(liveUnavailableReason('DeepSeek', new Error('429 Too Many Requests')))
      .toBe('provider refused DeepSeek: rate_limited');
    expect(liveUnavailableReason('GLM', new Error('身份验证失败')))
      .toBe(`provider refused GLM: invalid_or_missing_credentials; replace test-vault key provider.glm.api-key ${REPLACE_STEPS}`);
    expect(liveUnavailableReason('DeepSeek', new Error('expected 2 to be 3'))).toBeNull();
  });

  // autobyteus-779 REQ-004 (AC-004): a refusal a new key fixes names the key and both ways to replace it.
  it('names the test-vault key and the replace steps for credential and credit refusals only', () => {
    expect(liveUnavailableReason('OpenAI', new Error('401 Incorrect API key provided')))
      .toBe(`provider refused OpenAI: invalid_or_missing_credentials; replace test-vault key provider.openai.api-key ${REPLACE_STEPS}`);
    expect(liveUnavailableReason('DeepSeek', new Error('402 Insufficient Balance')))
      .toBe(`provider refused DeepSeek: quota_or_billing_blocked; replace test-vault key provider.deepseek.api-key ${REPLACE_STEPS}`);
    expect(liveUnavailableReason('Gemini', new Error('Quota exceeded for metric')))
      .toBe('provider refused Gemini: quota_or_billing_blocked; replace test-vault key '
        + `provider.google.ai-studio.api-key or provider.google.vertex-express.api-key ${REPLACE_STEPS}`);
    expect(liveUnavailableReason('NotAProvider', new Error('401 Unauthorized')))
      .toBe(`provider refused NotAProvider: invalid_or_missing_credentials; replace its test-vault key ${REPLACE_STEPS}`);
    // Nothing to replace for a rate limit or a model the account cannot use.
    expect(liveUnavailableReason('DeepSeek', new Error('429 Too Many Requests'))).toBe('provider refused DeepSeek: rate_limited');
    expect(liveUnavailableReason('OpenAI', new Error('403 Forbidden')))
      .toBe('provider refused OpenAI: model_not_available_or_access_blocked');
  });

  it('names a key for every provider the live tests use', () => {
    for (const provider of ['OpenAI', 'Anthropic', 'Mistral', 'DeepSeek', 'Grok', 'Kimi', 'Qwen', 'GLM', 'MiniMax', 'LMStudio']) {
      expect(liveUnavailableReason(provider, new Error('401')), provider).toMatch(/; replace test-vault key provider\.[a-z]+\.api-key \(/);
    }
  });
});
