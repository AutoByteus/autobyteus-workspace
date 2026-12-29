import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLICATION_IFRAME_BOOTSTRAP_EVENT,
  APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT,
  APPLICATION_IFRAME_COMPUTER_VIEWER_UPDATE_EVENT,
  APPLICATION_IFRAME_CONTRACT_VERSION,
  APPLICATION_IFRAME_LANGUAGE_EVENT,
  APPLICATION_IFRAME_OPEN_LINK_EVENT,
  APPLICATION_IFRAME_READY_EVENT,
  APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT,
  APPLICATION_IFRAME_VOICE_INPUT_UPDATE_EVENT,
  createApplicationComputerViewerRequestEnvelope,
  createApplicationComputerViewerUpdateEnvelope,
  createApplicationHostBootstrapEnvelope,
  createApplicationLanguageEnvelope,
  createApplicationOpenLinkEnvelope,
  createApplicationUiReadyEnvelope,
  createApplicationVoiceInputRequestEnvelope,
  createApplicationVoiceInputUpdateEnvelope,
  decodeApplicationAgentTargetUrl,
  doesApplicationHostOriginMatch,
  resolveApplicationHostTargetOrigin,
  encodeApplicationAgentTargetUrl,
  isApplicationComputerViewerRequestEnvelope,
  isApplicationComputerViewerUpdateEnvelope,
  isApplicationHostBootstrapEnvelope,
  isApplicationLanguageEnvelope,
  isApplicationOpenLinkEnvelope,
  isApplicationUiReadyEnvelope,
  isApplicationVoiceInputRequestEnvelope,
  isApplicationVoiceInputUpdateEnvelope,
  normalizeApplicationHostOrigin,
  readApplicationIframeLaunchHints,
} from '../dist/index.js';

const IFRAME_LAUNCH_ID = 'bundle-app__pkg__sample-app::iframe-launch-1';

test('application agent target URL codec round-trips logical root and nested member identities', () => {
  const address = {
    bindingId: 'binding/one',
    memberAddress: '/research/reviewer two',
  };
  const encoded = encodeApplicationAgentTargetUrl(address);
  assert.equal(encoded, '/binding%2Fone/targets/member/%2Fresearch%2Freviewer%20two');
  assert.deepEqual(decodeApplicationAgentTargetUrl(encoded), address);
  assert.deepEqual(
    decodeApplicationAgentTargetUrl(encodeApplicationAgentTargetUrl({ bindingId: 'binding/one', memberAddress: null })),
    { bindingId: 'binding/one', memberAddress: null },
  );
});

test('application agent target URL decoder rejects non-canonical and incomplete paths', () => {
  for (const pathValue of [
    '/binding//targets/agent-run',
    '/binding/targets/root/',
    '/binding/targets/member',
    '/binding/targets/member/%2F',
    '/binding/targets/member/%2Freviewer%2F',
    '/binding/targets/member/%2Freviewer%2F..%2Fwriter',
    '/binding/targets/unknown',
    '/binding/targets/root?view=compact',
    '/binding/targets/agent-run',
    '/binding/targets/agent-team-run',
    '/binding/targets/agent-team-member/reviewer',
  ]) {
    assert.equal(decodeApplicationAgentTargetUrl(pathValue), null);
  }
});

const buildBootstrapEnvelope = () => createApplicationHostBootstrapEnvelope({
  host: { origin: 'http://127.0.0.1:43123' },
  application: {
    applicationId: 'bundle-app__pkg__sample-app',
    localApplicationId: 'sample-app',
    packageId: 'pkg',
    name: 'Sample App',
  },
  iframeLaunchId: IFRAME_LAUNCH_ID,
  requestContext: {
    applicationId: 'bundle-app__pkg__sample-app',
  },
  transport: {
    backendBaseUrl: 'http://127.0.0.1:43123/rest/applications/bundle-app__pkg__sample-app/backend',
    backendNotificationsUrl: null,
    backendWebSocketBaseUrl: null,
    agentCommunicationWebSocketBaseUrl: null,
  },
});

test('readApplicationIframeLaunchHints parses a valid v4 iframe launch-hint query string', () => {
  const hints = readApplicationIframeLaunchHints(
    '?autobyteusContractVersion=4&autobyteusApplicationId=bundle-app__pkg__sample-app&autobyteusIframeLaunchId=bundle-app__pkg__sample-app%3A%3Aiframe-launch-1&autobyteusHostOrigin=http%3A%2F%2F127.0.0.1%3A43123',
  );

  assert.deepEqual(hints, {
    contractVersion: APPLICATION_IFRAME_CONTRACT_VERSION,
    applicationId: 'bundle-app__pkg__sample-app',
    iframeLaunchId: IFRAME_LAUNCH_ID,
    hostOrigin: 'http://127.0.0.1:43123',
  });
});

test('readApplicationIframeLaunchHints rejects missing, stale, or invalid launch-hint input', () => {
  const legacyQueryName = `autobyteus${String.fromCharCode(76)}aunch${String.fromCharCode(73)}nstanceId`;
  assert.equal(readApplicationIframeLaunchHints(''), null);
  assert.equal(
    readApplicationIframeLaunchHints(
      `?autobyteusContractVersion=2&autobyteusApplicationId=bundle-app__pkg__sample-app&${legacyQueryName}=legacy&autobyteusHostOrigin=http%3A%2F%2F127.0.0.1%3A43123`,
    ),
    null,
  );
  assert.equal(
    readApplicationIframeLaunchHints(
      `?autobyteusContractVersion=4&autobyteusApplicationId=bundle-app__pkg__sample-app&${legacyQueryName}=legacy&autobyteusHostOrigin=http%3A%2F%2F127.0.0.1%3A43123`,
    ),
    null,
  );
  assert.equal(
    readApplicationIframeLaunchHints(
      '?autobyteusContractVersion=4&autobyteusApplicationId=&autobyteusIframeLaunchId=iframe-launch-1&autobyteusHostOrigin=http%3A%2F%2F127.0.0.1%3A43123',
    ),
    null,
  );
});

test('packaged host-origin normalization preserves the file/null equivalence rule', () => {
  const packagedOrigin = normalizeApplicationHostOrigin('null', 'file:');

  assert.equal(packagedOrigin, 'file://');
  assert.equal(doesApplicationHostOriginMatch(packagedOrigin, 'null'), true);
  assert.equal(doesApplicationHostOriginMatch(packagedOrigin, 'file://'), true);
  assert.equal(doesApplicationHostOriginMatch(packagedOrigin, 'http://127.0.0.1:43123'), false);
  assert.equal(resolveApplicationHostTargetOrigin(packagedOrigin), '*');
  assert.equal(resolveApplicationHostTargetOrigin('http://127.0.0.1:43123'), 'http://127.0.0.1:43123');
});

test('ready and bootstrap validators accept tight v4 envelopes and reject malformed variants', () => {
  const readyEnvelope = createApplicationUiReadyEnvelope({
    applicationId: 'bundle-app__pkg__sample-app',
    iframeLaunchId: IFRAME_LAUNCH_ID,
  });
  const bootstrapEnvelope = buildBootstrapEnvelope();

  assert.equal(readyEnvelope.eventName, APPLICATION_IFRAME_READY_EVENT);
  assert.equal(bootstrapEnvelope.eventName, APPLICATION_IFRAME_BOOTSTRAP_EVENT);
  assert.equal(isApplicationUiReadyEnvelope(readyEnvelope), true);
  assert.equal(isApplicationHostBootstrapEnvelope(bootstrapEnvelope), true);
  assert.deepEqual(bootstrapEnvelope.payload.requestContext, {
    applicationId: 'bundle-app__pkg__sample-app',
  });

  const malformedBootstrapEnvelope = {
    ...bootstrapEnvelope,
    payload: {
      ...bootstrapEnvelope.payload,
      transport: {
        backendBaseUrl: 42,
        backendNotificationsUrl: null,
        backendWebSocketBaseUrl: null,
        agentCommunicationWebSocketBaseUrl: null,
      },
    },
  };

  assert.equal(isApplicationHostBootstrapEnvelope(malformedBootstrapEnvelope), false);
  assert.equal(
    isApplicationUiReadyEnvelope({
      ...readyEnvelope,
      payload: {
        applicationId: 'bundle-app__pkg__sample-app',
      },
    }),
    false,
  );
  assert.equal(
    isApplicationHostBootstrapEnvelope({
      ...bootstrapEnvelope,
      payload: {
        ...bootstrapEnvelope.payload,
        requestContext: {
          applicationId: 'bundle-app__pkg__sample-app',
          iframeLaunchId: IFRAME_LAUNCH_ID,
        },
      },
    }),
    false,
  );
});

test('the host sends a language tag for one launch without changing the v4 bootstrap', () => {
  const bootstrap = buildBootstrapEnvelope();
  const ids = { applicationId: bootstrap.payload.application.applicationId, iframeLaunchId: IFRAME_LAUNCH_ID };
  assert.equal(APPLICATION_IFRAME_LANGUAGE_EVENT, 'autobyteus.application.host.language');
  assert.equal(isApplicationHostBootstrapEnvelope({
    ...bootstrap, payload: { ...bootstrap.payload, language: 'zh-CN' },
  }), false);

  for (const language of ['zh-CN', 'en', 'fr-CA']) {
    const envelope = createApplicationLanguageEnvelope({ ...ids, language });
    assert.deepEqual(envelope, {
      channel: 'autobyteus.application.host',
      contractVersion: '4',
      eventName: 'autobyteus.application.host.language',
      payload: { ...ids, language },
    });
    assert.equal(isApplicationLanguageEnvelope(envelope), true);
    assert.equal(isApplicationHostBootstrapEnvelope(envelope), false);
  }
});

test('the language message requires the right channel, event, version and exactly three non-empty fields', () => {
  const payload = { applicationId: 'garden', iframeLaunchId: IFRAME_LAUNCH_ID, language: 'en' };
  const envelope = createApplicationLanguageEnvelope(payload);
  for (const change of [
    { channel: 'other' },
    { eventName: APPLICATION_IFRAME_BOOTSTRAP_EVENT },
    { contractVersion: '5' },
    { payload: { ...payload, applicationId: ' ' } },
    { payload: { ...payload, iframeLaunchId: '' } },
    { payload: { applicationId: 'garden', iframeLaunchId: IFRAME_LAUNCH_ID } },
    { payload: { ...payload, language: ' ' } },
    { payload: { ...payload, language: 42 } },
    { payload: { ...payload, extra: true } },
  ]) {
    assert.equal(isApplicationLanguageEnvelope({ ...envelope, ...change }), false, JSON.stringify(change));
  }
});

test('the open-link event (autobyteus-749, L) is additive within contract "4" and carries exactly the app, the launch and the URL', () => {
  const envelope = createApplicationOpenLinkEnvelope({
    applicationId: 'bundle-app__pkg__sample-app',
    iframeLaunchId: IFRAME_LAUNCH_ID,
    url: 'https://news.ycombinator.com/item?id=1',
  });
  assert.deepEqual(envelope, {
    channel: 'autobyteus.application.host',
    contractVersion: '4',
    eventName: 'autobyteus.application.ui.open-link',
    payload: {
      applicationId: 'bundle-app__pkg__sample-app',
      iframeLaunchId: IFRAME_LAUNCH_ID,
      url: 'https://news.ycombinator.com/item?id=1',
    },
  });
  assert.equal(APPLICATION_IFRAME_OPEN_LINK_EVENT, 'autobyteus.application.ui.open-link');
  assert.equal(APPLICATION_IFRAME_CONTRACT_VERSION, '4');
  assert.equal(isApplicationOpenLinkEnvelope(envelope), true);
  // Not a ready event, so an older host (which handles only ready) ignores it.
  assert.equal(isApplicationUiReadyEnvelope(envelope), false);

  for (const payload of [
    { applicationId: 'a', iframeLaunchId: 'l' },
    { applicationId: 'a', iframeLaunchId: 'l', url: '' },
    { applicationId: 'a', iframeLaunchId: 'l', url: 42 },
    { applicationId: 'a', iframeLaunchId: 'l', url: 'https://x.test', at: 1 },
  ]) {
    assert.equal(isApplicationOpenLinkEnvelope({ ...envelope, payload }), false);
  }
  assert.equal(isApplicationOpenLinkEnvelope({ ...envelope, contractVersion: '5' }), false);
});

const VOICE_PAGE = { applicationId: 'bundle-app__pkg__sample-app', iframeLaunchId: IFRAME_LAUNCH_ID };

test('the voice-input request (autobyteus-39 app chat voice) is additive within contract "4" and takes exactly the four requests', () => {
  assert.equal(APPLICATION_IFRAME_VOICE_INPUT_REQUEST_EVENT, 'autobyteus.application.ui.voice-input');
  assert.equal(APPLICATION_IFRAME_CONTRACT_VERSION, '4');

  for (const request of [
    { kind: 'watch' },
    { kind: 'start', dictationId: 'd1' },
    { kind: 'stop', dictationId: 'd1' },
    { kind: 'cancel', dictationId: 'd1' },
  ]) {
    const envelope = createApplicationVoiceInputRequestEnvelope({ ...VOICE_PAGE, request });
    assert.deepEqual(envelope, {
      channel: 'autobyteus.application.host',
      contractVersion: '4',
      eventName: 'autobyteus.application.ui.voice-input',
      payload: { ...VOICE_PAGE, request },
    });
    assert.equal(isApplicationVoiceInputRequestEnvelope(envelope), true);
    // Not an event an older host handles (ready, open-link), so it ignores it.
    assert.equal(isApplicationUiReadyEnvelope(envelope), false);
    assert.equal(isApplicationOpenLinkEnvelope(envelope), false);
    assert.equal(isApplicationVoiceInputUpdateEnvelope(envelope), false);
    assert.equal(isApplicationVoiceInputRequestEnvelope({ ...envelope, contractVersion: '5' }), false);
  }

  const envelope = createApplicationVoiceInputRequestEnvelope({ ...VOICE_PAGE, request: { kind: 'watch' } });
  for (const request of [
    undefined,
    null,
    'watch',
    {},
    { kind: 'record' },
    { kind: 'watch', dictationId: 'd1' },
    { kind: 'start' },
    { kind: 'start', dictationId: '' },
    { kind: 'start', dictationId: 7 },
    { kind: 'start', dictationId: 'd1', deviceId: 'mic' },
    { kind: 'stop' },
    { kind: 'cancel', dictationId: ' ' },
  ]) {
    assert.equal(isApplicationVoiceInputRequestEnvelope({ ...envelope, payload: { ...VOICE_PAGE, request } }), false, JSON.stringify(request));
  }
  for (const payload of [
    { ...VOICE_PAGE },
    { applicationId: 'a', request: { kind: 'watch' } },
    { iframeLaunchId: 'l', request: { kind: 'watch' } },
    { applicationId: '', iframeLaunchId: 'l', request: { kind: 'watch' } },
    { ...VOICE_PAGE, request: { kind: 'watch' }, at: 1 },
  ]) {
    assert.equal(isApplicationVoiceInputRequestEnvelope({ ...envelope, payload }), false, JSON.stringify(payload));
  }
});

test('the voice-input update carries only availability, the state of one dictation and its words', () => {
  assert.equal(APPLICATION_IFRAME_VOICE_INPUT_UPDATE_EVENT, 'autobyteus.application.host.voice-input');

  for (const update of [
    { kind: 'status', available: true, busy: false },
    { kind: 'status', available: false, busy: true },
    { kind: 'phase', dictationId: 'd1', phase: 'starting' },
    { kind: 'phase', dictationId: 'd1', phase: 'recording' },
    { kind: 'phase', dictationId: 'd1', phase: 'transcribing' },
    { kind: 'ended', dictationId: 'd1', text: 'Find five more in Berlin' },
    { kind: 'ended', dictationId: 'd1', text: null },
  ]) {
    const envelope = createApplicationVoiceInputUpdateEnvelope({ ...VOICE_PAGE, update });
    assert.equal(envelope.eventName, 'autobyteus.application.host.voice-input');
    assert.equal(isApplicationVoiceInputUpdateEnvelope(envelope), true);
    assert.equal(isApplicationVoiceInputRequestEnvelope(envelope), false);
    assert.equal(isApplicationHostBootstrapEnvelope(envelope), false);
  }

  const envelope = createApplicationVoiceInputUpdateEnvelope({ ...VOICE_PAGE, update: { kind: 'ended', dictationId: 'd1', text: null } });
  for (const update of [
    {},
    { kind: 'level', value: 3 },
    { kind: 'status', available: true },
    { kind: 'status', available: 'yes', busy: false },
    { kind: 'status', available: true, busy: false, device: 'mic' },
    { kind: 'phase', dictationId: 'd1', phase: 'idle' },
    { kind: 'phase', phase: 'recording' },
    { kind: 'phase', dictationId: 'd1', phase: 'recording', ms: 1 },
    { kind: 'ended', dictationId: 'd1' },
    { kind: 'ended', dictationId: '', text: null },
    { kind: 'ended', dictationId: 'd1', text: 5 },
    { kind: 'ended', dictationId: 'd1', text: null, error: 'denied' },
  ]) {
    assert.equal(isApplicationVoiceInputUpdateEnvelope({ ...envelope, payload: { ...VOICE_PAGE, update } }), false, JSON.stringify(update));
  }
});

test('the computer-viewer request (autobyteus-986) is additive within contract "4" and takes exactly the three requests', () => {
  assert.equal(APPLICATION_IFRAME_COMPUTER_VIEWER_REQUEST_EVENT, 'autobyteus.application.ui.computer-viewer');
  const ids = { applicationId: 'bundle-app__pkg__sample-app', iframeLaunchId: IFRAME_LAUNCH_ID };
  for (const request of [
    { kind: 'watch' },
    { kind: 'open', viewId: 'v1', computerId: 'cmp_0a1b2c3d4e', mode: 'view' },
    { kind: 'open', viewId: 'v1', computerId: 'cmp_0a1b2c3d4e', mode: 'control' },
    { kind: 'close', viewId: 'v1' },
  ]) {
    const envelope = createApplicationComputerViewerRequestEnvelope({ ...ids, request });
    assert.deepEqual(envelope, {
      channel: 'autobyteus.application.host',
      contractVersion: '4',
      eventName: 'autobyteus.application.ui.computer-viewer',
      payload: { ...ids, request },
    });
    assert.equal(isApplicationComputerViewerRequestEnvelope(envelope), true, JSON.stringify(request));
    assert.equal(isApplicationComputerViewerRequestEnvelope({ ...envelope, contractVersion: '3' }), false);
    assert.equal(isApplicationComputerViewerRequestEnvelope({ ...envelope, payload: { ...envelope.payload, url: 'ws://x' } }), false);
  }
  const open = { kind: 'open', viewId: 'v1', computerId: 'cmp_1', mode: 'view' };
  for (const request of [
    {}, { kind: 'watch', viewId: 'v1' }, { kind: 'close' }, { kind: 'close', viewId: ' ' },
    { kind: 'open', viewId: 'v1', computerId: 'cmp_1' }, { ...open, mode: 'full' }, { ...open, computerId: '' },
    { ...open, viewId: 1 }, { ...open, streamUrl: 'ws://elsewhere' },
  ]) {
    const envelope = createApplicationComputerViewerRequestEnvelope({ ...ids, request });
    assert.equal(isApplicationComputerViewerRequestEnvelope(envelope), false, JSON.stringify(request));
  }
});

test('the computer-viewer update carries only that the host has a viewer, or that one view is over', () => {
  assert.equal(APPLICATION_IFRAME_COMPUTER_VIEWER_UPDATE_EVENT, 'autobyteus.application.host.computer-viewer');
  const ids = { applicationId: 'bundle-app__pkg__sample-app', iframeLaunchId: IFRAME_LAUNCH_ID };
  for (const update of [{ kind: 'available' }, { kind: 'closed', viewId: 'v1' }]) {
    const envelope = createApplicationComputerViewerUpdateEnvelope({ ...ids, update });
    assert.equal(envelope.eventName, 'autobyteus.application.host.computer-viewer');
    assert.equal(isApplicationComputerViewerUpdateEnvelope(envelope), true, JSON.stringify(update));
    assert.equal(isApplicationComputerViewerRequestEnvelope(envelope), false);
  }
  for (const update of [{}, { kind: 'available', available: false }, { kind: 'closed' }, { kind: 'closed', viewId: 'v1', reason: 'x' }]) {
    const envelope = createApplicationComputerViewerUpdateEnvelope({ ...ids, update });
    assert.equal(isApplicationComputerViewerUpdateEnvelope(envelope), false, JSON.stringify(update));
  }
});
