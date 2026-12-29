import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createApplicationHostBootstrapEnvelope,
  createApplicationLanguageEnvelope,
  isApplicationUiReadyEnvelope,
} from '@autobyteus/application-sdk-contracts';
import { startApplicationWithDependencies } from '../dist/application-startup/application-startup-coordinator.js';
import { StandaloneSameOriginBootstrapProvider } from '../dist/application-startup/standalone-same-origin-bootstrap-provider.js';

const ids = { applicationId: 'garden__pkg__garden', iframeLaunchId: 'launch-1' };
const languageMessage = (language, overrides) => createApplicationLanguageEnvelope({ ...ids, language, ...overrides });

const openPage = async ({ hostOrigin = 'https://studio.example.test', initialLanguage } = {}) => {
  const messages = new Set();
  const search = '?' + new URLSearchParams({
    autobyteusContractVersion: '4',
    autobyteusApplicationId: ids.applicationId,
    autobyteusIframeLaunchId: ids.iframeLaunchId,
    autobyteusHostOrigin: hostOrigin,
  });
  const deliver = (data, { origin = hostOrigin === 'file://' ? 'null' : hostOrigin, source = parent } = {}) => {
    for (const listener of messages) listener({ data, origin, source });
  };
  const parent = {
    postMessage(data) {
      if (!isApplicationUiReadyEnvelope(data)) return;
      // Answer ready immediately: the language listener must already be in place.
      if (initialLanguage) deliver(languageMessage(initialLanguage));
      deliver(createApplicationHostBootstrapEnvelope({
        host: { origin: hostOrigin },
        application: { applicationId: ids.applicationId, localApplicationId: 'garden', packageId: 'garden', name: 'Garden Planner' },
        iframeLaunchId: ids.iframeLaunchId,
        requestContext: { applicationId: ids.applicationId },
        transport: {
          backendBaseUrl: 'https://node.example.test/backend',
          backendNotificationsUrl: null,
          backendWebSocketBaseUrl: null,
          agentCommunicationWebSocketBaseUrl: null,
        },
      }));
    },
  };
  const startupWindow = {
    parent,
    navigator: { language: 'fr-CA' },
    location: { search, href: 'https://node.example.test/index.html' + search },
    addEventListener(type, listener) { if (type === 'message') messages.add(listener); },
    removeEventListener(type, listener) { if (type === 'message') messages.delete(listener); },
  };
  const page = { deliver, messages, shown: [] };
  page.startup = startApplicationWithDependencies({
    rootElement: {},
    onBootstrapped({ language }) {
      page.language = language;
      page.shown.push(language.current());
      page.stop = language.onChange((tag) => page.shown.push(tag));
    },
  }, { startupWindow, render: () => {} });
  await new Promise(setImmediate);
  assert.equal(page.startup.getState(), 'handoff_complete');
  return page;
};

test('the first screen uses the desktop language; each listener can stop and disposing startup stops all', async () => {
  const page = await openPage({ hostOrigin: 'file://', initialLanguage: 'zh-CN' });
  assert.deepEqual(page.shown, ['zh-CN']);
  const changes = [];
  page.language.onChange((tag) => changes.push([tag, page.language.current()]));
  page.deliver(languageMessage('en'));
  page.stop();
  page.deliver(languageMessage('zh-CN'));
  page.startup.dispose();
  assert.equal(page.messages.size, 0);
  page.deliver(languageMessage('en'));
  assert.deepEqual(page.shown, ['zh-CN', 'en']);
  assert.deepEqual(changes, [['en', 'en'], ['zh-CN', 'zh-CN']]);
});

test('only well-formed messages from the parent host for this application and launch count', async () => {
  const page = await openPage({ initialLanguage: 'en' });
  page.deliver(languageMessage('zh-CN'), { source: {} });
  page.deliver(languageMessage('zh-CN'), { origin: 'https://other.example.test' });
  page.deliver(languageMessage('zh-CN', { applicationId: 'another-app' }));
  page.deliver(languageMessage('zh-CN', { iframeLaunchId: 'earlier-launch' }));
  page.deliver(languageMessage('zh-CN', { extra: true }));
  assert.deepEqual(page.shown, ['en']);
  assert.equal(page.language.current(), 'en');
  page.deliver(languageMessage('pt-BR'));
  assert.deepEqual(page.shown, ['en', 'pt-BR']);
  page.startup.dispose();
});

test('a host that sends no language does not delay startup: the page gets the browser tag', async () => {
  const page = await openPage();
  assert.deepEqual(page.shown, ['fr-CA']);
  page.startup.dispose();
});

test('standalone uses the browser language at launch and has no switch notifications', () => {
  const provider = new StandaloneSameOriginBootstrapProvider({ navigator: { language: 'zh-CN' } });
  const language = provider.createLanguage();
  const stop = language.onChange(() => assert.fail('no change in a standalone page'));
  assert.equal(language.current(), 'zh-CN');
  stop();
  language.dispose();
});
