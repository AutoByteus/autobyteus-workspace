import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { useKeyboardHeight } from '../useKeyboardHeight';

/** autobyteus-986 DS-005: what the soft keyboard takes, on a phone that shrinks the window and on one that covers it. */
const viewport = Object.assign(new EventTarget(), { height: 844, offsetTop: 0 });
let windowSize = { width: 390, height: 844 };

const mountHeight = async (onRoomGivenBack?: () => void) => {
  let keyboard!: ReturnType<typeof useKeyboardHeight>;
  const wrapper = mount(defineComponent({
    setup() {
      const field = ref<HTMLElement | null>(null);
      keyboard = useKeyboardHeight(field, onRoomGivenBack);
      return () => h('div', [h('textarea', { ref: field }), h('input')]);
    },
  }), { attachTo: document.body });
  await flushPromises();
  const field = wrapper.get('textarea').element as HTMLTextAreaElement;
  const other = wrapper.get('input').element as HTMLInputElement;
  /** The keyboard comes: on Android the window shrinks with the seen part, on an iPhone only the seen part. */
  const keyboardOpens = (height: number, system: 'android' | 'iphone', offsetTop = 0) => {
    viewport.height = windowSize.height - height;
    viewport.offsetTop = offsetTop;
    if (system === 'android') windowSize = { ...windowSize, height: viewport.height };
    viewport.dispatchEvent(new Event('resize'));
  };
  /** The window and what is seen of it take this height: the keyboard put away, or changing its own. */
  const windowBecomes = (height: number) => {
    windowSize = { ...windowSize, height };
    viewport.height = height;
    viewport.offsetTop = 0;
    viewport.dispatchEvent(new Event('resize'));
  };
  return { keyboard, wrapper, field, other, keyboardOpens, windowBecomes };
};

describe('useKeyboardHeight', () => {
  beforeEach(() => {
    windowSize = { width: 390, height: 844 };
    viewport.height = 844;
    viewport.offsetTop = 0;
    vi.stubGlobal('visualViewport', viewport);
    vi.spyOn(window, 'innerWidth', 'get').mockImplementation(() => windowSize.width);
    vi.spyOn(window, 'innerHeight', 'get').mockImplementation(() => windowSize.height);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('takes nothing while the field does not have focus', async () => {
    const { keyboard, other, keyboardOpens } = await mountHeight();
    other.focus();
    keyboardOpens(300, 'iphone');
    expect(keyboard.height.value).toBe(0);
    expect(keyboard.seen.value).toBeNull();
  });

  it('Android: the window shrinks by itself, so only the height is told', async () => {
    const { keyboard, field, keyboardOpens } = await mountHeight();
    field.focus();
    keyboardOpens(300, 'android');
    expect(keyboard.height.value).toBe(300);
    expect(keyboard.seen.value).toBeNull();
  });

  it('iPhone: the keyboard lies over the window, so it also says which part is still seen', async () => {
    const { keyboard, field, keyboardOpens } = await mountHeight();
    field.focus();
    keyboardOpens(336, 'iphone', 12);
    expect(keyboard.height.value).toBe(336);
    expect(keyboard.seen.value).toEqual({ height: 508, top: 12 });

    viewport.offsetTop = 40;
    viewport.dispatchEvent(new Event('scroll'));
    expect(keyboard.seen.value).toEqual({ height: 508, top: 40 });

    field.blur();
    expect(keyboard.height.value).toBe(0);
    expect(keyboard.seen.value).toBeNull();
  });

  it('measures against the tallest window seen at this width: a rotation is not a keyboard', async () => {
    const { keyboard, field, keyboardOpens } = await mountHeight();
    field.focus();
    windowSize = { width: 844, height: 390 };
    viewport.height = 390;
    window.dispatchEvent(new Event('resize'));
    expect(keyboard.height.value).toBe(0);
    keyboardOpens(200, 'android');
    expect(keyboard.height.value).toBe(200);
  });

  // autobyteus-986 CR-003: Android's Back puts the keyboard away and leaves the field its focus; the page hears
  // nothing of it but the window growing back.
  describe('a keyboard that gives its room back while the field keeps the focus', () => {
    it.each(['android', 'iphone'] as const)('is told once (%s)', async (system) => {
      const onRoomGivenBack = vi.fn();
      const { field, keyboardOpens, windowBecomes } = await mountHeight(onRoomGivenBack);
      field.focus();
      keyboardOpens(300, system);
      expect(onRoomGivenBack).not.toHaveBeenCalled();
      windowBecomes(844);
      windowBecomes(844);
      expect(onRoomGivenBack).toHaveBeenCalledOnce();
    });

    it('is told when a bar of the browser came back meanwhile and the window stays a little shorter', async () => {
      const onRoomGivenBack = vi.fn();
      const { field, keyboardOpens, windowBecomes } = await mountHeight(onRoomGivenBack);
      field.focus();
      keyboardOpens(300, 'android');
      windowBecomes(788);
      expect(onRoomGivenBack).toHaveBeenCalledOnce();
    });

    it('is not told of a keyboard that only changes its height, nor after the field lost the focus', async () => {
      const onRoomGivenBack = vi.fn();
      const { field, keyboardOpens, windowBecomes } = await mountHeight(onRoomGivenBack);
      field.focus();
      keyboardOpens(300, 'android');
      windowBecomes(592);
      field.blur();
      windowBecomes(844);
      expect(onRoomGivenBack).not.toHaveBeenCalled();
    });

    it('is not told of a rotation, and still told when the keyboard goes after one', async () => {
      const onRoomGivenBack = vi.fn();
      const { field, keyboardOpens, windowBecomes } = await mountHeight(onRoomGivenBack);
      field.focus();
      keyboardOpens(300, 'android');
      windowSize = { width: 844, height: 190 };
      viewport.height = 190;
      window.dispatchEvent(new Event('resize'));
      expect(onRoomGivenBack).not.toHaveBeenCalled();
      windowBecomes(390);
      expect(onRoomGivenBack).toHaveBeenCalledOnce();
    });
  });

  it('stops listening when the viewer goes', async () => {
    const { keyboard, field, wrapper, keyboardOpens } = await mountHeight();
    field.focus();
    wrapper.unmount();
    keyboardOpens(300, 'iphone');
    expect(keyboard.height.value).toBe(0);
  });
});
