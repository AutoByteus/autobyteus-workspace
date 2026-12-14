import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createSanitizedTestEnvironment,
  materializeTestRuntime,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  serverRoot,
  startBuiltTestServer,
  testRuntimeRoot,
} from '../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';
import { TEST_VAULT_SETTING_NAME } from 'autobyteus-ts/secrets/test-vault-setting.js';
import type { SecretConsumerIdentity } from '../../../../src/secret-management/domain/secret-id.js';
import { openReadOnlyTestVault } from '../../../../src/secret-management/test-vault/read-only-test-vault.js';

/*
 * An editable test instance's server (autobyteus-779, REQ-003, AC-003, SR-009).
 *
 * The isolated launcher (`pnpm isolated-app start --edit-test-vault`) puts AUTOBYTEUS_EDIT_TEST_VAULT=true in the
 * embedded server's launch environment. These cases start the built server (`dist/app.js`) the same way, on a
 * throwaway test vault made by the real `test-vault setup` CLI from a synthetic secrets file, and check:
 * - TVE-01 provider-key saves (a new key and a replaced one) land in the vault: the CLI's status and a separate
 *   read-only reader see them, and a read-only built test server started meanwhile reads them and refuses a save;
 * - TVE-02 a web-search key saves too;
 * - TVE-03 an MCP secret stays refused (`SECRET_VAULT_READ_ONLY`) and the vault is unchanged;
 * - TVE-04 deleting a custom provider removes its key from the shared vault;
 * - TVE-05 an invalid edit value, or the setting without a selector, stops startup;
 * - TVE-06 (DI-001) a data-folder `.env` line written through Settings never turns editing on, and does not stop a
 *   node without a selector from starting.
 * No synthetic value may appear in any server or CLI output.
 *
 * Only this file sets the edit setting, explicitly, for servers it starts itself; no shared harness does.
 * Prerequisite: a built server (`pnpm -C autobyteus-server-ts build`). Run under `env -i` (TESTING.md).
 */

type RunningTestServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type GraphqlResult = { data?: Record<string, any>; errors?: Array<{ message: string }> };

const EDIT_SETTING = 'AUTOBYTEUS_EDIT_TEST_VAULT';
const SEEDED_OPENAI = 'synthetic-779-seeded-openai-value';
const REPLACED_OPENAI = 'synthetic-779-replaced-openai-value';
const NEW_DEEPSEEK = 'synthetic-779-new-deepseek-value';
const SERPER_KEY = 'synthetic-779-serper-value';
const CUSTOM_PROVIDER_KEY = 'synthetic-779-custom-provider-value';
const MCP_TOKEN = 'synthetic-779-mcp-token-value';
const READ_ONLY_ATTEMPT = 'synthetic-779-read-only-attempt-value';
const SYNTHETIC_VALUES = [
  SEEDED_OPENAI, REPLACED_OPENAI, NEW_DEEPSEEK, SERPER_KEY, CUSTOM_PROVIDER_KEY, MCP_TOKEN, READ_ONLY_ATTEMPT,
];

const cli = path.join(serverRoot, 'dist', 'secret-management', 'cli', 'test-vault-cli.js');
const builtServerEntry = path.join(serverRoot, 'dist', 'app.js');
const llm = (providerId: string): SecretConsumerIdentity => ({ kind: 'llm', providerId, credentialSlot: 'apiKey' });

const graphql = async (server: RunningTestServer, query: string, variables: Record<string, unknown> = {}) => {
  const response = await fetch(`${server.serverUrl}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return await response.json() as GraphqlResult;
};

const errorText = (result: GraphqlResult): string => (result.errors ?? []).map((error) => error.message).join('\n');

const saveProviderKey = (server: RunningTestServer, providerId: string, apiKey: string) => graphql(server, `
  mutation Save($providerId: String!, $apiKey: String!) {
    saveProviderApiKey(providerId: $providerId, apiKey: $apiKey) { apiKeyConfigured }
  }
`, { providerId, apiKey });

const providerConfigured = async (server: RunningTestServer, providerId: string): Promise<boolean> => {
  const result = await graphql(server, `
    query { providerCredentialSettings(runtimeKind: "autobyteus") { provider { id } apiKeyConfigured } }
  `);
  expect(result.errors).toBeUndefined();
  return result.data!.providerCredentialSettings
    .find((setting: { provider: { id: string } }) => setting.provider.id === providerId).apiKeyConfigured;
};

/** A minimal OpenAI-compatible endpoint: the custom-provider probe lists its models. */
const startFakeOpenAiCompatibleEndpoint = async () => {
  const server = http.createServer((request, response) => {
    if (request.url?.endsWith('/models')) {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ object: 'list', data: [{ id: 'fake-779-model', object: 'model' }] }));
      return;
    }
    response.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('fake endpoint has no port');
  return {
    baseUrl: `http://127.0.0.1:${address.port}/v1`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
};

/** Starts `dist/app.js` with `environment` and waits for it to exit (startup refusals). */
const runServerExpectingExit = async (runtimeRoot: string, environment: Record<string, string>) => {
  const port = await reserveLoopbackPort();
  const runtime = materializeTestRuntime({ runtimeRoot, serverUrlOverride: `http://127.0.0.1:${port}` });
  const child = spawn(process.execPath, [
    builtServerEntry, '--host', '127.0.0.1', '--port', String(port), '--data-dir', runtime.runtimeRoot,
  ], {
    cwd: serverRoot,
    env: createSanitizedTestEnvironment(environment),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk.toString('utf8'); });
  child.stderr.on('data', (chunk) => { output += chunk.toString('utf8'); });
  const killTimer = setTimeout(() => child.kill('SIGKILL'), 120_000);
  const exitCode = await new Promise<number | null>((resolve) => child.once('close', resolve));
  clearTimeout(killTimer);
  return { exitCode, output, port };
};

describe('editable test vault E2E (autobyteus-779)', () => {
  let root: string;
  let vaultDirectory: string;
  let vaultFiles: string[];
  const outputs: string[] = [];
  const owned: string[] = [];

  const ownedRuntime = (label: string): string => {
    const runtimeRoot = path.join(
      testRuntimeRoot,
      `test-vault-edit-${label}-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    );
    owned.push(runtimeRoot);
    return runtimeRoot;
  };

  const vaultCli = (command: 'status') => {
    const run = spawnSync(process.execPath, [cli, command], {
      cwd: serverRoot,
      env: createSanitizedTestEnvironment({ [TEST_VAULT_SETTING_NAME]: vaultDirectory }),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    outputs.push(`${run.stdout}${run.stderr}`);
    expect(run.status, run.stderr).toBe(0);
    return run.stdout.split('\n');
  };

  /** Reads the vault through the normal read-only reader of another process's server code. */
  const withReader = async <T>(read: (vault: Awaited<ReturnType<typeof openReadOnlyTestVault>>) => Promise<T>) => {
    const vault = await openReadOnlyTestVault(vaultDirectory);
    try {
      return await read(vault);
    } finally {
      vault.close();
    }
  };

  /** Compares in memory only; the value is never printed. */
  const resolvesTo = (consumer: SecretConsumerIdentity, expected: string) => withReader(async (vault) =>
    (await vault.service.resolveForUse(consumer)).revealToTrustedConsumer() === expected);

  const startServer = async (label: string, options: { edit?: string; runtimeRoot?: string; selector?: boolean }) => {
    const server = await startBuiltTestServer({
      runtimeRoot: options.runtimeRoot ?? ownedRuntime(label),
      testVaultSetting: options.selector === false ? undefined : vaultDirectory,
      environment: options.edit === undefined ? {} : { [EDIT_SETTING]: options.edit },
    });
    return server;
  };

  const stopServer = async (server: RunningTestServer) => {
    await server.stop();
    outputs.push(server.output());
  };

  const digest = (): string[] => vaultFiles.map((file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex'));

  beforeAll(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'test-vault-edit-e2e-')));
    vaultDirectory = path.join(root, 'vault');
    const source = path.join(root, 'secrets.env');
    fs.writeFileSync(source, `OPENAI_API_KEY=${SEEDED_OPENAI}\n`, { mode: 0o600 });
    const setup = spawnSync(process.execPath, [cli, 'setup', '--source', source], {
      cwd: serverRoot,
      env: createSanitizedTestEnvironment({ [TEST_VAULT_SETTING_NAME]: vaultDirectory }),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    outputs.push(`${setup.stdout}${setup.stderr}`);
    expect(setup.status, setup.stderr).toBe(0);
    vaultFiles = [path.join(vaultDirectory, 'test-vault.db'), path.join(vaultDirectory, 'test-vault.db.secret.key')];
  }, 180_000);

  afterAll(async () => {
    for (const runtimeRoot of owned) await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(root, { recursive: true, force: true });
    const leaked = SYNTHETIC_VALUES.filter((value) => outputs.some((output) => output.includes(value)));
    expect(leaked, 'a synthetic secret value appeared in a server or CLI output').toEqual([]);
  });

  it('TVE-01 saves new and replaced provider keys into the vault; a read-only test server reads them and refuses a save', async () => {
    const editable = await startServer('editable', { edit: 'true' });
    try {
      expect(editable.output()).toContain(`Secret vault: test vault ${vaultDirectory} (editable: provider keys)`);
      expect(await providerConfigured(editable, 'DEEPSEEK')).toBe(false);

      const added = await saveProviderKey(editable, 'DEEPSEEK', NEW_DEEPSEEK);
      expect(added.errors).toBeUndefined();
      expect(added.data?.saveProviderApiKey.apiKeyConfigured).toBe(true);
      const replaced = await saveProviderKey(editable, 'OPENAI', REPLACED_OPENAI);
      expect(replaced.errors).toBeUndefined();
      expect(await providerConfigured(editable, 'DEEPSEEK')).toBe(true);

      const status = vaultCli('status');
      expect(status).toContain('CONFIGURED provider.deepseek.api-key');
      expect(status).toContain('CONFIGURED provider.openai.api-key');
      expect(await resolvesTo(llm('DEEPSEEK'), NEW_DEEPSEEK)).toBe(true);
      expect(await resolvesTo(llm('OPENAI'), REPLACED_OPENAI)).toBe(true);

      // An automated test server started on the same vault while the editable server still runs.
      const readOnly = await startServer('read-only-beside-editable', {});
      try {
        expect(readOnly.output()).toContain(`Secret vault: test vault ${vaultDirectory} (read-only)`);
        expect(await providerConfigured(readOnly, 'DEEPSEEK')).toBe(true);
        const refused = await saveProviderKey(readOnly, 'DEEPSEEK', READ_ONLY_ATTEMPT);
        expect(errorText(refused)).toContain('SECRET_VAULT_READ_ONLY');
      } finally {
        await stopServer(readOnly);
      }
      expect(await resolvesTo(llm('DEEPSEEK'), NEW_DEEPSEEK)).toBe(true);
    } finally {
      await stopServer(editable);
    }
    expect(fs.readdirSync(vaultDirectory).sort()).toEqual(['test-vault.db', 'test-vault.db.secret.key']);
  }, 300_000);

  it('TVE-02 saves a web-search provider key into the vault', async () => {
    const editable = await startServer('search', { edit: 'true' });
    try {
      const result = await graphql(editable, `
        mutation Search($key: String) { setSearchConfig(provider: "serper", serperApiKey: $key) }
      `, { key: SERPER_KEY });
      expect(result.errors).toBeUndefined();
      expect(String(result.data?.setSearchConfig)).not.toMatch(/error/i);
    } finally {
      await stopServer(editable);
    }
    expect(await resolvesTo({ kind: 'search', providerId: 'serper', credentialSlot: 'apiKey' }, SERPER_KEY)).toBe(true);
  }, 180_000);

  it('TVE-03 refuses an MCP secret with SECRET_VAULT_READ_ONLY and leaves the vault unchanged', async () => {
    const before = digest();
    const editable = await startServer('mcp', { edit: 'true' });
    try {
      const result = await graphql(editable, `
        mutation Mcp($input: McpServerInput!) {
          configureMcpServer(input: $input) { savedConfig { __typename } }
        }
      `, {
        input: {
          serverId: 'tve-03-mcp',
          transportType: 'STREAMABLE_HTTP',
          enabled: false,
          streamableHttpConfig: { url: 'http://127.0.0.1:9/mcp', token: { value: MCP_TOKEN } },
        },
      });
      expect(errorText(result)).toContain('SECRET_VAULT_READ_ONLY');
    } finally {
      await stopServer(editable);
    }
    expect(digest()).toEqual(before);
  }, 180_000);

  it('TVE-04 deleting a custom provider removes its key from the shared vault', async () => {
    const endpoint = await startFakeOpenAiCompatibleEndpoint();
    const editable = await startServer('custom-provider', { edit: 'true' });
    try {
      const created = await graphql(editable, `
        mutation Create($input: CustomProviderInputObject!) {
          createCustomProvider(input: $input) { provider { id } apiKeyConfigured }
        }
      `, { input: { name: 'Fake 779', baseUrl: endpoint.baseUrl, apiKey: CUSTOM_PROVIDER_KEY } });
      expect(created.errors).toBeUndefined();
      const providerId = created.data!.createCustomProvider.provider.id as string;
      expect(await resolvesTo(llm(providerId), CUSTOM_PROVIDER_KEY)).toBe(true);

      const deleted = await graphql(editable, `
        mutation Delete($providerId: String!) { deleteCustomProvider(providerId: $providerId) { deleted } }
      `, { providerId });
      expect(deleted.errors).toBeUndefined();
      expect(deleted.data?.deleteCustomProvider.deleted).toBe(true);
      expect(await withReader(async (vault) => await vault.service.getStatusForConsumer(llm(providerId))))
        .not.toBe('CONFIGURED');
    } finally {
      await stopServer(editable);
      await endpoint.close();
    }
  }, 180_000);

  it('TVE-05 an invalid edit value, or the edit setting without a selector, stops startup', async () => {
    const invalid = await runServerExpectingExit(ownedRuntime('invalid'), {
      [TEST_VAULT_SETTING_NAME]: vaultDirectory,
      [EDIT_SETTING]: 'yes',
    });
    outputs.push(invalid.output);
    expect(invalid.exitCode).not.toBe(0);
    expect(invalid.output).toContain('SECRET_VAULT_INITIALIZATION_FAILED');
    expect(invalid.output).toContain('TEST_VAULT_EDIT_SETTING_INVALID');
    expect(invalid.output).not.toContain(`Server listening on 127.0.0.1:${invalid.port}`);

    const withoutSelector = await runServerExpectingExit(ownedRuntime('no-selector'), { [EDIT_SETTING]: 'true' });
    outputs.push(withoutSelector.output);
    expect(withoutSelector.exitCode).not.toBe(0);
    expect(withoutSelector.output).toContain('SECRET_VAULT_INITIALIZATION_FAILED');
    expect(withoutSelector.output).toContain('TEST_VAULT_EDIT_WITHOUT_SELECTOR');
    expect(withoutSelector.output).not.toContain(`Server listening on 127.0.0.1:${withoutSelector.port}`);
  }, 300_000);

  it('TVE-06 (DI-001) a Settings-written .env line never makes a node editable and does not stop a node without a selector', async () => {
    const runtimeRoot = ownedRuntime('dotenv');
    const first = await startServer('dotenv', { runtimeRoot });
    try {
      expect(first.output()).toContain(`Secret vault: test vault ${vaultDirectory} (read-only)`);
      const written = await graphql(first, `
        mutation Set($key: String!, $value: String!) { updateServerSetting(key: $key, value: $value) }
      `, { key: EDIT_SETTING, value: 'true' });
      expect(written.errors).toBeUndefined();
    } finally {
      await stopServer(first);
    }
    expect(fs.readFileSync(path.join(runtimeRoot, '.env'), 'utf8')).toMatch(new RegExp(`^${EDIT_SETTING}=.*true`, 'm'));

    const before = digest();
    const restarted = await startServer('dotenv', { runtimeRoot });
    try {
      expect(restarted.output()).toContain(`Secret vault: test vault ${vaultDirectory} (read-only)`);
      const refused = await saveProviderKey(restarted, 'DEEPSEEK', READ_ONLY_ATTEMPT);
      expect(errorText(refused)).toContain('SECRET_VAULT_READ_ONLY');
    } finally {
      await stopServer(restarted);
    }
    expect(digest()).toEqual(before);

    const withoutSelector = await startServer('dotenv', { runtimeRoot, selector: false });
    try {
      expect(withoutSelector.output()).toContain('Secret vault: application database');
    } finally {
      await stopServer(withoutSelector);
    }
  }, 300_000);
});
