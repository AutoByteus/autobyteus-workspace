import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent } from 'vue';
import { useMobileKeyboardScrollRestore } from '../useMobileKeyboardScrollRestore';

// autobyteus-738 D-1 (REQ-006, AC-007): when the keyboard closes, the `/mobile` page's own scroll is back where it was
// before a text field took focus. WebKit's reveal scroll is played here by setting the document's scroll by hand.
const page = { x: 0, y: 0 };
class FakeVisualViewport extends EventTarget { height = 778; }

const Host = defineComponent({
  setup() { useMobileKeyboardScrollRestore(); },
  template: `<div>
    <textarea data-testid="composer"></textarea>
    <input data-testid="search" type="search" />
    <input data-testid="check" type="checkbox" />
    <button data-testid="send">Send</button>
  </div>`,
});

describe('useMobileKeyboardScrollRestore', () => {
  let wrapper: VueWrapper;
  let viewport: FakeVisualViewport;
  let scrollTo: ReturnType<typeof vi.fn>;
  const el = (id: string) => wrapper.get(`[data-testid="${id}"]`).element as HTMLElement;
  const keyboard = (height: number) => { viewport.height = height; viewport.dispatchEvent(new Event('resize')); };
  const settle = () => vi.advanceTimersByTime(0);

  beforeEach(() => {
    vi.useFakeTimers();
    page.x = 0;
    page.y = 0;
    viewport = new FakeVisualViewport();
    Object.defineProperty(window, 'visualViewport', { configurable: true, get: () => viewport });
    Object.defineProperty(window, 'scrollX', { configurable: true, get: () => page.x });
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => page.y });
    scrollTo = vi.fn((x: number, y: number) => { page.x = x; page.y = y; });
    window.scrollTo = scrollTo as never;
    wrapper = mount(Host, { attachTo: document.body });
  });
  afterEach(() => {
    wrapper.unmount();
    vi.useRealTimers();
  });

  it('puts the scroll back when the keyboard has closed after Send (the run screen: back to 0, 0)', () => {
    el('composer').focus();
    keyboard(340);
    page.x = 13;
    page.y = 500; // WebKit reveals the composer
    el('composer').blur(); // Send: the keyboard goes away
    settle();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    page.y = 145; // WebKit keeps part of its reveal while the keyboard goes down
    keyboard(560);
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    page.y = 145;
    keyboard(778);
    expect(page).toEqual({ x: 0, y: 0 });
    // Forgotten once the keyboard is gone: a later scroll of the page is the user's.
    page.y = 200;
    keyboard(778);
    expect(page.y).toBe(200);
  });

  it('keeps the first position while focus moves from one field to another, and restores a scrolled list\'s own place', () => {
    page.y = 120;
    el('search').focus();
    keyboard(340);
    page.y = 400;
    el('composer').focus();
    settle();
    expect(scrollTo).not.toHaveBeenCalled();
    page.y = 600;
    el('composer').blur();
    settle();
    keyboard(778);
    expect(page.y).toBe(120);
  });

  it('does nothing when the scroll did not move (Android, a hardware keyboard) or for a field that is not text', () => {
    el('composer').focus();
    el('composer').blur();
    settle();
    expect(scrollTo).not.toHaveBeenCalled();
    el('check').focus();
    page.y = 50;
    (document.activeElement as HTMLElement).blur();
    settle();
    keyboard(778);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('removes its listeners when unmounted', () => {
    wrapper.unmount();
    wrapper = mount(defineComponent({ template: '<textarea data-testid="composer"></textarea>' }), { attachTo: document.body });
    el('composer').focus();
    page.y = 500;
    el('composer').blur();
    settle();
    keyboard(778);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
