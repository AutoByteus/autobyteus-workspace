// The page's line to AutoByteus's viewer of a computer (autobyteus-986): what it sends, and which messages it believes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hostComputerViewerOf,
  createStudioIframeHostComputerViewer,
  offerHostComputerViewer,
} from '../dist/host-computer-viewer.js';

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
    requests: () => posted.map(({ message }) => message.payload.request),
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
  eventName: 'autobyteus.application.host.computer-viewer',
  payload: { ...ids, update },
  ...over,
});

test('it asks at once whether the host has a viewer, to the host\'s origin only, and is not available until told', () => {
  const win = fakeWindow();
  const viewer = createStudioIframeHostComputerViewer(win, hints);
  assert.deepEqual(win.posted.map(({ message, targetOrigin }) => [message.eventName, message.contractVersion, message.payload, targetOrigin]), [
    ['autobyteus.application.ui.computer-viewer', '4', { ...ids, request: { kind: 'watch' } }, 'http://localhost:3000'],
  ]);
  assert.equal(viewer.available(), false);
  win.deliver(updateMessage({ kind: 'available' }));
  assert.equal(viewer.available(), true);
});

test('each view has its own id; its end calls its own listener once, and closing it again asks nothing', () => {
  const win = fakeWindow();
  const viewer = createStudioIframeHostComputerViewer(win, hints);
  const closed = [];
  const closeFirst = viewer.open('cmp_a', 'control', () => closed.push('first'));
  const closeSecond = viewer.open('cmp_b', 'view', () => closed.push('second'));
  assert.deepEqual(win.requests().slice(1), [
    { kind: 'open', viewId: 'view-1', computerId: 'cmp_a', mode: 'control' },
    { kind: 'open', viewId: 'view-2', computerId: 'cmp_b', mode: 'view' },
  ]);

  closeFirst();
  assert.deepEqual(win.requests().at(-1), { kind: 'close', viewId: 'view-1' });
  assert.deepEqual(closed, [], 'only the host says that the view is over');
  win.deliver(updateMessage({ kind: 'closed', viewId: 'view-1' }));
  win.deliver(updateMessage({ kind: 'closed', viewId: 'view-1' }));
  assert.deepEqual(closed, ['first']);
  const count = win.posted.length;
  closeFirst();
  assert.equal(win.posted.length, count);

  win.deliver(updateMessage({ kind: 'closed', viewId: 'view-2' }));
  closeSecond();
  assert.deepEqual(closed, ['first', 'second']);
});

test('only the parent window\'s well-formed updates for this launch are believed', () => {
  const win = fakeWindow();
  const viewer = createStudioIframeHostComputerViewer(win, hints);
  const available = updateMessage({ kind: 'available' });
  win.deliver(available, { source: {} });
  win.deliver(available, { origin: 'http://evil.example' });
  win.deliver(updateMessage({ kind: 'available' }, { contractVersion: '5' }));
  win.deliver(updateMessage({ kind: 'available' }, { eventName: 'autobyteus.application.ui.computer-viewer' }));
  win.deliver(updateMessage({ kind: 'available' }, { payload: { ...ids, applicationId: 'other', update: { kind: 'available' } } }));
  win.deliver(updateMessage({ kind: 'available' }, { payload: { ...ids, iframeLaunchId: 'earlier', update: { kind: 'available' } } }));
  win.deliver(updateMessage({ kind: 'available', extra: true }));
  assert.equal(viewer.available(), false);

  viewer.dispose();
  win.deliver(available);
  assert.equal(viewer.available(), false, 'a disposed line hears nothing');
});

test('a client has a viewer line only when one was offered to it', () => {
  const client = {};
  assert.equal(hostComputerViewerOf(client), null);
  const viewer = createStudioIframeHostComputerViewer(fakeWindow(), hints);
  offerHostComputerViewer(client, viewer);
  assert.equal(hostComputerViewerOf(client), viewer);
});
