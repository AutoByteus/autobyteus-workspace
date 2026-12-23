// The page's line to AutoByteus for dictation (autobyteus-39, app chat voice): what it sends, and which messages it
// believes. The page never records; it only asks its parent window and listens to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStudioIframeVoiceInput, offerVoiceInput, voiceInputOf } from '../dist/application-voice-input.js';

const hints = {
  contractVersion: '4',
  applicationId: 'bundle-app__pkg__desk',
  iframeLaunchId: 'bundle-app__pkg__desk::iframe-launch-1',
  hostOrigin: 'http://localhost:3000',
};
const ids = { applicationId: hints.applicationId, iframeLaunchId: hints.iframeLaunchId };

const fakeWindow = () => {
  let listeners = [];
  const posted = [];
  return {
    posted,
    listenerCount: () => listeners.length,
    parent: { postMessage: (message, targetOrigin) => posted.push({ message, targetOrigin }) },
    addEventListener: (type, listener) => { if (type === 'message') listeners.push(listener); },
    removeEventListener: (type, listener) => { listeners = listeners.filter((item) => item !== listener); },
    deliver(data, { origin = hints.hostOrigin, source = this.parent } = {}) {
      for (const listener of listeners) listener({ data, origin, source });
    },
  };
};
const updateMessage = (update, over = {}) => ({
  channel: 'autobyteus.application.host',
  contractVersion: '4',
  eventName: 'autobyteus.application.host.voice-input',
  payload: { ...ids, update },
  ...over,
});

test('each request goes to the parent window as the voice-input event, to the host\'s origin only', () => {
  const win = fakeWindow();
  const voice = createStudioIframeVoiceInput(win, hints);
  voice.request({ kind: 'watch' });
  voice.request({ kind: 'start', dictationId: 'd1' });
  assert.deepEqual(win.posted.map(({ message, targetOrigin }) => [message.eventName, message.contractVersion, message.payload, targetOrigin]), [
    ['autobyteus.application.ui.voice-input', '4', { ...ids, request: { kind: 'watch' } }, 'http://localhost:3000'],
    ['autobyteus.application.ui.voice-input', '4', { ...ids, request: { kind: 'start', dictationId: 'd1' } }, 'http://localhost:3000'],
  ]);
});

test('the packaged desktop app (a file: host) is reached with "*" and believed from a "null" origin', () => {
  const win = fakeWindow();
  const voice = createStudioIframeVoiceInput(win, { ...hints, hostOrigin: 'file://' });
  const updates = [];
  voice.subscribe((update) => updates.push(update));
  voice.request({ kind: 'watch' });
  win.deliver(updateMessage({ kind: 'status', available: true, busy: false }), { origin: 'null' });
  assert.equal(win.posted[0].targetOrigin, '*');
  assert.deepEqual(updates, [{ kind: 'status', available: true, busy: false }]);
});

test('only the parent window\'s well-formed updates for this launch reach the listeners', () => {
  const win = fakeWindow();
  const voice = createStudioIframeVoiceInput(win, hints);
  const updates = [];
  const release = voice.subscribe((update) => updates.push(update));
  const words = { kind: 'ended', dictationId: 'd1', text: 'hello' };

  win.deliver(updateMessage(words), { source: {} });
  win.deliver(updateMessage(words), { origin: 'http://evil.example' });
  win.deliver(updateMessage(words, { contractVersion: '5' }));
  win.deliver(updateMessage(words, { eventName: 'autobyteus.application.ui.voice-input' }));
  win.deliver(updateMessage(words, { payload: { ...ids, applicationId: 'other', update: words } }));
  win.deliver(updateMessage(words, { payload: { ...ids, iframeLaunchId: 'earlier', update: words } }));
  win.deliver(updateMessage({ ...words, error: 'x' }));
  win.deliver('autobyteus');
  assert.deepEqual(updates, []);

  win.deliver(updateMessage(words));
  assert.deepEqual(updates, [words]);
  release();
  win.deliver(updateMessage(words));
  assert.equal(updates.length, 1);
});

test('dispose stops listening', () => {
  const win = fakeWindow();
  const voice = createStudioIframeVoiceInput(win, hints);
  const updates = [];
  voice.subscribe((update) => updates.push(update));
  voice.dispose();
  assert.equal(win.listenerCount(), 0);
  win.deliver(updateMessage({ kind: 'status', available: true, busy: false }));
  assert.deepEqual(updates, []);
});

test('the voice service is found by the very client it was offered to', () => {
  const client = {};
  const voice = createStudioIframeVoiceInput(fakeWindow(), hints);
  offerVoiceInput(client, voice);
  assert.equal(voiceInputOf(client), voice);
  assert.equal(voiceInputOf({ ...client }), null);
});
