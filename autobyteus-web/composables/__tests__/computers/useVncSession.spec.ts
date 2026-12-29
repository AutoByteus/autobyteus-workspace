import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RFB from '@novnc/novnc';
import { keysymForCodepoint, useVncSession } from '../../useVncSession';
import { NODE_DESKTOP_TARGET } from '~/utils/desktopStreamClient';

const calls: string[] = [];
const credential = { value: null as string | null };

class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  static CLOSED = 3;
  readyState = 1;
  private closeListeners: Array<(event: { code: number; reason: string }) => void> = [];
  constructor(readonly url: string) {
    calls.push(`WebSocket ${url}`);
    FakeWebSocket.instances.push(this);
  }
  addEventListener(event: string, listener: (event: { code: number; reason: string }) => void) {
    calls.push(`socket.addEventListener ${event}`);
    if (event === 'close') this.closeListeners.push(listener);
  }
  removeEventListener(event: string, listener: (event: { code: number; reason: string }) => void) {
    if (event === 'close') this.closeListeners = this.closeListeners.filter((existing) => existing !== listener);
  }
  fireClose(code: number, reason = '') {
    this.readyState = FakeWebSocket.CLOSED;
    [...this.closeListeners].forEach((listener) => listener({ code, reason }));
  }
}

interface MockRfb {
  socket: FakeWebSocket;
  viewOnly: boolean;
  resizeSession: boolean;
  scaleViewport: boolean;
  clipViewport: boolean;
  focusOnClick: boolean;
  resizeSessionWrites: boolean[];
  disconnect: ReturnType<typeof vi.fn>;
  sendKey: ReturnType<typeof vi.fn>;
  clipboardPasteFrom: ReturnType<typeof vi.fn>;
  emit: (event: string, detail?: unknown) => void;
}

vi.mock('@novnc/novnc', () => {
  class MockRFB {
    viewOnly = true;
    scaleViewport = false;
    clipViewport = true;
    focusOnClick = true;
    resizeSessionWrites: boolean[] = [];
    private resize = false;
    disconnect = vi.fn();
    sendKey = vi.fn();
    clipboardPasteFrom = vi.fn();
    private listeners = new Map<string, Array<(event?: unknown) => void>>();
    constructor(_target: HTMLElement, readonly socket: unknown, readonly options: unknown) {}
    get resizeSession() { return this.resize; }
    set resizeSession(value: boolean) {
      this.resizeSessionWrites.push(value);
      this.resize = value;
    }
    addEventListener(event: string, listener: (event?: unknown) => void) {
      this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
    }
    emit(event: string, detail?: unknown) {
      (this.listeners.get(event) ?? []).forEach((listener) => listener({ detail }));
    }
  }
  const constructor = vi.fn((target: HTMLElement, socket: unknown, options: unknown) => {
    (globalThis as any).__calls.push('new RFB');
    const instance = new MockRFB(target, socket, options);
    (globalThis as any).__rfbs.push(instance);
    return instance;
  });
  return { default: constructor };
});

vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({
    getBoundEndpoints: () => ({
      nodeDesktopWs: 'ws://node-a.example:8001/ws/node-desktop',
      computerDesktopWs: 'ws://node-a.example:8001/ws/computer-desktop',
    }),
  }),
}));

const reportWindowNodeRefused = vi.fn(async () => undefined);
const desktopOwnerWindow = { value: false };
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ reportWindowNodeRefused, windowUsesOwnerCredential: () => desktopOwnerWindow.value }) }));

vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({
  getActiveRemoteAccessCredential: () => credential.value,
}));

const rfbs = () => (globalThis as any).__rfbs as MockRfb[];

const createContainer = () => {
  const element = document.createElement('div');
  Object.defineProperty(element, 'offsetWidth', { configurable: true, value: 1200 });
  Object.defineProperty(element, 'offsetHeight', { configurable: true, value: 800 });
  return element;
};

const connectedSession = (mode: 'view' | 'control' = 'view') => {
  const session = useVncSession(NODE_DESKTOP_TARGET);
  session.setContainer(createContainer());
  session.connect(mode);
  const rfb = rfbs().at(-1)!;
  rfb.emit('connect');
  return { session, rfb };
};

describe('useVncSession', () => {
  beforeEach(() => {
    (globalThis as any).__calls = calls;
    (globalThis as any).__rfbs = [];
    calls.length = 0;
    credential.value = null;
    FakeWebSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeWebSocket);
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.mocked(RFB).mockClear();
  });

  it('creates the stream socket, registers its close listener, then hands the socket to noVNC', () => {
    const container = createContainer();
    const session = useVncSession(NODE_DESKTOP_TARGET);
    session.setContainer(container);
    session.connect();

    expect(calls).toEqual([
      'WebSocket ws://node-a.example:8001/ws/node-desktop?mode=view',
      'socket.addEventListener close',
      'new RFB',
    ]);
    expect(RFB).toHaveBeenCalledWith(container, FakeWebSocket.instances[0], { shared: true });
    expect(session.connectionStatus.value).toBe('connecting');
  });

  it("opens a computer's screen on the computer route (autobyteus-739)", () => {
    const session = useVncSession({ kind: 'computer', computerId: 'cmp_0a1b2c3d4e' });
    session.setContainer(createContainer());
    session.connect();
    expect(FakeWebSocket.instances[0]!.url).toBe('ws://node-a.example:8001/ws/computer-desktop?computerId=cmp_0a1b2c3d4e&mode=view');
  });

  it('adds the phone credential to the stream URL when one is active', () => {
    credential.value = 'mra_phone';
    const session = useVncSession(NODE_DESKTOP_TARGET);
    session.setContainer(createContainer());
    session.connect('control');
    expect(FakeWebSocket.instances[0]!.url)
      .toBe('ws://node-a.example:8001/ws/node-desktop?mode=control&access_token=mra_phone');
  });

  describe("an application's computer (autobyteus-986): the page pass is in its stream address", () => {
    const streamUrl = 'ws://node-a.example:8001/ws/application-pages/app-a/PAGEPASS/computers/cmp_0a1b2c3d4e/desktop';
    const target = { kind: 'application-computer', streamUrl } as const;
    const logged = () => JSON.stringify([vi.mocked(console.info).mock.calls, vi.mocked(console.error).mock.calls]);

    it('opens the given address with the mode and no access token, and logs only its kind and mode', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      credential.value = 'mra_phone';
      const session = useVncSession(target);
      session.setContainer(createContainer());
      session.connect('control');

      expect(FakeWebSocket.instances[0]!.url).toBe(`${streamUrl}?mode=control`);
      expect(console.info).toHaveBeenCalledWith('[vncSession] connecting', { kind: 'application-computer', mode: 'control' });
      expect(logged()).not.toContain('PAGEPASS');
    });

    it('names a failed setup by the error\'s name alone, whose text can quote the address', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      vi.stubGlobal('WebSocket', class {
        constructor(url: string) { throw new SyntaxError(`'${url}' is not a valid URL`); }
      });
      const session = useVncSession(target);
      session.setContainer(createContainer());
      session.connect();

      expect(session.streamEnd.value?.state).toBe('unreachable');
      expect(console.error).toHaveBeenCalledWith('[vncSession] connection setup failed:', 'SyntaxError');
      expect(logged()).not.toContain('PAGEPASS');
    });
  });

  it('starts in View only, scales to fit and never resizes the agent desktop', () => {
    const { session, rfb } = connectedSession();
    session.refreshViewport();

    expect(session.connectionStatus.value).toBe('connected');
    expect(session.mode.value).toBe('view');
    expect(rfb.viewOnly).toBe(true);
    expect(rfb.scaleViewport).toBe(true);
    expect(rfb.clipViewport).toBe(false);
    expect(rfb.resizeSessionWrites.length).toBeGreaterThan(0);
    expect(rfb.resizeSessionWrites.every((value) => value === false)).toBe(true);
  });

  it('switches mode by reconnecting: a new socket and RFB in the other mode', () => {
    const { session, rfb: viewRfb } = connectedSession();

    session.switchMode('control');
    // The new stream waits for the old socket to close (a switch at the viewer limit is not refused).
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(session.connectionStatus.value).toBe('connecting');
    viewRfb.socket.fireClose(1005);
    const controlRfb = rfbs().at(-1)!;
    expect(viewRfb.disconnect).toHaveBeenCalledTimes(1);
    expect(controlRfb).not.toBe(viewRfb);
    expect(FakeWebSocket.instances.map((socket) => socket.url)).toEqual([
      'ws://node-a.example:8001/ws/node-desktop?mode=view',
      'ws://node-a.example:8001/ws/node-desktop?mode=control',
    ]);
    expect(controlRfb.viewOnly).toBe(false);
    controlRfb.emit('connect');
    expect(session.mode.value).toBe('control');
    expect(controlRfb.resizeSessionWrites.every((value) => value === false)).toBe(true);

    session.switchMode('view');
    controlRfb.socket.fireClose(1005);
    expect(rfbs().at(-1)!.viewOnly).toBe(true);
    // The ended streams' late disconnect events change nothing.
    viewRfb.emit('disconnect');
    controlRfb.emit('disconnect');
    expect(session.connectionStatus.value).toBe('connecting');
    expect(session.streamEnd.value).toBeNull();
  });

  it('shows no error when the viewer ends the stream itself', () => {
    const { session, rfb } = connectedSession();
    session.disconnect();
    rfb.socket.fireClose(1005);
    rfb.emit('disconnect');

    expect(rfb.disconnect).toHaveBeenCalledTimes(1);
    expect(session.connectionStatus.value).toBe('disconnected');
    expect(session.streamEnd.value).toBeNull();
  });

  describe('maps how the node closed the stream (D-7)', () => {
    const tile = 'workspace.components.workspace.tools.DesktopTile';
    it.each([
      [4401, 'REMOTE_ACCESS_AUTH_INVALID', 'not-allowed', `${tile}.not_allowed`],
      [4403, 'REMOTE_ACCESS_DEVICE_REVOKED', 'not-allowed', `${tile}.not_allowed`],
      [4404, 'NODE_DESKTOP_UNAVAILABLE', 'unavailable', `${tile}.no_shared_desktop`],
      [4404, 'REMOTE_ACCESS_ROUTE_UNSUPPORTED', 'not-allowed', `${tile}.not_allowed`],
      [4502, 'NODE_DESKTOP_DISCONNECTED', 'disconnected', `${tile}.desktop_disconnected`],
      [4400, 'NODE_DESKTOP_VIEWER_PROTOCOL', 'disconnected', `${tile}.connection_refused`],
      // The node already serves its maximum of viewers (REQ-019).
      [4429, 'NODE_DESKTOP_TOO_MANY_VIEWERS', 'too-many', `${tile}.too_many_viewers`],
      [1006, '', 'unreachable', `${tile}.cannot_reach_node`],
      [1000, '', 'closed', `${tile}.disconnected`],
      [1001, '', 'closed', `${tile}.disconnected`],
      // A server shutdown closes viewers without a status code (AC-011).
      [1005, '', 'disconnected', `${tile}.desktop_disconnected`],
      // A code the table does not list still offers Reconnect.
      [1011, 'internal', 'disconnected', `${tile}.desktop_disconnected`],
    ])('%i %s → %s', (code, reason, state, messageKey) => {
      const { session, rfb } = connectedSession();
      rfb.socket.fireClose(code, reason);
      rfb.emit('disconnect');

      expect(session.connectionStatus.value).toBe('disconnected');
      expect(session.streamEnd.value).toEqual({ state, messageKey });
    });

    it('autobyteus-661 CR-T6-004: a revoked credential is reported (the main process checks and forgets it); other closes are not', () => {
      reportWindowNodeRefused.mockClear();
      for (const [code, reason] of [[4403, 'REMOTE_ACCESS_DEVICE_REVOKED'], [4404, 'NODE_DESKTOP_UNAVAILABLE'], [1006, '']] as const) {
        const { rfb } = connectedSession();
        rfb.socket.fireClose(code, reason);
        rfb.emit('disconnect');
      }
      expect(reportWindowNodeRefused).not.toHaveBeenCalled();
      const { session, rfb } = connectedSession();
      rfb.socket.fireClose(4403, 'NODE_CREDENTIAL_REVOKED');
      rfb.emit('disconnect');
      expect(session.streamEnd.value).toEqual({ state: 'not-allowed', messageKey: `${tile}.needs_connecting` });
      expect(reportWindowNodeRefused).toHaveBeenCalledTimes(1);
    });

    it('autobyteus-661 CR-T6-005: a desktop window on a remote node reads 4401 REQUIRED as needing connecting, without a report', () => {
      reportWindowNodeRefused.mockClear();
      desktopOwnerWindow.value = true;
      try {
        const { session, rfb } = connectedSession();
        rfb.socket.fireClose(4401, 'NODE_CREDENTIAL_REQUIRED');
        rfb.emit('disconnect');
        expect(session.streamEnd.value).toEqual({ state: 'not-allowed', messageKey: `${tile}.needs_connecting` });
        expect(reportWindowNodeRefused).not.toHaveBeenCalled();
      } finally {
        desktopOwnerWindow.value = false;
      }
    });

    it('maps a refusal while connecting the same way', () => {
      const session = useVncSession(NODE_DESKTOP_TARGET);
      session.setContainer(createContainer());
      session.connect();
      const rfb = rfbs()[0]!;
      rfb.socket.fireClose(4404, 'NODE_DESKTOP_UNAVAILABLE');
      rfb.emit('disconnect');
      expect(session.streamEnd.value?.state).toBe('unavailable');
    });
  });

  it('opens the new mode after 3.5 s even if the old socket never reports its close', () => {
    vi.useFakeTimers();
    try {
      const { session } = connectedSession();
      session.switchMode('control');
      expect(FakeWebSocket.instances).toHaveLength(1);
      vi.advanceTimersByTime(3500);
      expect(FakeWebSocket.instances.at(-1)!.url).toBe('ws://node-a.example:8001/ws/node-desktop?mode=control');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a Disconnect during a waiting mode switch cancels it', () => {
    const { session, rfb } = connectedSession();
    session.switchMode('control');
    session.disconnect();
    rfb.socket.fireClose(1005);
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(session.connectionStatus.value).toBe('disconnected');
  });

  describe('keyboard (REQ-S3-2)', () => {
    it('maps Latin-1 characters to themselves and every other character to its Unicode keysym', () => {
      expect(keysymForCodepoint('a'.codePointAt(0)!)).toBe(0x61);
      expect(keysymForCodepoint('~'.codePointAt(0)!)).toBe(0x7e);
      expect(keysymForCodepoint(' '.codePointAt(0)!)).toBe(0x20);
      expect(keysymForCodepoint('é'.codePointAt(0)!)).toBe(0xe9);
      expect(keysymForCodepoint('€'.codePointAt(0)!)).toBe(0x010020ac);
      expect(keysymForCodepoint('中'.codePointAt(0)!)).toBe(0x01004e2d);
      expect(keysymForCodepoint('😀'.codePointAt(0)!)).toBe(0x0101f600);
      for (const control of [0x00, 0x0a, 0x1f, 0x7f, 0x9f]) expect(keysymForCodepoint(control)).toBeNull();
    });

    it('sends each character as a press and a release, with Enter, Backspace and Tab, in Control', () => {
      const { session, rfb } = connectedSession('control');
      session.typeText('aé\n');
      session.pressKey('Backspace');
      session.pressKey('Tab');
      expect(rfb.sendKey.mock.calls).toEqual([
        [0x61, null, true], [0x61, null, false],
        [0xe9, null, true], [0xe9, null, false],
        [0xff0d, null, true], [0xff0d, null, false],
        [0xff08, null, true], [0xff08, null, false],
        [0xff09, null, true], [0xff09, null, false],
      ]);
    });

    it('sends nothing in View only or before the stream is connected', () => {
      const { session, rfb } = connectedSession('view');
      session.typeText('abc');
      session.pressKey('Enter');
      expect(rfb.sendKey).not.toHaveBeenCalled();

      const pending = useVncSession(NODE_DESKTOP_TARGET);
      pending.setContainer(createContainer());
      pending.connect('control');
      pending.typeText('x');
      expect(rfbs().at(-1)!.sendKey).not.toHaveBeenCalled();
    });
  });

  it('reconnects with a fresh socket in View only by default', () => {
    const { session, rfb } = connectedSession('control');
    rfb.socket.fireClose(4502, 'NODE_DESKTOP_DISCONNECTED');
    rfb.emit('disconnect');

    session.connect();
    expect(FakeWebSocket.instances.at(-1)!.url).toBe('ws://node-a.example:8001/ws/node-desktop?mode=view');
    expect(session.streamEnd.value).toBeNull();
    expect(rfbs().at(-1)!.viewOnly).toBe(true);
  });

  describe('two fingers in Control (autobyteus-986)', () => {
    const withCanvas = (mode: 'view' | 'control') => {
      const session = useVncSession(NODE_DESKTOP_TARGET);
      const container = createContainer();
      const canvas = container.appendChild(document.createElement('canvas'));
      const events: Event[] = [];
      for (const type of ['wheel', 'touchstart', 'touchend']) canvas.addEventListener(type, (event) => events.push(event));
      session.setContainer(container);
      session.connect(mode);
      rfbs().at(-1)!.emit('connect');
      return { session, events };
    };

    it('scrolls at a client point as a mouse wheel there, and settles a finger with made-up ones around it', () => {
      // happy-dom's WheelEvent is not a MouseEvent and drops the pointer's place; a browser's keeps it.
      vi.stubGlobal('WheelEvent', class extends MouseEvent {
        readonly deltaX: number;
        readonly deltaY: number;
        constructor(type: string, init: WheelEventInit) {
          super(type, init);
          this.deltaX = init.deltaX ?? 0;
          this.deltaY = init.deltaY ?? 0;
        }
      });
      const { session, events } = withCanvas('control');
      session.scrollAt({ x: 150, y: 100 }, 4, -50);
      const wheel = events[0] as WheelEvent;
      expect([wheel.type, wheel.clientX, wheel.clientY, wheel.deltaX, wheel.deltaY]).toEqual(['wheel', 150, 100, 4, -50]);

      events.length = 0;
      session.cancelTouch(7);
      const identifiers = events.map((event) => [event.type, (event as unknown as TouchEvent).changedTouches].map(
        (part) => (typeof part === 'string' ? part : Array.from(part, (touch) => touch.identifier))));
      expect(identifiers).toEqual([['touchstart', [-1, -2, -3, -4]], ['touchend', [7, -1, -2, -3, -4]]]);
    });

    it('does neither in View only', () => {
      const { session, events } = withCanvas('view');
      session.scrollAt({ x: 150, y: 100 }, 0, 50);
      session.cancelTouch(7);
      expect(events).toEqual([]);
    });
  });

  describe('whether a touch on the screen takes the keyboard focus (autobyteus-986 CR-003)', () => {
    it('lets it, as noVNC does by itself, until told otherwise', () => {
      const { session, rfb } = connectedSession('control');
      expect(rfb.focusOnClick).toBe(true);
      session.setScreenTakesFocus(false);
      expect(rfb.focusOnClick).toBe(false);
      session.setScreenTakesFocus(true);
      expect(rfb.focusOnClick).toBe(true);
    });

    it('keeps what it was told on the running stream and on every later one', () => {
      const { session, rfb } = connectedSession('control');
      session.setScreenTakesFocus(false);
      session.refreshViewport();
      rfb.emit('connect');
      expect(rfb.focusOnClick).toBe(false);

      rfb.socket.fireClose(4502, 'NODE_DESKTOP_DISCONNECTED');
      rfb.emit('disconnect');
      session.connect('control');
      expect(rfbs().at(-1)).not.toBe(rfb);
      expect(rfbs().at(-1)!.focusOnClick).toBe(false);
    });
  });

  describe('clipboard (autobyteus-426 REQ-005)', () => {
    it('keeps the text the node desktop last copied until the stream ends', () => {
      const { session, rfb } = connectedSession('control');
      expect(session.remoteClipboardText.value).toBeNull();
      rfb.emit('clipboard', { text: 'first' });
      rfb.emit('clipboard', { text: 'from the desktop' });
      expect(session.remoteClipboardText.value).toBe('from the desktop');

      rfb.emit('disconnect');
      expect(session.remoteClipboardText.value).toBeNull();
    });

    it('forgets it when the viewer disconnects or switches mode', () => {
      const { session, rfb } = connectedSession('control');
      rfb.emit('clipboard', { text: 'copied' });
      session.disconnect();
      expect(session.remoteClipboardText.value).toBeNull();
    });

    it('sends text to the desktop clipboard only in Control while connected', () => {
      const view = connectedSession('view');
      expect(view.session.sendClipboardText('nope')).toBe(false);
      expect(view.rfb.clipboardPasteFrom).not.toHaveBeenCalled();

      const control = connectedSession('control');
      expect(control.session.sendClipboardText('hello desktop')).toBe(true);
      expect(control.rfb.clipboardPasteFrom).toHaveBeenCalledWith('hello desktop');

      control.rfb.emit('disconnect');
      expect(control.session.sendClipboardText('late')).toBe(false);
      expect(control.rfb.clipboardPasteFrom).toHaveBeenCalledTimes(1);
    });
  });
});
