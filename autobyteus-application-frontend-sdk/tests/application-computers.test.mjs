import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApplicationComputersError,
  createApplicationClient,
  createApplicationBackendMountTransport,
} from '../dist/index.js';
import {
  applicationPageComputerDesktopUrl,
  applicationPageComputersUrl,
} from '../dist/application-page-base-urls.js';
import { computerDesktopUrlOf } from '../dist/application-client.js';

const COMPUTER = { computerId: 'cmp_1', state: 'ready', kind: 'plain', agentRunId: 'run-1', bindingId: 'binding-1' };
const response = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });

const STUDIO = {
  backendBaseUrl: 'http://node/rest/application-pages/app/tok/backend',
  backendNotificationsUrl: null,
  backendWebSocketBaseUrl: 'ws://node/ws/application-pages/app/tok/backend/routes',
  agentCommunicationWebSocketBaseUrl: 'ws://node/ws/application-pages/app/tok/agent-communication',
};
const STANDALONE = {
  backendBaseUrl: 'http://127.0.0.1:4100/_autobyteus/backend',
  backendNotificationsUrl: null,
  backendWebSocketBaseUrl: 'ws://127.0.0.1:4100/_autobyteus/backend/routes',
  agentCommunicationWebSocketBaseUrl: 'ws://127.0.0.1:4100/_autobyteus/agent-communication',
};

const clientFor = (urls, fetchImpl) => {
  const calls = [];
  const transport = createApplicationBackendMountTransport({
    ...urls,
    fetchImpl: async (input, init) => { calls.push({ input, method: init?.method }); return fetchImpl(input, init); },
  });
  return { client: createApplicationClient({ applicationId: 'app', transport }), calls };
};

const rejectsWith = (promise, code) => assert.rejects(promise, (error) => {
  assert.ok(error instanceof ApplicationComputersError);
  assert.equal(error.code, code);
  return true;
});

test('the page base URLs come from the transport bases in Studio and on a standalone host (C3)', () => {
  assert.equal(applicationPageComputersUrl(STUDIO.backendBaseUrl), 'http://node/rest/application-pages/app/tok/computers');
  assert.equal(
    applicationPageComputerDesktopUrl(STUDIO.agentCommunicationWebSocketBaseUrl, 'cmp_1', 'view'),
    'ws://node/ws/application-pages/app/tok/computers/cmp_1/desktop?mode=view',
  );
  assert.equal(applicationPageComputersUrl(`${STANDALONE.backendBaseUrl}/`), 'http://127.0.0.1:4100/_autobyteus/computers');
  assert.equal(
    applicationPageComputerDesktopUrl(STANDALONE.agentCommunicationWebSocketBaseUrl, 'cmp 2', 'control'),
    'ws://127.0.0.1:4100/_autobyteus/computers/cmp%202/desktop?mode=control',
  );
  assert.equal(applicationPageComputersUrl('/rest/application-pages/app/tok/backend'), '/rest/application-pages/app/tok/computers');
  assert.equal(applicationPageComputerDesktopUrl(null, 'cmp_1', 'view'), null);
  assert.equal(applicationPageComputerDesktopUrl('  ', 'cmp_1', 'view'), null);
});

test('computers.list asks the page route and returns the computers', async () => {
  const { client, calls } = clientFor(STUDIO, async () => response(200, { computers: [COMPUTER] }));
  assert.deepEqual(await client.computers.list(), [COMPUTER]);
  assert.deepEqual(calls, [{ input: 'http://node/rest/application-pages/app/tok/computers', method: 'GET' }]);
});

test('a standalone host answers COMPUTERS_NEED_STUDIO', async () => {
  const { client } = clientFor(STANDALONE, async () => response(409, { code: 'COMPUTERS_NEED_STUDIO', message: 'Computers need AutoByteus Studio.' }));
  await rejectsWith(client.computers.list(), 'COMPUTERS_NEED_STUDIO');
});

test('an older AutoByteus, a network failure, a refusal or a body out of contract is COMPUTERS_UNAVAILABLE', async () => {
  const answers = [
    async () => { throw new TypeError('Failed to fetch'); },
    async () => response(404, { message: 'Route GET:/rest/application-pages/app/tok/computers not found' }),
    async () => response(500, { detail: 'boom' }),
    async () => response(403, { code: 'FORBIDDEN' }),
    async () => response(409, { code: 'SOMETHING_ELSE' }),
    async () => response(200, { computers: [{ computerId: 'cmp_1' }] }),
    async () => ({ status: 200, json: async () => { throw new SyntaxError('not json'); } }),
  ];
  for (const answer of answers) {
    const { client } = clientFor(STUDIO, answer);
    await rejectsWith(client.computers.list(), 'COMPUTERS_UNAVAILABLE');
  }
});

test('a transport without computers gives COMPUTERS_UNAVAILABLE and no desktop URL', async () => {
  const client = createApplicationClient({
    applicationId: 'app',
    transport: { invokeQuery: async () => null, invokeCommand: async () => null, executeGraphql: async () => null },
  });
  await rejectsWith(client.computers.list(), 'COMPUTERS_UNAVAILABLE');
  assert.equal(computerDesktopUrlOf(client, 'cmp_1', 'view'), null);
});

test('the client gives the computer-screen entry its desktop stream URL', () => {
  const { client } = clientFor(STUDIO, async () => response(200, { computers: [] }));
  assert.equal(computerDesktopUrlOf(client, 'cmp_1', 'control'), 'ws://node/ws/application-pages/app/tok/computers/cmp_1/desktop?mode=control');
  assert.equal(computerDesktopUrlOf({}, 'cmp_1', 'view'), null);
});
