import 'reflect-metadata';
import fs from 'node:fs';
import { promises as fsPromises } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { addKey, vaultRequest } from '../helpers/key-vault.js';
import type { KeyringSummary } from 'autobyteus-ts/secrets/shared-vault-messages.js';
import { spawn } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { appConfigProvider } from '../../../src/config/app-config-provider.js';
import { resetSecretVaultRuntimeForTests } from '../../../src/secret-management/secret-vault-runtime.js';
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  testRuntimeDatabase,
  startBuiltTestServer,
  testRuntimeRoot,
} from '../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';

type RunningTestServer = Awaited<ReturnType<typeof startBuiltTestServer>>;

type GraphqlPayload<T> = {
  data?: T | null;
  errors?: Array<{
    message: string;
    extensions?: Record<string, unknown>;
  }>;
};

type CatalogModel = {
  modelIdentifier: string;
  value: string;
  providerId: string;
  maxContextTokens: number | null;
};

type CatalogProvider = {
  ownerProvider: { id: string; name: string };
  llmModels: CatalogModel[];
};

const serverEnvironment = {
  OLLAMA_HOSTS: ' ',
  LMSTUDIO_HOSTS: ' ',
};

const catalogQuery = `
  query QwenLifecycleCatalog {
    providerModelCatalogSnapshots(runtimeKind: "autobyteus") {
      ownerProvider { id name }
      llmModels {
        modelIdentifier
        value
        providerId
        maxContextTokens
      }
    }
  }
`;

const postGraphql = async <T>(
  serverUrl: string,
  query: string,
  variables: Record<string, unknown> = {},
): Promise<GraphqlPayload<T>> => {
  const response = await fetch(`${serverUrl}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  expect(response.ok).toBe(true);
  return await response.json() as GraphqlPayload<T>;
};

const requireData = <T>(payload: GraphqlPayload<T>): T => {
  expect(payload.errors).toBeUndefined();
  expect(payload.data).toBeTruthy();
  return payload.data!;
};

const route = '/keyrings/provider.qwen.api-key/organizations';
const readQwen = async (url: string) => (await vaultRequest<{ keyrings: KeyringSummary[] }>(url, ''))
  .keyrings.find(item => item.id === 'provider.qwen.api-key');

const readOwnedFiles = async (root: string): Promise<Buffer[]> => {
  const values: Buffer[] = [];
  const visit = async (candidate: string): Promise<void> => {
    const stat = await fsPromises.lstat(candidate);
    if (stat.isSymbolicLink()) return;
    if (stat.isDirectory()) {
      for (const entry of await fsPromises.readdir(candidate)) {
        await visit(path.join(candidate, entry));
      }
      return;
    }
    if (stat.isFile()) values.push(await fsPromises.readFile(candidate));
  };
  if (fs.existsSync(root)) await visit(root);
  return values;
};

const exerciseQwenRoutesInFreshProcess = async (input: {
  runtimeRoot: string;
}): Promise<string> => {
  const script = `
    const runtimeRoot = process.argv[1];
    const values = JSON.parse(process.argv[2]);
    const { appConfigProvider } = await import('./dist/config/app-config-provider.js');
    const { getSecretVaultRuntime } = await import('./dist/secret-management/secret-vault-runtime.js');
    const { createLlmProviderApiKeyResolver } = await import('./dist/secret-management/resolution/runtime-provider-api-key-resolvers.js');
    const { QwenLLM } = await import('autobyteus-ts/llm/api/qwen-llm.js');
    const { LLMModel } = await import('autobyteus-ts/llm/models.js');
    const { LLMProvider } = await import('autobyteus-ts/llm/providers.js');
    const { LLMUserMessage } = await import('autobyteus-ts/llm/user-message.js');
    const { LLMConfig } = await import('autobyteus-ts/llm/utils/llm-config.js');

    const config = appConfigProvider.initialize({ appDataDir: runtimeRoot });
    config.initialize();
    await getSecretVaultRuntime().initialize({ kind: 'application', location: config.getOperationalDatabaseLocation() });
    try {
      for (const value of values) {
        const llm = new QwenLLM(new LLMModel({
          name: value,
          value,
          canonicalName: value,
          provider: LLMProvider.QWEN,
        }), new LLMConfig(), createLlmProviderApiKeyResolver());
        try {
          const response = await llm._sendUserMessageToLLM(
            new LLMUserMessage({ content: 'route check' }),
            {},
          );
          if (response.content !== 'ok:' + value) throw new Error('QWEN_ROUTE_RESPONSE_MISMATCH');
        } finally {
          await llm.cleanup();
        }
      }
      process.stdout.write('\\nQWEN_ROUTE_PROBE_OK\\n');
    } finally {
      await getSecretVaultRuntime().close();
      appConfigProvider.resetForTests();
    }
  `;

  const child = spawn(process.execPath, [
    '--input-type=module',
    '--eval',
    script,
    input.runtimeRoot,
    JSON.stringify(['qwen3.8-max', 'deepseek-v4-pro', 'glm-5.2']),
  ], {
    cwd: process.cwd(),
    env: createSanitizedTestEnvironment({
      APP_ENV: 'test',
      // repository_prisma's own input in this in-process script: the runtime's database, which its config derives too.
      DATABASE_URL: testRuntimeDatabase(input.runtimeRoot).databaseUrl,
      AUTOBYTEUS_SERVER_HOST: 'http://127.0.0.1:1',
      ...serverEnvironment,
    }),
    stdio: 'pipe',
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk.toString('utf8'); });
  child.stderr.on('data', (chunk) => { output += chunk.toString('utf8'); });
  const exitCode = await new Promise<number | null>((resolve) => child.once('close', resolve));
  if (exitCode !== 0 || !output.includes('QWEN_ROUTE_PROBE_OK')) {
    throw new Error(`QWEN_ROUTE_PROBE_FAILED:${exitCode}\n${output}`);
  }
  return output;
};

const runningServers = new Set<RunningTestServer>();
const ownedTargets: Array<{
  runtimeRoot: string;
  database: ReturnType<typeof testRuntimeDatabase>;
}> = [];
const ownedHttpServers = new Set<http.Server>();

afterEach(async () => {
  for (const server of runningServers) {
    if (server.child.exitCode === null) server.child.kill('SIGKILL');
  }
  runningServers.clear();
  for (const server of ownedHttpServers) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  ownedHttpServers.clear();
  await resetSecretVaultRuntimeForTests();
  appConfigProvider.resetForTests();
  for (const target of ownedTargets.splice(0)) {
    await removeOwnedTestRuntime(target.runtimeRoot);
  }
});

describe('Qwen Key Vault and GraphQL catalog E2E', () => {
  it('commits one probed pair durably, rejects invalid pairs atomically, restarts, and routes every exact Qwen model', async () => {
    const suffix = `${process.pid}-${Date.now()}-${randomUUID()}`;
    const runtimeRoot = path.join(testRuntimeRoot, `qwen-configuration-${suffix}`);
    const database = testRuntimeDatabase(runtimeRoot);
    ownedTargets.push({ runtimeRoot, database });

    const durableKey = `qwen-e2e-${randomUUID()}`;
    const badProbeKey = `qwen-e2e-${randomUUID()}`;
    const providerPrivateMarker = `provider-private-${randomUUID()}`;
    const allSensitiveValues = [
      durableKey,
      badProbeKey,
      providerPrivateMarker,
    ];

    const probeAuthorizations: string[] = [];
    const chatRequests: Array<{ authorization: string; model: string; path: string }> = [];
    const provider = http.createServer(async (request, response) => {
      const authorization = String(request.headers.authorization ?? '');
      const requestUrl = new URL(request.url ?? '/', 'http://127.0.0.1');
      if (request.method === 'GET' && requestUrl.pathname === '/compatible-mode/v1/models') {
        probeAuthorizations.push(authorization);
        if (authorization === `Bearer ${badProbeKey}`) {
          response.writeHead(401, { 'content-type': 'application/json' });
          response.end(JSON.stringify({ error: { message: providerPrivateMarker } }));
          return;
        }
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({
          data: [
            { id: 'qwen3.8-max' },
            { id: 'deepseek-v4-pro' },
            { id: 'glm-5.2' },
          ],
        }));
        return;
      }

      if (request.method === 'POST' && requestUrl.pathname === '/compatible-mode/v1/chat/completions') {
        let body = '';
        for await (const chunk of request) body += chunk.toString('utf8');
        const parsed = JSON.parse(body) as { model: string };
        chatRequests.push({ authorization, model: parsed.model, path: requestUrl.pathname });
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({
          id: `chatcmpl-${randomUUID()}`,
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: parsed.model,
          choices: [{
            index: 0,
            message: { role: 'assistant', content: `ok:${parsed.model}` },
            finish_reason: 'stop',
          }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }));
        return;
      }

      response.writeHead(404, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ error: 'not found' }));
    });
    ownedHttpServers.add(provider);
    await new Promise<void>((resolve, reject) => {
      provider.once('error', reject);
      provider.listen(0, '127.0.0.1', () => resolve());
    });
    const address = provider.address();
    if (!address || typeof address === 'string') throw new Error('QWEN_E2E_PROVIDER_ADDRESS_MISSING');
    const qwenBaseUrl = `http://127.0.0.1:${address.port}/compatible-mode/v1`;

    try {
      const firstServer = await startBuiltTestServer({
        runtimeRoot,
        environment: serverEnvironment,
      });
      runningServers.add(firstServer);

      const url = firstServer.serverUrl;
      const refused = await vaultRequest(url, route, 'POST', { label: 'Work', value: badProbeKey, baseUrl: qwenBaseUrl }, 422);
      expect(refused).toMatchObject({ code: 'QWEN_KEY_REFUSED' });
      expect(await readQwen(url)).toBeUndefined();
      const saved = await addKey(url, 'provider.qwen.api-key', durableKey, 'Work', { baseUrl: qwenBaseUrl });
      expect(saved.organizations).toMatchObject([{ label: 'Work', key: { baseUrl: qwenBaseUrl } }]);
      const edit = route + '/' + saved.inUse;
      const rejected = await vaultRequest(url, edit, 'PATCH', { value: badProbeKey }, 422);
      expect(rejected).toMatchObject({ code: 'QWEN_KEY_REFUSED' });
      expect(await readQwen(url)).toEqual(saved);
      const renamed = await vaultRequest<KeyringSummary>(url, edit, 'PATCH', { label: 'Office' });
      expect(renamed.organizations[0]).toEqual({ ...saved.organizations[0], label: 'Office' });
      expect(probeAuthorizations.map(auth => auth === 'Bearer ' + durableKey ? 'good' :
        auth === 'Bearer ' + badProbeKey ? 'bad' : 'unknown')).toEqual(['bad', 'good', 'bad']);
      for (const marker of allSensitiveValues) {
        expect(JSON.stringify([refused, saved, rejected, renamed]).includes(marker)).toBe(false);
      }
      expect(await fsPromises.readFile(firstServer.runtimeEnvironmentPath, 'utf8')).not.toMatch(/^QWEN_BASE_URL=/m);
      const firstServerOutput = firstServer.output();
      await firstServer.stop();
      runningServers.delete(firstServer);

      const secondServer = await startBuiltTestServer({
        runtimeRoot,
        environment: serverEnvironment,
      });
      runningServers.add(secondServer);
      expect(await readQwen(secondServer.serverUrl)).toEqual(renamed);
      const restartedCatalog = requireData(await postGraphql<{
        providerModelCatalogSnapshots: CatalogProvider[];
      }>(secondServer.serverUrl, catalogQuery)).providerModelCatalogSnapshots;
      expect(restartedCatalog.find(({ ownerProvider: candidate }) => candidate.id === 'QWEN')?.llmModels)
        .toEqual(expect.arrayContaining([
          expect.objectContaining({ modelIdentifier: 'qwen3.8-max', value: 'qwen3.8-max' }),
          expect.objectContaining({ modelIdentifier: 'qwen:deepseek-v4-pro', value: 'deepseek-v4-pro' }),
          expect.objectContaining({ modelIdentifier: 'qwen:glm-5.2', value: 'glm-5.2' }),
        ]));

      const serverOutput = secondServer.output();
      await secondServer.stop();
      runningServers.delete(secondServer);

      const routeProbeOutput = await exerciseQwenRoutesInFreshProcess({
        runtimeRoot,
      });
      expect(chatRequests).toEqual([
        { authorization: `Bearer ${durableKey}`, model: 'qwen3.8-max', path: '/compatible-mode/v1/chat/completions' },
        { authorization: `Bearer ${durableKey}`, model: 'deepseek-v4-pro', path: '/compatible-mode/v1/chat/completions' },
        { authorization: `Bearer ${durableKey}`, model: 'glm-5.2', path: '/compatible-mode/v1/chat/completions' },
      ]);
      const ownedFileContents = [
        ...(await readOwnedFiles(runtimeRoot)),
        ...(await readOwnedFiles(path.dirname(database.databasePath))),
        Buffer.from(firstServerOutput),
        Buffer.from(serverOutput),
        Buffer.from(routeProbeOutput),
      ];
      for (const content of ownedFileContents) {
        for (const sensitive of allSensitiveValues) {
          expect(content.includes(Buffer.from(sensitive))).toBe(false);
        }
      }
    } finally {
      await resetSecretVaultRuntimeForTests();
      appConfigProvider.resetForTests();
    }
  }, 240_000);
});
