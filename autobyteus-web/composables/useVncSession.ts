import { computed, readonly, ref, shallowRef } from 'vue';
import RFB from '@novnc/novnc';
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore';
import { useNodeAccessStore } from '~/stores/nodeAccessStore';
import { isCredentialRefusalClose } from '~/utils/nodeCredentialRefusal';
import { getActiveRemoteAccessCredential } from '~/utils/remoteAccess/authorizedTransport';
import {
  desktopStreamUrl,
  viewerStateForClose,
  type DesktopMode,
  type DesktopStreamEnd,
  type DesktopTarget,
} from '~/utils/desktopStreamClient';

type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

/** The keys the phone's keyboard bridge sends besides text. */
export type DesktopKey = 'Enter' | 'Backspace' | 'Tab';

const KEYSYM_BY_KEY: Readonly<Record<DesktopKey, number>> = { Enter: 0xff0d, Backspace: 0xff08, Tab: 0xff09 };
/** noVNC gives up waiting for a closing socket after 3 s; a mode switch waits no longer than this. */
const MODE_SWITCH_CLOSE_WAIT_MS = 3500;
/** Fingers that are not there, set down and lifted to make noVNC read a touch as no gesture (`cancelTouch`). */
const MADE_UP_FINGERS = [-1, -2, -3, -4];

/**
 * The X11 keysym of a character: Latin-1 printable characters are their own keysym, every other
 * character is its Unicode keysym (`0x01000000 | codepoint`). Control characters have none.
 */
export function keysymForCodepoint(codepoint: number): number | null {
  if ((codepoint >= 0x20 && codepoint <= 0x7e) || (codepoint >= 0xa0 && codepoint <= 0xff)) return codepoint;
  if (codepoint < 0x20 || (codepoint >= 0x7f && codepoint < 0xa0)) return null;
  return 0x01000000 | codepoint;
}

/**
 * One viewer of a screen on the bound node (its node desktop or one computer's, also through an application's page):
 * the noVNC session and the WebSocket it runs on. The only file of the web app that knows noVNC.
 * The composable creates the socket and listens for its close itself (noVNC's own disconnect event
 * carries no close code), then hands the socket to noVNC as its channel. One socket and one RFB
 * per connection; a mode switch reconnects. The node enforces the mode; noVNC's `viewOnly` only
 * keeps the client from sending input. The agent's desktop is never resized: the picture scales.
 */
export function useVncSession(desktop: DesktopTarget) {
  const connectionStatus = ref<ConnectionStatus>('disconnected');
  /** How the last stream ended when the viewer did not end it; null otherwise. */
  const streamEnd = ref<DesktopStreamEnd | null>(null);
  const mode = ref<DesktopMode>('view');
  const rfb = shallowRef<RFB | null>(null);
  const container = shallowRef<HTMLElement | null>(null);
  /** The text last copied on the screen, as noVNC hands it over when it cannot write the local clipboard itself. */
  const remoteClipboardText = ref<string | null>(null);
  /** The current stream's socket, so a mode switch can wait for it to close. */
  let socketInUse: WebSocket | null = null;
  /** Cancels a mode switch that is still waiting for the old socket to close. */
  let cancelPendingSwitch: (() => void) | null = null;
  /** Whether a click or touch on the screen moves the keyboard focus to it, as noVNC does by itself. */
  let screenTakesFocus = true;

  const isConnected = computed(() => connectionStatus.value === 'connected');
  const isConnecting = computed(() => connectionStatus.value === 'connecting');

  const setContainer = (element: HTMLElement | null) => {
    container.value = element;
  };

  const applyViewportStrategy = (session: RFB) => {
    session.scaleViewport = true;
    session.clipViewport = false;
    session.resizeSession = false;
    session.viewOnly = mode.value === 'view';
  };

  /** Ends the current stream as the viewer's own action: no error state follows. */
  const dropSession = () => {
    const session = rfb.value;
    rfb.value = null;
    if (!session) return;
    try {
      session.disconnect();
    } catch (error) {
      console.warn('[vncSession] error during RFB disconnect:', error);
    }
  };

  const connect = (nextMode: DesktopMode = 'view') => {
    const target = container.value;
    if (!target || connectionStatus.value !== 'disconnected') return;

    mode.value = nextMode;
    streamEnd.value = null;
    connectionStatus.value = 'connecting';

    const endpoints = useWindowNodeContextStore().getBoundEndpoints();
    const url = desktopStreamUrl(endpoints, desktop, nextMode, getActiveRemoteAccessCredential());
    // Never the address: an application's page stream carries the page pass in it (autobyteus-986).
    console.info('[vncSession] connecting', { kind: desktop.kind, mode: nextMode });

    let lastClose: { code: number; reason: string } | null = null;
    let session: RFB;
    try {
      const socket = new WebSocket(url);
      socketInUse = socket;
      // Registered before noVNC sets its own `onclose`, so this runs first on every close.
      socket.addEventListener('close', (event) => {
        lastClose = { code: event.code, reason: event.reason };
      });
      session = new RFB(target, socket, { shared: true });
    } catch (error) {
      // The error's name alone: its text can quote the address.
      console.error('[vncSession] connection setup failed:', (error as Error | null)?.name ?? 'Error');
      connectionStatus.value = 'disconnected';
      streamEnd.value = viewerStateForClose({ code: 1006, reason: '' });
      return;
    }
    rfb.value = session;
    applyViewportStrategy(session);
    session.focusOnClick = screenTakesFocus;

    session.addEventListener('connect', () => {
      if (rfb.value !== session) return;
      applyViewportStrategy(session);
      connectionStatus.value = 'connected';
    });

    session.addEventListener('clipboard', (event) => {
      if (rfb.value !== session) return;
      remoteClipboardText.value = (event as CustomEvent<{ text: string }>).detail.text;
    });

    session.addEventListener('disconnect', () => {
      if (rfb.value !== session) return;
      rfb.value = null;
      remoteClipboardText.value = null;
      connectionStatus.value = 'disconnected';
      streamEnd.value = viewerStateForClose(lastClose ?? { code: 0, reason: '' },
        { desktopOwnerWindow: useNodeAccessStore().windowUsesOwnerCredential() });
      // autobyteus-661 CR-T6-004: this desktop's credential was revoked: the main process checks it and forgets it,
      // the same rule as a refused HTTP request (a phone has its own; nothing is reported there).
      if (lastClose && isCredentialRefusalClose(lastClose)) void useNodeAccessStore().reportWindowNodeRefused();
      console.info('[vncSession] stream ended', { code: lastClose?.code ?? null, state: streamEnd.value.state });
    });
  };

  const disconnect = () => {
    cancelPendingSwitch?.();
    cancelPendingSwitch = null;
    dropSession();
    remoteClipboardText.value = null;
    connectionStatus.value = 'disconnected';
    streamEnd.value = null;
  };

  /**
   * Reopens the stream in the other mode (the node fixes the mode per stream). The new stream opens
   * only once the old socket has closed, so a switch at the node's viewer limit is not refused.
   */
  const switchMode = (nextMode: DesktopMode) => {
    if (nextMode === mode.value && connectionStatus.value !== 'disconnected') return;
    const closing = socketInUse;
    disconnect();
    if (!closing || closing.readyState === WebSocket.CLOSED) {
      connect(nextMode);
      return;
    }
    mode.value = nextMode;
    connectionStatus.value = 'connecting';
    let done = false;
    const open = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      closing.removeEventListener('close', open);
      cancelPendingSwitch = null;
      connectionStatus.value = 'disconnected';
      connect(nextMode);
    };
    const timer = setTimeout(open, MODE_SWITCH_CLOSE_WAIT_MS);
    closing.addEventListener('close', open);
    cancelPendingSwitch = () => {
      done = true;
      clearTimeout(timer);
      closing.removeEventListener('close', open);
    };
  };

  const sendKeysym = (keysym: number) => {
    const session = rfb.value;
    if (!session || mode.value !== 'control' || connectionStatus.value !== 'connected') return;
    session.sendKey(keysym, null, true);
    session.sendKey(keysym, null, false);
  };

  /** Types text on the screen in Control (no-op in View only); `\n` is Enter and `\t` is Tab. */
  const typeText = (text: string) => {
    for (const character of text) {
      if (character === '\n') pressKey('Enter');
      else if (character === '\t') pressKey('Tab');
      else {
        const keysym = keysymForCodepoint(character.codePointAt(0)!);
        if (keysym !== null) sendKeysym(keysym);
      }
    }
  };

  /** Puts text on the screen's clipboard in Control; false when it was not sent (View only, not connected). */
  const sendClipboardText = (text: string): boolean => {
    const session = rfb.value;
    if (!session || mode.value !== 'control' || connectionStatus.value !== 'connected') return false;
    session.clipboardPasteFrom(text);
    return true;
  };

  /** Presses one key on the screen in Control (no-op in View only). */
  const pressKey = (key: DesktopKey) => sendKeysym(KEYSYM_BY_KEY[key]);

  /**
   * Says whether a click or touch on the screen may move the keyboard focus to it, for the running stream and every
   * later one. The phone viewer says no while its keyboard field has the focus (autobyteus-986).
   */
  const setScreenTakesFocus = (takes: boolean) => {
    screenTakesFocus = takes;
    if (rfb.value) rfb.value.focusOnClick = takes;
  };

  /** noVNC's canvas, where it listens for touches and the wheel; null when no stream is in Control. */
  const controlCanvas = (): HTMLCanvasElement | null =>
    rfb.value && mode.value === 'control' ? container.value?.querySelector('canvas') ?? null : null;

  /**
   * Makes noVNC give up a finger it was told of, without a click (autobyteus-986: the viewer takes the gesture). Four
   * made-up fingers join it, which noVNC reads as no gesture, and all five are lifted; a drag already running ends
   * where it is. Only for a finger noVNC saw start: it throws on the end of one it never saw.
   */
  const cancelTouch = (identifier: number) => {
    const canvas = controlCanvas();
    if (!canvas) return;
    const tell = (type: 'touchstart' | 'touchend', identifiers: number[]) => canvas.dispatchEvent(Object.assign(
      new Event(type, { cancelable: true }),
      { changedTouches: identifiers.map((id) => ({ identifier: id, clientX: 0, clientY: 0 })) },
    ));
    tell('touchstart', MADE_UP_FINGERS);
    tell('touchend', [identifier, ...MADE_UP_FINGERS]);
  };

  /** Scrolls the screen at a client point, as a mouse wheel there (no-op in View only). */
  const scrollAt = (point: { x: number; y: number }, deltaX: number, deltaY: number) => {
    controlCanvas()?.dispatchEvent(new WheelEvent('wheel', {
      clientX: point.x, clientY: point.y, deltaX, deltaY, cancelable: true,
    }));
  };

  /** Re-applies the scale-to-fit strategy after the tile changes size (for example Maximize). */
  const refreshViewport = () => {
    const session = rfb.value;
    if (!session) return;
    applyViewportStrategy(session);
    window.dispatchEvent(new Event('resize'));
  };

  return {
    connectionStatus,
    streamEnd,
    mode,
    isConnected,
    isConnecting,
    setContainer,
    connect,
    disconnect,
    switchMode,
    refreshViewport,
    typeText,
    pressKey,
    remoteClipboardText: readonly(remoteClipboardText),
    sendClipboardText,
    cancelTouch,
    scrollAt,
    setScreenTakesFocus,
  };
}
