import test from 'node:test';
import assert from 'node:assert/strict';
import { createComputerScreenSession } from '../dist/computer-screen-session.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * A socket and a noVNC viewer as the session sees them. As in a browser with noVNC, `end(code)` runs the socket's close
 * listeners in registration order and noVNC's `disconnect` comes from its own close handler, registered when the viewer
 * is created: after the connector's `onClose`, before any listener added later.
 */
const createStream = (url, onClose) => {
  const socketListeners = new Set([(event) => onClose(event.code)]);
  const viewerListeners = new Map();
  const stream = {
    url,
    disconnects: 0,
    socket: {
      readyState: 1,
      addEventListener: (_type, listener) => socketListeners.add(listener),
      removeEventListener: (_type, listener) => socketListeners.delete(listener),
    },
    viewer: {
      viewOnly: false, scaleViewport: false, clipViewport: true, resizeSession: true,
      addEventListener: (type, listener) => viewerListeners.set(type, [...(viewerListeners.get(type) ?? []), listener]),
      disconnect: () => { stream.disconnects += 1; },
    },
    closeSocket: (code) => {
      stream.socket.readyState = 3;
      for (const listener of [...socketListeners]) listener({ code });
    },
    emit: (type) => { for (const listener of viewerListeners.get(type) ?? []) listener(); },
    end: (code) => stream.closeSocket(code),
  };
  // noVNC's own close handler, set in its constructor: it fires `disconnect`.
  socketListeners.add(() => stream.emit('disconnect'));
  return stream;
};

const startSession = (options = {}) => {
  const streams = [];
  const ended = [];
  const screen = createComputerScreenSession({
    mode: options.mode ?? 'view',
    desktopUrl: options.desktopUrl ?? ((mode) => `ws://node/computers/cmp_1/desktop?mode=${mode}`),
    connect: (url, onClose) => { const stream = createStream(url, onClose); streams.push(stream); return stream; },
  });
  screen.onEnded((reason) => ended.push(reason));
  return { screen, streams, ended };
};

test('the screen opens one stream in its mode, scaled to the element', () => {
  const { streams } = startSession({ mode: 'view' });
  assert.equal(streams.length, 1);
  assert.equal(streams[0].url, 'ws://node/computers/cmp_1/desktop?mode=view');
  assert.deepEqual(
    { viewOnly: streams[0].viewer.viewOnly, scale: streams[0].viewer.scaleViewport, clip: streams[0].viewer.clipViewport, resize: streams[0].viewer.resizeSession },
    { viewOnly: true, scale: true, clip: false, resize: false },
  );
  assert.equal(startSession({ mode: 'control' }).streams[0].viewer.viewOnly, false);
});

test('the stream close codes give the end reasons', () => {
  for (const [code, reason] of [[4502, 'removed'], [4404, 'not-available'], [4429, 'too-many-screens'], [1006, 'connection-failed'], [4400, 'connection-failed']]) {
    const { streams, ended } = startSession();
    streams[0].end(code);
    assert.deepEqual(ended, [reason], `code ${code}`);
  }
  const { streams, ended } = startSession();
  streams[0].emit('disconnect');
  assert.deepEqual(ended, ['connection-failed'], 'a disconnect without a socket close');
});

test('the screen ends once, and an unsubscribed listener is not called', () => {
  const { screen, streams, ended } = startSession();
  const other = [];
  const unsubscribe = screen.onEnded((reason) => other.push(reason));
  unsubscribe();
  streams[0].end(4502);
  streams[0].emit('disconnect');
  assert.deepEqual(ended, ['removed']);
  assert.deepEqual(other, []);
  screen.setMode('control');
  assert.equal(streams.length, 1, 'an ended screen does not reopen');
});

test('no stream URL ends the screen with connection-failed after it is returned', async () => {
  const { streams, ended } = startSession({ desktopUrl: () => null });
  assert.equal(streams.length, 0);
  assert.deepEqual(ended, []);
  await tick();
  assert.deepEqual(ended, ['connection-failed']);
});

test("the page's own close does not call onEnded", () => {
  const { screen, streams, ended } = startSession();
  screen.close();
  assert.equal(streams[0].disconnects, 1);
  streams[0].end(1000);
  assert.deepEqual(ended, []);
});

test('a mode switch reopens once the old stream closed, without ending the screen', () => {
  const { screen, streams, ended } = startSession({ mode: 'view' });
  screen.setMode('view');
  assert.equal(streams[0].disconnects, 0, 'the same mode keeps the stream');
  screen.setMode('control');
  assert.equal(streams[0].disconnects, 1);
  assert.equal(streams.length, 1, 'waits for the old stream to close');
  streams[0].end(1000);
  assert.equal(streams.length, 2);
  assert.equal(streams[1].url, 'ws://node/computers/cmp_1/desktop?mode=control');
  assert.equal(streams[1].viewer.viewOnly, false);
  assert.deepEqual(ended, []);
  streams[1].end(4502);
  assert.deepEqual(ended, ['removed']);
});

test('a mode switch reopens after its wait when the old stream does not close', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { screen, streams, ended } = startSession({ mode: 'view' });
  screen.setMode('control');
  assert.equal(streams.length, 1);
  t.mock.timers.tick(2_000);
  assert.equal(streams.length, 2);
  assert.equal(streams[1].url, 'ws://node/computers/cmp_1/desktop?mode=control');
  streams[0].end(1000);
  assert.equal(streams.length, 2, 'the late close does not reopen again');
  assert.deepEqual(ended, []);
});

test('closing during a mode switch opens nothing', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { screen, streams, ended } = startSession({ mode: 'view' });
  screen.setMode('control');
  screen.close();
  streams[0].end(1000);
  t.mock.timers.tick(2_000);
  assert.equal(streams.length, 1);
  assert.deepEqual(ended, []);
});

test('a second switch during the wait opens only the last mode', () => {
  const { screen, streams } = startSession({ mode: 'view' });
  screen.setMode('control');
  screen.setMode('view');
  streams[0].end(1000);
  assert.equal(streams.length, 2);
  assert.equal(streams[1].url, 'ws://node/computers/cmp_1/desktop?mode=view');
});

test('a mode listener hears each change once, at once, and none for the same mode or after close (autobyteus-986)', () => {
  const { screen, streams } = startSession({ mode: 'view' });
  const modes = [];
  const other = [];
  screen.onModeChanged((mode) => modes.push(mode));
  screen.onModeChanged((mode) => other.push(mode))();
  screen.setMode('view');
  screen.setMode('control');
  assert.deepEqual(modes, ['control'], 'before the old stream has closed');
  streams[0].end(1000);
  screen.setMode('view');
  assert.deepEqual(modes, ['control', 'view']);
  assert.deepEqual(other, []);
  screen.close();
  screen.setMode('control');
  assert.deepEqual(modes, ['control', 'view']);
});
