import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startApplicationWithDependencies,
} from '../dist/application-startup/application-startup-coordinator.js';
import {
  normalizeStandaloneBootstrap,
  StandaloneSameOriginBootstrapProvider,
} from '../dist/application-startup/standalone-same-origin-bootstrap-provider.js';
import { createStandaloneLanguage } from '../dist/application-language.js';
import { voiceInputOf } from '../dist/application-voice-input.js';
import { hostComputerViewerOf } from '../dist/host-computer-viewer.js';

const APPLICATION_ID = 'bundle-app__pkg__sample-app';

const runtimeBootstrap = {
  contractVersion: '1',
  application: {
    applicationId: APPLICATION_ID,
    localApplicationId: 'sample-app',
    packageId: 'pkg',
    name: 'Sample App',
  },
  transport: {
    backendBaseUrl: `http://127.0.0.1:43123/_autobyteus/backend`,
    backendNotificationsUrl: null,
    backendWebSocketBaseUrl: null,
    agentCommunicationWebSocketBaseUrl: null,
  },
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const testProvider = {
  acquire: async () => structuredClone(runtimeBootstrap),
  createLanguage: () => createStandaloneLanguage({ navigator: { language: 'en-US' } }),
  createExternalLinks: () => ({ openExternalLink: () => undefined, dispose: () => undefined }),
  createVoiceInput: () => null,
  createHostComputerViewer: () => null,
};

test('startup coordinator acquires one runtime bootstrap and hands off once', async () => {
  const states = [];
  const rootElement = { innerHTML: '' };
  let context = null;
  const handle = startApplicationWithDependencies({
    rootElement,
    onBootstrapped: (value) => {
      context = value;
      value.rootElement.innerHTML = '<main>mounted</main>';
    },
  }, {
    provider: testProvider,
    render: ({ state }) => states.push(state),
  });
  await flush();
  assert.equal(handle.getState(), 'handoff_complete');
  assert.deepEqual(states, ['resolving_provider', 'acquiring_bootstrap', 'starting_application']);
  assert.equal(context.runtimeBootstrap.application.applicationId, APPLICATION_ID);
  assert.equal(context.language.current(), 'en-US');
  assert.equal('dispose' in context.language, false);
  assert.deepEqual(context.applicationClient.getApplicationInfo(), {
    applicationId: APPLICATION_ID,
    requestContext: { applicationId: APPLICATION_ID },
  });
  assert.match(rootElement.innerHTML, /mounted/);
});

test('startup coordinator hands the provider\'s openExternalLink to the app and disposes its links with the startup (autobyteus-749)', async () => {
  const opened = [];
  let disposedLinks = 0;
  let context = null;
  const handle = startApplicationWithDependencies({
    rootElement: { innerHTML: '' },
    onBootstrapped: (value) => { context = value; },
  }, {
    provider: {
      ...testProvider,
      createExternalLinks: () => ({ openExternalLink: (url) => opened.push(url), dispose: () => { disposedLinks += 1; } }),
    },
    render: () => undefined,
  });
  await flush();
  context.openExternalLink('https://example.test/a');
  assert.deepEqual(opened, ['https://example.test/a']);
  handle.dispose();
  assert.equal(disposedLinks, 1);
});

test('startup puts the provider\'s voice service beside the client before onBootstrapped, and disposes it once (autobyteus-39 app chat voice)', async () => {
  let disposed = 0;
  const voiceInput = { request: () => undefined, subscribe: () => () => undefined, dispose: () => { disposed += 1; } };
  let found;
  const handle = startApplicationWithDependencies({
    rootElement: { innerHTML: '' },
    onBootstrapped: ({ applicationClient }) => { found = voiceInputOf(applicationClient); },
  }, {
    provider: { ...testProvider, createVoiceInput: () => voiceInput },
    render: () => undefined,
  });
  await flush();
  assert.equal(found, voiceInput);
  handle.dispose();
  handle.dispose();
  assert.equal(disposed, 1);
});

test('startup puts the provider\'s viewer line beside the client before onBootstrapped, and disposes it once; a standalone page has none (autobyteus-986)', async () => {
  let disposed = 0;
  const viewer = { available: () => false, open: () => () => undefined, dispose: () => { disposed += 1; } };
  let found;
  const handle = startApplicationWithDependencies({
    rootElement: { innerHTML: '' },
    onBootstrapped: ({ applicationClient }) => { found = hostComputerViewerOf(applicationClient); },
  }, {
    provider: { ...testProvider, createHostComputerViewer: () => viewer },
    render: () => undefined,
  });
  await flush();
  assert.equal(found, viewer);
  handle.dispose();
  handle.dispose();
  assert.equal(disposed, 1);
  assert.equal(new StandaloneSameOriginBootstrapProvider({}).createHostComputerViewer(), null);
});

test('a standalone page has no voice service (autobyteus-39 app chat voice)', async () => {
  assert.equal(new StandaloneSameOriginBootstrapProvider({}).createVoiceInput(), null);
  let found = 'unset';
  startApplicationWithDependencies({
    rootElement: { innerHTML: '' },
    onBootstrapped: ({ applicationClient }) => { found = voiceInputOf(applicationClient); },
  }, {
    provider: testProvider,
    render: () => undefined,
  });
  await flush();
  assert.equal(found, null);
});

test('startup coordinator contains business mount failures', async () => {
  const rendered = [];
  let languageDisposals = 0;
  const handle = startApplicationWithDependencies({
    rootElement: { innerHTML: '' },
    onBootstrapped: () => {
      throw new Error('Mount failed');
    },
  }, {
    provider: {
      ...testProvider,
      createLanguage: () => ({ ...testProvider.createLanguage(), dispose: () => { languageDisposals += 1; } }),
    },
    render: (input) => rendered.push(input),
  });
  await flush();
  assert.equal(handle.getState(), 'startup_failed');
  assert.equal(rendered.at(-1).errorMessage, 'Mount failed');
  assert.equal(languageDisposals, 1);
  handle.dispose();
  assert.equal(languageDisposals, 1);
});

test('startup disposal aborts provider work and is idempotent', async () => {
  let observedSignal = null;
  const handle = startApplicationWithDependencies({
    rootElement: { innerHTML: '' },
    onBootstrapped: () => assert.fail('disposed startup must not hand off'),
  }, {
    provider: {
      ...testProvider,
      acquire: (signal) => {
        observedSignal = signal;
        return new Promise(() => undefined);
      },
    },
    render: () => undefined,
  });
  handle.dispose();
  handle.dispose();
  assert.equal(observedSignal.aborted, true);
  assert.equal(handle.getState(), 'disposed');
});

test('standalone bootstrap normalization resolves visible same-origin HTTP and WebSocket URLs', () => {
  assert.deepEqual(normalizeStandaloneBootstrap({
    browserOrigin: 'https://apps.example.test',
    payload: {
      contractVersion: '1',
      application: runtimeBootstrap.application,
      transportPaths: {
        backendBasePath: '/_autobyteus/backend',
        backendNotificationsPath: '/_autobyteus/backend/notifications',
        backendWebSocketBasePath: '/_autobyteus/backend/ws',
        agentCommunicationWebSocketBasePath: '/_autobyteus/agent',
      },
    },
  }).transport, {
    backendBaseUrl: 'https://apps.example.test/_autobyteus/backend',
    backendNotificationsUrl: 'wss://apps.example.test/_autobyteus/backend/notifications',
    backendWebSocketBaseUrl: 'wss://apps.example.test/_autobyteus/backend/ws',
    agentCommunicationWebSocketBaseUrl: 'wss://apps.example.test/_autobyteus/agent',
  });
});
