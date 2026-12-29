import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { computed, ref } from 'vue';
import { NODE_DESKTOP_TARGET, type DesktopMode, type DesktopStreamEnd } from '~/utils/desktopStreamClient';

const session = vi.hoisted(() => ({ current: null as any }));
vi.mock('~/composables/useVncSession', () => ({ useVncSession: () => session.current }));

import MobileDesktopViewer from '../MobileDesktopViewer.vue';
import { createMobileTestRouter } from '~/composables/mobile/__tests__/mobileTestRouter';
import { DOUBLE_TAP_MS } from '~/composables/usePictureZoom';

const SENTINEL = '_'.repeat(32);

const makeSession = () => {
  const connectionStatus = ref<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const mode = ref<'view' | 'control'>('view');
  const streamEnd = ref<DesktopStreamEnd | null>(null);
  return {
    connectionStatus,
    mode,
    streamEnd,
    isConnected: computed(() => connectionStatus.value === 'connected'),
    isConnecting: computed(() => connectionStatus.value === 'connecting'),
    setContainer: vi.fn(),
    refreshViewport: vi.fn(),
    connect: vi.fn((next: 'view' | 'control' = 'view') => { mode.value = next; connectionStatus.value = 'connecting'; }),
    disconnect: vi.fn(() => { connectionStatus.value = 'disconnected'; }),
    switchMode: vi.fn((next: 'view' | 'control') => { mode.value = next; connectionStatus.value = 'connected'; }),
    typeText: vi.fn(),
    pressKey: vi.fn(),
    remoteClipboardText: ref<string | null>(null),
    sendClipboardText: vi.fn(() => true),
    cancelTouch: vi.fn(),
    scrollAt: vi.fn(),
    setScreenTakesFocus: vi.fn(),
  };
};

const mountView = async (query: Record<string, string> = { screen: 'desktop' }, props: { title?: string; firstMode?: DesktopMode } = {}) => {
  const router = await createMobileTestRouter({ screen: 'run' });
  await router.push({ path: '/mobile', query });
  const wrapper = mount(MobileDesktopViewer, {
    props: { target: NODE_DESKTOP_TARGET, title: 'Node desktop', ...props },
    attachTo: document.body,
    global: { plugins: [router], stubs: { Icon: true } },
  });
  await flushPromises();
  return { router, wrapper };
};

const inControl = async () => {
  const view = await mountView();
  session.current.mode.value = 'control';
  session.current.connectionStatus.value = 'connected';
  await flushPromises();
  return view;
};

describe('MobileDesktopViewer', () => {
  beforeEach(() => {
    session.current = makeSession();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(225);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('opens View only and fitted, with the gesture layer and no keyboard (REQ-014, REQ-015)', async () => {
    const { wrapper } = await mountView();
    expect(session.current.connect).toHaveBeenCalledWith('view');
    session.current.connectionStatus.value = 'connected';
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-desktop-viewer"]').attributes('data-mode')).toBe('view');
    expect(wrapper.find('[data-testid="mobile-desktop-viewer-gestures"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="mobile-desktop-viewer-keyboard"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="mobile-desktop-viewer-keyboard-input"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="mobile-desktop-viewer-status"]').text()).toBe('Connected · View only');
  });

  it("is titled as told, and opens its first stream in the mode asked for (an application's Take over)", async () => {
    const { wrapper } = await mountView({ screen: 'desktop' }, { title: 'Computer Desk', firstMode: 'control' });
    expect(wrapper.get('[data-testid="mobile-screen-title"]').text()).toBe('Computer Desk');
    expect(session.current.connect).toHaveBeenCalledExactlyOnceWith('control');
  });

  it('switches to Control only by the switch: the gesture layer goes, Keyboard comes', async () => {
    const { wrapper } = await mountView();
    session.current.connectionStatus.value = 'connected';
    await flushPromises();
    await wrapper.get('[data-testid="mobile-desktop-viewer-mode"]').trigger('click');
    expect(session.current.switchMode).toHaveBeenCalledWith('control');
    await flushPromises();
    expect(wrapper.find('[data-testid="mobile-desktop-viewer-gestures"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="mobile-desktop-viewer-keyboard"]').exists()).toBe(true);
    expect(wrapper.get('[data-testid="mobile-desktop-viewer-mode"]').attributes('aria-pressed')).toBe('true');
  });

  // autobyteus-525 DEC-008: in Control, Keyboard and Clipboard sit at the status row's end, after the status text; the
  // bar keeps ←, the title, the mode switch and full screen, so it fits a 360 px phone at every Text size.
  it('in Control, Keyboard and Clipboard are at the end of the status row, not in the bar', async () => {
    const { wrapper } = await mountView();
    session.current.connectionStatus.value = 'connected';
    session.current.mode.value = 'control';
    await flushPromises();
    const ids = (selector: string) => wrapper.get(selector).findAll('[data-testid]').map((element) => element.attributes('data-testid'));
    expect(ids('[data-testid="mobile-desktop-viewer-status-bar"]')).toEqual(
      ['mobile-desktop-viewer-status', 'mobile-desktop-viewer-keyboard', 'mobile-desktop-viewer-clipboard-open']);
    expect(ids('[data-testid="mobile-screen-bar"]')).toEqual(
      ['mobile-screen-back', 'mobile-screen-title', 'mobile-desktop-viewer-mode', 'mobile-desktop-viewer-full-screen']);
    expect(wrapper.get('[data-testid="mobile-desktop-viewer-status"]').classes()).toEqual(expect.arrayContaining(['min-w-0', 'flex-1', 'truncate']));
  });

  it('shows "too many viewers" with Retry, which opens View only (AC-021)', async () => {
    const { wrapper } = await mountView();
    session.current.connectionStatus.value = 'disconnected';
    session.current.streamEnd.value = { state: 'too-many', messageKey: 'workspace.components.workspace.tools.DesktopTile.too_many_viewers' };
    await flushPromises();
    expect(wrapper.get('[data-testid="mobile-desktop-viewer-status"]').text()).toBe('Too many viewers on this node right now');
    const retry = wrapper.get('[data-testid="mobile-desktop-viewer-connect"]');
    expect(retry.text()).toBe('Retry');
    session.current.connect.mockClear();
    await retry.trigger('click');
    expect(session.current.connect).toHaveBeenCalledWith('view');
  });

  // Who opened the viewer acts on why it ended: a phone's credential is checked when the node refuses the stream
  // (autobyteus-986 AC-007), the computers are asked again when one is gone or disconnected (autobyteus-996).
  it('says why the stream ended, each time one ends', async () => {
    const { wrapper } = await mountView();
    const end = async (state: DesktopStreamEnd['state']) => {
      session.current.streamEnd.value = { state, messageKey: 'workspace.components.workspace.tools.DesktopTile.not_allowed' };
      await flushPromises();
    };
    expect(wrapper.emitted('stream-ended')).toBeUndefined();
    await end('disconnected');
    await end('gone');
    await end('not-allowed');
    expect(wrapper.emitted('stream-ended')!.map((event) => (event[0] as DesktopStreamEnd).state))
      .toEqual(['disconnected', 'gone', 'not-allowed']);
  });

  describe('keyboard bridge (REQ-S3-2, AR-S3-009)', () => {
    const input = (wrapper: Awaited<ReturnType<typeof inControl>>['wrapper']) =>
      wrapper.get('[data-testid="mobile-desktop-viewer-keyboard-input"]').element as HTMLTextAreaElement;
    const type = async (element: HTMLTextAreaElement, value: string, caret = value.length) => {
      element.value = value;
      element.setSelectionRange(caret, caret);
      element.dispatchEvent(new Event('input'));
      await flushPromises();
    };

    it('opens the keyboard on the hidden input, reset to the sentinel with the caret at its end', async () => {
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-keyboard"]').trigger('click');
      const element = input(wrapper);
      expect(document.activeElement).toBe(element);
      expect(element.value).toBe(SENTINEL);
      expect(element.selectionStart).toBe(SENTINEL.length);
      expect(element.getAttribute('autocapitalize')).toBe('off');
      expect(element.getAttribute('autocorrect')).toBe('off');
    });

    it('sends typed text and Enter, then Backspace after a reset, and repeated Backspace', async () => {
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-keyboard"]').trigger('click');
      const element = input(wrapper);
      await type(element, `${SENTINEL}abc`);
      expect(session.current.typeText).toHaveBeenLastCalledWith('abc');
      expect(element.value).toBe(SENTINEL);
      await type(element, `${SENTINEL}\n`);
      expect(session.current.typeText).toHaveBeenLastCalledWith('\n');
      // After the reset there is still something to delete, so the Backspace is seen.
      await type(element, SENTINEL.slice(0, -1));
      await type(element, SENTINEL.slice(0, -1));
      await type(element, SENTINEL.slice(0, -1));
      expect(session.current.pressKey.mock.calls).toEqual([['Backspace'], ['Backspace'], ['Backspace']]);
      expect(element.value).toBe(SENTINEL);
    });

    it('follows the caret when the keyboard leaves it inside the sentinel after a reset (Gboard)', async () => {
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-keyboard"]').trigger('click');
      const element = input(wrapper);
      // Backspace; the keyboard then puts the caret at 31 of the reset sentinel.
      await type(element, SENTINEL.slice(0, -1));
      element.setSelectionRange(SENTINEL.length - 1, SENTINEL.length - 1);
      // A letter typed there lands before the sentinel's last character: only the letter is sent.
      await type(element, `${SENTINEL.slice(0, -1)}d_`, SENTINEL.length);
      element.setSelectionRange(SENTINEL.length - 1, SENTINEL.length - 1);
      // And Backspace there is still one Backspace.
      await type(element, SENTINEL.slice(0, -1), SENTINEL.length - 2);
      expect(session.current.pressKey.mock.calls).toEqual([['Backspace'], ['Backspace']]);
      expect(session.current.typeText.mock.calls).toEqual([['d']]);
      expect(element.value).toBe(SENTINEL);
    });

    it('sends a composition letter by letter as it grows, corrects a replaced word, and resets when it ends', async () => {
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-keyboard"]').trigger('click');
      const element = input(wrapper);
      element.dispatchEvent(new CompositionEvent('compositionstart'));
      await type(element, `${SENTINEL}h`);
      await type(element, `${SENTINEL}he`);
      await type(element, `${SENTINEL}hte`);
      expect(element.value).toBe(`${SENTINEL}hte`);
      expect(session.current.typeText.mock.calls).toEqual([['h'], ['e'], ['te']]);
      expect(session.current.pressKey.mock.calls).toEqual([['Backspace']]);
      element.value = `${SENTINEL}hte `;
      element.dispatchEvent(new CompositionEvent('compositionend'));
      await flushPromises();
      expect(session.current.typeText).toHaveBeenLastCalledWith(' ');
      expect(element.value).toBe(SENTINEL);
    });

    // autobyteus-986 CR-003: noVNC moves the focus to its canvas on every touch, which closes the soft keyboard.
    it('keeps a touch on the picture from taking the focus while the field has it, and not otherwise', async () => {
      const { wrapper } = await inControl();
      expect(session.current.setScreenTakesFocus).not.toHaveBeenCalled();
      // However the field gets the focus: from Keyboard, or given back when the app returns to the front.
      input(wrapper).focus();
      expect(session.current.setScreenTakesFocus.mock.calls).toEqual([[false]]);
      input(wrapper).blur();
      expect(session.current.setScreenTakesFocus.mock.calls).toEqual([[false], [true]]);
    });

    it('gives that back when the focused field goes away (View only)', async () => {
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-keyboard"]').trigger('click');
      session.current.mode.value = 'view';
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-keyboard-input"]').exists()).toBe(false);
      expect(session.current.setScreenTakesFocus).toHaveBeenLastCalledWith(true);
    });
  });

  describe('full screen (REQ-S3-3; autobyteus-432)', () => {
    it('hides the bars and shows the exit handle in View only too; the handle leaves full screen', async () => {
      const { router, wrapper } = await mountView();
      session.current.connectionStatus.value = 'connected';
      await flushPromises();
      await wrapper.get('[data-testid="mobile-desktop-viewer-full-screen"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-gestures"]').exists()).toBe(true);
      await wrapper.get('[data-testid="mobile-desktop-viewer-handle"]').trigger('click');
      await new Promise((resolve) => setTimeout(resolve, 20));
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({ screen: 'desktop' });
    });

    it('in the Android app asks the app for desktop full screen when the route enters it, and gives it back', async () => {
      const posted: unknown[] = [];
      (window as unknown as { AutoByteusShell?: unknown }).AutoByteusShell = {
        postMessage: (message: string) => posted.push(JSON.parse(message)),
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      };
      try {
        const { wrapper } = await mountView();
        expect(posted).toEqual([{ type: 'desktopFullScreen', on: false }]);
        await wrapper.get('[data-testid="mobile-desktop-viewer-full-screen"]').trigger('click');
        await flushPromises();
        expect(posted.at(-1)).toEqual({ type: 'desktopFullScreen', on: true });
        await wrapper.get('[data-testid="mobile-desktop-viewer-handle"]').trigger('click');
        await new Promise((resolve) => setTimeout(resolve, 20));
        await flushPromises();
        expect(posted.at(-1)).toEqual({ type: 'desktopFullScreen', on: false });

        // A page that opens (or reopens after Android ended the app) with `full=1` asks at once; leaving gives it back.
        wrapper.unmount();
        posted.length = 0;
        const reopened = await mountView({ screen: 'desktop', full: '1' });
        expect(posted).toEqual([{ type: 'desktopFullScreen', on: true }]);
        reopened.wrapper.unmount();
        expect(posted.at(-1)).toEqual({ type: 'desktopFullScreen', on: false });
      } finally {
        delete (window as unknown as { AutoByteusShell?: unknown }).AutoByteusShell;
      }
    });

    it('hides the bars; in View only one tap shows them again', async () => {
      const { router, wrapper } = await mountView();
      session.current.connectionStatus.value = 'connected';
      await flushPromises();
      await wrapper.get('[data-testid="mobile-desktop-viewer-full-screen"]').trigger('click');
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({ screen: 'desktop', full: '1' });
      expect(wrapper.find('[data-testid="mobile-screen-bar"]').exists()).toBe(false);

      vi.useFakeTimers();
      const layer = wrapper.get('[data-testid="mobile-desktop-viewer-gestures"]').element as HTMLElement;
      vi.spyOn(layer, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 225 } as DOMRect);
      layer.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: 100, clientY: 100, cancelable: true }));
      layer.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 100, clientY: 100, cancelable: true }));
      vi.advanceTimersByTime(DOUBLE_TAP_MS);
      vi.useRealTimers();
      await new Promise((resolve) => setTimeout(resolve, 20));
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({ screen: 'desktop' });
    });

    it('in Control full screen the strip opens the keyboard and the clipboard without leaving full screen (AC-005)', async () => {
      const { router, wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-full-screen"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-screen-bar"]').exists()).toBe(false);
      const strip = wrapper.get('[data-testid="mobile-desktop-viewer-full-screen-strip"]');
      expect(strip.element.closest('canvas')).toBeNull();

      await wrapper.get('[data-testid="mobile-desktop-viewer-strip-keyboard"]').trigger('click');
      const input = wrapper.get('[data-testid="mobile-desktop-viewer-keyboard-input"]').element as HTMLTextAreaElement;
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe(SENTINEL);

      await wrapper.get('[data-testid="mobile-desktop-viewer-strip-clipboard"]').trigger('click');
      await flushPromises();
      expect(document.body.querySelector('[data-testid="mobile-desktop-viewer-clipboard"]')).not.toBeNull();
      expect(router.currentRoute.value.query).toEqual({ screen: 'desktop', full: '1' });
    });

    it('in View only full screen the strip has only the exit handle', async () => {
      const { wrapper } = await mountView();
      session.current.connectionStatus.value = 'connected';
      await flushPromises();
      await wrapper.get('[data-testid="mobile-desktop-viewer-full-screen"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-handle"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-strip-keyboard"]').exists()).toBe(false);
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-strip-clipboard"]').exists()).toBe(false);
    });

    it('in Control a tap is the desktop\'s, so a handle outside the canvas shows the controls', async () => {
      const { router, wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-full-screen"]').trigger('click');
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-gestures"]').exists()).toBe(false);
      const handle = wrapper.get('[data-testid="mobile-desktop-viewer-handle"]');
      expect(handle.element.closest('canvas')).toBeNull();
      await handle.trigger('click');
      await new Promise((resolve) => setTimeout(resolve, 20));
      await flushPromises();
      expect(router.currentRoute.value.query).toEqual({ screen: 'desktop' });
      expect(wrapper.find('[data-testid="mobile-screen-bar"]').exists()).toBe(true);
    });
  });

  describe('clipboard (autobyteus-426 REQ-005, AC-005)', () => {
    const sheet = () => document.body.querySelector('[data-testid="mobile-desktop-viewer-clipboard"]');
    const inSheet = (testId: string) => document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

    it('offers Clipboard next to Keyboard in Control only while connected', async () => {
      const { wrapper } = await mountView();
      session.current.connectionStatus.value = 'connected';
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-clipboard-open"]').exists()).toBe(false);

      session.current.mode.value = 'control';
      await flushPromises();
      expect(wrapper.get('[data-testid="mobile-desktop-viewer-clipboard-open"]').text()).toBe('Clipboard');

      session.current.connectionStatus.value = 'connecting';
      await flushPromises();
      expect(wrapper.find('[data-testid="mobile-desktop-viewer-clipboard-open"]').exists()).toBe(false);
    });

    it('opens the sheet without touching the phone clipboard; Copy waits for the desktop', async () => {
      const readText = vi.fn();
      const writeText = vi.fn();
      vi.stubGlobal('navigator', { ...navigator, clipboard: { readText, writeText } });
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-clipboard-open"]').trigger('click');
      await flushPromises();

      expect(sheet()).not.toBeNull();
      expect(inSheet('mobile-desktop-viewer-clipboard-empty')!.textContent).toBe('Copy something on the desktop first.');
      expect(inSheet('mobile-desktop-viewer-clipboard-copy-button')!.hasAttribute('disabled')).toBe(true);
      expect(inSheet('mobile-desktop-viewer-clipboard-send')!.hasAttribute('disabled')).toBe(true);
      expect(readText).not.toHaveBeenCalled();
      expect(writeText).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });

    it('sends pasted text to the desktop clipboard and closes', async () => {
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-clipboard-open"]').trigger('click');
      await flushPromises();
      const input = inSheet('mobile-desktop-viewer-clipboard-paste-input') as HTMLTextAreaElement;
      input.value = 'from my phone';
      input.dispatchEvent(new Event('input'));
      await flushPromises();
      inSheet('mobile-desktop-viewer-clipboard-send')!.click();
      await flushPromises();

      expect(session.current.sendClipboardText).toHaveBeenCalledWith('from my phone');
      expect(sheet()).toBeNull();
    });

    // autobyteus-435 REQ-006, DEC-005: landscape full screen with the keyboard open leaves ≈ 150 px; Send sits beside the
    // field there, and the field's row is kept in view while the keyboard opens. Portrait keeps the column (AC-006-2).
    it('in a short viewport Send sits beside a one-line field; the field\'s row is kept in view on focus and while the page resizes', async () => {
      const { wrapper } = await inControl();
      await wrapper.get('[data-testid="mobile-desktop-viewer-clipboard-open"]').trigger('click');
      await flushPromises();
      const row = inSheet('mobile-desktop-viewer-clipboard-paste-row')!;
      expect([...row.classList]).toEqual(expect.arrayContaining(['flex-col', '[@media(max-height:320px)]:flex-row']));
      expect([...inSheet('mobile-desktop-viewer-clipboard-paste-input')!.classList]).toEqual(expect.arrayContaining(['[@media(max-height:320px)]:h-11', '[@media(max-height:320px)]:flex-1']));
      expect([...inSheet('mobile-desktop-viewer-clipboard-send')!.classList]).toEqual(expect.arrayContaining(['w-full', '[@media(max-height:320px)]:w-auto']));

      const scrollIntoView = vi.fn();
      row.scrollIntoView = scrollIntoView;
      const input = inSheet('mobile-desktop-viewer-clipboard-paste-input')!;
      input.dispatchEvent(new FocusEvent('focus'));
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
      window.dispatchEvent(new Event('resize'));
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
      input.dispatchEvent(new FocusEvent('blur'));
      window.dispatchEvent(new Event('resize'));
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
    });

    it('copies the desktop text on a tap, with the selection copy where the async clipboard is missing', async () => {
      vi.stubGlobal('navigator', { ...navigator, clipboard: undefined });
      const execCommand = vi.fn(() => true);
      Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand });
      const { wrapper } = await inControl();
      session.current.remoteClipboardText.value = 'copied on the desktop';
      await wrapper.get('[data-testid="mobile-desktop-viewer-clipboard-open"]').trigger('click');
      await flushPromises();
      expect(inSheet('mobile-desktop-viewer-clipboard-remote-text')!.textContent).toBe('copied on the desktop');
      expect(execCommand).not.toHaveBeenCalled();

      inSheet('mobile-desktop-viewer-clipboard-copy-button')!.click();
      await flushPromises();
      expect(execCommand).toHaveBeenCalledWith('copy');
      expect(inSheet('mobile-desktop-viewer-clipboard-copy-button')!.textContent!.trim()).toBe('Copied');
      vi.unstubAllGlobals();
    });

    it('shows the text selectable with a long-press hint when the phone refuses the copy', async () => {
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: vi.fn(async () => { throw new Error('NotAllowed'); }) } });
      Object.defineProperty(document, 'execCommand', { configurable: true, value: vi.fn(() => false) });
      const { wrapper } = await inControl();
      session.current.remoteClipboardText.value = 'secret-free text';
      await wrapper.get('[data-testid="mobile-desktop-viewer-clipboard-open"]').trigger('click');
      await flushPromises();
      inSheet('mobile-desktop-viewer-clipboard-copy-button')!.click();
      await flushPromises();

      expect(inSheet('mobile-desktop-viewer-clipboard-fallback')!.textContent!.trim()).toBe('Long-press the text to copy it.');
      expect(inSheet('mobile-desktop-viewer-clipboard-remote-text')!.className).toContain('select-text');
      vi.unstubAllGlobals();
    });
  });

  // autobyteus-986 DS-004 and DS-005 as the viewer wires them: a phone held sideways, a 1920 x 1080 desktop.
  describe('zoom, two fingers and the keyboard (autobyteus-986)', () => {
    const WIDTH = 844;
    let stageHeight = 289;
    let windowHeight = 390;
    let observers: Array<() => void> = [];
    const viewport = Object.assign(new EventTarget(), { height: 390, offsetTop: 0 });

    beforeEach(() => {
      stageHeight = 289;
      windowHeight = 390;
      viewport.height = 390;
      observers = [];
      vi.stubGlobal('ResizeObserver', class {
        constructor(callback: (entries: unknown[]) => void) { observers.push(() => callback([])); }
        observe() {}
        disconnect() {}
      });
      vi.stubGlobal('visualViewport', viewport);
      vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(WIDTH);
      vi.spyOn(window, 'innerHeight', 'get').mockImplementation(() => windowHeight);
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => stageHeight);
    });
    afterEach(() => vi.unstubAllGlobals());

    const resize = async (height: number) => {
      stageHeight = height;
      observers.forEach((notify) => notify());
      await flushPromises();
    };
    /** The viewer with noVNC's canvas in it, its stage watched at `height`. */
    const withDesktop = async (height = 289) => {
      const view = await mountView();
      session.current.connectionStatus.value = 'connected';
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      view.wrapper.get('.desktop-viewer-display').element.appendChild(canvas);
      await resize(height);
      return { ...view, canvas };
    };
    type View = Awaited<ReturnType<typeof withDesktop>>;
    const picture = ({ wrapper }: View) => (wrapper.get('[data-testid="mobile-desktop-viewer-picture"]').element as HTMLElement).style;
    const spread = ({ wrapper }: View) => {
      const layer = wrapper.get('[data-testid="mobile-desktop-viewer-gestures"]').element;
      const send = (type: string, pointerId: number, clientX: number) =>
        layer.dispatchEvent(new PointerEvent(type, { pointerId, clientX, clientY: 144, cancelable: true }));
      send('pointerdown', 1, 372);
      send('pointerdown', 2, 472);
      send('pointermove', 1, 322);
      send('pointermove', 2, 522);
      send('pointerup', 1, 322);
      send('pointerup', 2, 522);
    };
    const toControl = async () => {
      session.current.mode.value = 'control';
      await flushPromises();
    };

    it('keeps the zoom from View only into Control, where Fit still goes back to fit', async () => {
      const view = await withDesktop();
      expect(view.wrapper.find('[data-testid="mobile-desktop-viewer-fit"]').exists()).toBe(false);
      spread(view);
      await flushPromises();
      expect(picture(view).width).toBe('200%');

      await view.wrapper.get('[data-testid="mobile-desktop-viewer-mode"]').trigger('click');
      await flushPromises();
      expect(picture(view).width).toBe('200%');
      await view.wrapper.get('[data-testid="mobile-desktop-viewer-fit"]').trigger('click');
      expect(picture(view).width).toBe('100%');
    });

    it('stays fitted when Control connects and the stage gets a few pixels shorter (294 to 289)', async () => {
      const view = await withDesktop(294);
      await toControl();
      await resize(289);
      expect([picture(view).width, picture(view).left, picture(view).top]).toEqual(['100%', '0px', '0px']);
    });

    it('is fitted again after leaving full screen (390 to 289), nothing cut off', async () => {
      const view = await withDesktop();
      await view.wrapper.get('[data-testid="mobile-desktop-viewer-full-screen"]').trigger('click');
      await flushPromises();
      await resize(390);
      spread(view);
      await flushPromises();
      expect(picture(view).width).toBe('200%');

      await view.wrapper.get('[data-testid="mobile-desktop-viewer-handle"]').trigger('click');
      await new Promise((resolve) => setTimeout(resolve, 20));
      await flushPromises();
      await resize(289);
      expect([picture(view).width, picture(view).left, picture(view).top]).toEqual(['100%', '0px', '0px']);
    });

    it('in Control gives two fingers to the picture and takes noVNC\'s finger away', async () => {
      const view = await withDesktop();
      await toControl();
      const fingers = new Map<number, { identifier: number; clientX: number; clientY: number; target: Element }>();
      const send = (type: string, identifier: number, clientX: number) => {
        fingers.set(identifier, { identifier, clientX, clientY: 144, target: view.canvas });
        view.canvas.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: [...fingers.values()] }));
      };
      send('touchstart', 7, 372);
      send('touchstart', 8, 472);
      expect(session.current.cancelTouch).toHaveBeenCalledExactlyOnceWith(7);
      send('touchmove', 7, 322);
      send('touchmove', 8, 522);
      await flushPromises();
      expect(Number.parseFloat(picture(view).width)).toBeGreaterThan(150);
    });

    /** Touches a field 70 % down the desktop, opens the keyboard from the status row and lets it take 200 px. */
    const typeThere = async (view: View, system: 'android' | 'iphone') => {
      await toControl();
      const finger = { identifier: 1, clientX: 422, clientY: 0.7 * 289, target: view.canvas };
      view.canvas.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true, cancelable: true }), { touches: [finger] }));
      view.canvas.dispatchEvent(Object.assign(new Event('touchend', { bubbles: true, cancelable: true }), { touches: [] }));
      await view.wrapper.get('[data-testid="mobile-desktop-viewer-keyboard"]').trigger('click');
      viewport.height = 190;
      if (system === 'android') windowHeight = 190;
      viewport.dispatchEvent(new Event('resize'));
      await flushPromises();
      await resize(89);
    };

    it('with the keyboard open keeps the picture its size and lifts the touched place above it (Android)', async () => {
      const view = await withDesktop();
      await typeThere(view, 'android');
      expect(picture(view).height).toBe('calc(100% + 200px)');
      expect(Number.parseFloat(picture(view).top) + 0.7 * 289).toBeCloseTo(44.5);
      expect(view.wrapper.get('[data-testid="mobile-desktop-viewer"]').attributes('style')).toBeUndefined();
    });

    it('lets a touch focus the picture when the keyboard gives its room back under the focused field (CR-003, CR-004)', async () => {
      const view = await withDesktop();
      await typeThere(view, 'android');
      const field = view.wrapper.get('[data-testid="mobile-desktop-viewer-keyboard-input"]').element;
      expect(document.activeElement).toBe(field);
      // The keyboard put away (Android's Back) or switched to floating: the window is whole again.
      windowHeight = 390;
      viewport.height = 390;
      viewport.dispatchEvent(new Event('resize'));
      await flushPromises();
      expect(session.current.setScreenTakesFocus).toHaveBeenLastCalledWith(true);
      // A floating keyboard goes on typing: the field keeps the focus.
      expect(document.activeElement).toBe(field);
      // Keyboard again, on the field that never lost the focus: no focus event, and touches leave it the focus again.
      await view.wrapper.get('[data-testid="mobile-desktop-viewer-keyboard"]').trigger('click');
      expect(document.activeElement).toBe(field);
      expect(session.current.setScreenTakesFocus).toHaveBeenLastCalledWith(false);
    });

    it('on an iPhone, whose keyboard lies over the page, takes the part still seen', async () => {
      const view = await withDesktop();
      await typeThere(view, 'iphone');
      const section = view.wrapper.get('[data-testid="mobile-desktop-viewer"]').element as HTMLElement;
      expect([section.style.height, section.style.top, section.style.bottom]).toEqual(['190px', '0px', 'auto']);
      expect(picture(view).height).toBe('calc(100% + 200px)');
    });
  });

  it('ends the stream when it leaves', async () => {
    const { wrapper } = await mountView();
    wrapper.unmount();
    expect(session.current.disconnect).toHaveBeenCalled();
  });
});
