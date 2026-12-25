import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createApplicationClient,
  createApplicationBackendMountTransport,
} from '../dist/index.js';
import { applicationPageRequiredExtensionsUrl } from '../dist/application-page-base-urls.js';

const ENGINE = { id: 'computer-engine', name: 'Computer Engine', nameTranslations: { 'zh-CN': '电脑引擎' }, state: 'off' };
const PLAIN = { id: 'voice-input', name: 'voice-input', nameTranslations: null, state: 'ready' };
const response = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });

const STUDIO = {
  backendBaseUrl: 'http://node/rest/application-pages/app/tok/backend',
  backendNotificationsUrl: null,
  backendWebSocketBaseUrl: 'ws://node/ws/application-pages/app/tok/backend/routes',
  agentCommunicationWebSocketBaseUrl: 'ws://node/ws/application-pages/app/tok/agent-communication',
};

const clientFor = (urls, fetchImpl) => {
  const calls = [];
  const transport = createApplicationBackendMountTransport({
    ...urls,
    fetchImpl: async (input, init) => { calls.push({ input, method: init?.method }); return fetchImpl(input, init); },
  });
  return { client: createApplicationClient({ applicationId: 'app', transport }), calls };
};

const unreadable = (promise) => assert.rejects(promise, { name: 'Error', message: 'The required extensions could not be read.' });

test('the required extensions route lives under the page base in Studio and on a standalone host', () => {
  assert.equal(applicationPageRequiredExtensionsUrl(STUDIO.backendBaseUrl), 'http://node/rest/application-pages/app/tok/required-extensions');
  assert.equal(applicationPageRequiredExtensionsUrl('http://127.0.0.1:4100/_autobyteus/backend/'), 'http://127.0.0.1:4100/_autobyteus/required-extensions');
  assert.equal(applicationPageRequiredExtensionsUrl('/rest/application-pages/app/tok/backend'), '/rest/application-pages/app/tok/required-extensions');
});

test('requiredExtensions.list asks the page route and returns the extensions in order', async () => {
  const { client, calls } = clientFor(STUDIO, async () => response(200, { requiredExtensions: [ENGINE, PLAIN] }));
  assert.deepEqual(await client.requiredExtensions.list(), [ENGINE, PLAIN]);
  assert.deepEqual(calls, [{ input: 'http://node/rest/application-pages/app/tok/required-extensions', method: 'GET' }]);
});

test('an application that declares none gets an empty list', async () => {
  const { client } = clientFor(STUDIO, async () => response(200, { requiredExtensions: [] }));
  assert.deepEqual(await client.requiredExtensions.list(), []);
});

test('a network failure, a refusal or a body out of contract rejects, never an empty list', async () => {
  const answers = [
    async () => { throw new TypeError('Failed to fetch'); },
    async () => response(404, { message: 'Route GET:/rest/application-pages/app/tok/required-extensions not found' }),
    async () => response(500, { detail: 'state unreadable' }),
    async () => ({ ...response(200, null), json: async () => { throw new SyntaxError('not JSON'); } }),
    async () => response(200, {}),
    async () => response(200, { requiredExtensions: [{ ...ENGINE, state: 'broken' }] }),
    async () => response(200, { requiredExtensions: [{ ...ENGINE, name: 7 }] }),
    async () => response(200, { requiredExtensions: [{ ...ENGINE, nameTranslations: { 'zh-CN': 7 } }] }),
    async () => response(200, { requiredExtensions: [{ id: 'computer-engine', name: 'x', state: 'ready' }] }),
  ];
  for (const answer of answers) await unreadable(clientFor(STUDIO, answer).client.requiredExtensions.list());
});

test('a client over a transport without the call rejects the same way', async () => {
  const client = createApplicationClient({ applicationId: 'app', transport: {} });
  await unreadable(client.requiredExtensions.list());
});
