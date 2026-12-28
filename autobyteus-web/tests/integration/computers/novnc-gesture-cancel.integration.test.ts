import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVncSession } from '~/composables/useVncSession';
import { NODE_DESKTOP_TARGET } from '~/utils/desktopStreamClient';

/**
 * autobyteus-986 DS-004: `cancelTouch` makes noVNC give up a finger it was told of, without a click, so that the next
 * tap still counts. It relies on how noVNC's own gesture reader settles touches, so it is checked against the installed
 * one (the package exports only `core/rfb.js`, hence the path).
 */
vi.mock('@novnc/novnc', () => ({
  default: class {
    viewOnly = false;
    scaleViewport = false;
    clipViewport = false;
    resizeSession = false;
    addEventListener() {}
    disconnect() {}
  },
}));
vi.mock('~/stores/windowNodeContextStore', () => ({
  useWindowNodeContextStore: () => ({ getBoundEndpoints: () => ({ nodeDesktopWs: 'ws://node-a.example:8001/ws/node-desktop' }) }),
}));
vi.mock('~/stores/nodeAccessStore', () => ({ useNodeAccessStore: () => ({ windowUsesOwnerCredential: () => false }) }));
vi.mock('~/utils/remoteAccess/authorizedTransport', () => ({ getActiveRemoteAccessCredential: () => null }));

const require = createRequire(import.meta.url);
const gestureHandlerPath = path.resolve(path.dirname(require.resolve('@novnc/novnc')), 'input', 'gesturehandler.js');

type GestureHandler = { attach(target: HTMLElement): void; detach(): void };

const gestureNames: Record<number, string> = { 1: 'onetap', 2: 'twotap', 4: 'threetap', 8: 'drag', 16: 'longpress', 32: 'twodrag', 64: 'pinch' };

describe('noVNC gesture handling and the viewer taking a gesture', () => {
  let handler: GestureHandler;
  let canvas: HTMLCanvasElement;
  let session: ReturnType<typeof useVncSession>;
  /** What noVNC would act on: a tap is a click, a drag holds the button, a long press holds the right one. */
  let gestures: string[];

  const touch = (type: 'touchstart' | 'touchmove' | 'touchend', identifier: number, clientX = 100, clientY = 100) => {
    canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { changedTouches: [{ identifier, clientX, clientY }] }));
  };
  const tap = (identifier: number) => {
    touch('touchstart', identifier);
    touch('touchend', identifier);
  };
  const CLICK = ['gesturestart onetap', 'gestureend onetap'];

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.stubGlobal('WebSocket', class { addEventListener() {} });
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const container = document.createElement('div');
    canvas = container.appendChild(document.createElement('canvas'));
    session = useVncSession(NODE_DESKTOP_TARGET);
    session.setContainer(container);
    session.connect('control');

    const { default: NoVncGestureHandler } = await import(/* @vite-ignore */ gestureHandlerPath);
    handler = new NoVncGestureHandler() as GestureHandler;
    handler.attach(canvas);
    gestures = [];
    for (const type of ['gesturestart', 'gestureend']) {
      canvas.addEventListener(type, (event) => gestures.push(`${type} ${gestureNames[(event as CustomEvent<{ type: string | number }>).detail.type as number] ?? (event as CustomEvent).detail.type}`));
    }
  });
  afterEach(() => {
    handler.detach();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('a finger lifted at once is a click (what must not happen to a taken gesture)', () => {
    tap(7);
    expect(gestures).toEqual(CLICK);
  });

  it.each([0, 400])('gives up a finger held for %i ms without a click, and the next tap counts', (heldFor) => {
    touch('touchstart', 7);
    vi.advanceTimersByTime(heldFor);
    session.cancelTouch(7);
    vi.advanceTimersByTime(2000);
    expect(gestures).toEqual([]);

    tap(8);
    expect(gestures).toEqual(CLICK);
  });

  it.each([
    ['drag', () => { touch('touchmove', 7, 200, 100); }],
    ['longpress', () => { vi.advanceTimersByTime(1100); }],
  ])('ends a %s already running, and the next tap counts', (gesture, run) => {
    touch('touchstart', 7);
    run();
    expect(gestures).toEqual([`gesturestart ${gesture}`]);

    session.cancelTouch(7);
    expect(gestures).toEqual([`gesturestart ${gesture}`, `gestureend ${gesture}`]);

    gestures.length = 0;
    tap(8);
    expect(gestures).toEqual(CLICK);
  });
});
