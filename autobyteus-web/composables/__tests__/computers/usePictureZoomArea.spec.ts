import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { usePictureZoom, type PicturePoint } from '../../usePictureZoom';

/** autobyteus-986 DS-005: the desktop viewer's picture in a fixed area (the stage), with what the keyboard takes. */
const DESKTOP = { width: 1920, height: 1080 };
/** A phone held sideways. */
const WIDTH = 844;

let stageSize = { width: WIDTH, height: 289 };
let resized: () => void = () => undefined;

const mountArea = async (height = 289, width = WIDTH) => {
  stageSize = { width, height };
  const keyboard = ref(0);
  const touched = { at: null as PicturePoint | null };
  const layerPresent = ref(true);
  let zoom!: ReturnType<typeof usePictureZoom>;
  const wrapper = mount(defineComponent({
    setup() {
      const stage = ref<HTMLElement | null>(null);
      const layer = ref<HTMLElement | null>(null);
      zoom = usePictureZoom(layer, {
        picture: () => DESKTOP,
        area: { stage, keyboardHeight: () => keyboard.value, lastTouched: () => touched.at },
      });
      return () => h('div', { ref: stage }, layerPresent.value ? [h('div', { ref: layer })] : []);
    },
  }), { attachTo: document.body });
  await flushPromises();
  /** What the stage's ResizeObserver reports: once when it starts watching, then at every change. */
  const resize = async (next: Partial<typeof stageSize> = {}) => {
    stageSize = { ...stageSize, ...next };
    resized();
    await flushPromises();
  };
  await resize();
  const top = () => Number.parseFloat(zoom.box.value.top);
  const left = () => Number.parseFloat(zoom.box.value.left);
  /** Two fingers around the middle of the stage, moving apart or together. */
  const spread = (from: number, to: number) => {
    const at = { x: stageSize.width / 2, y: stageSize.height / 2 };
    const fingers = (apart: number) => [
      { clientX: at.x - apart / 2, clientY: at.y }, { clientX: at.x + apart / 2, clientY: at.y },
    ] as const;
    const pinch = zoom.startPinch(...fingers(from));
    zoom.movePinch(pinch, ...fingers(to));
  };
  return { zoom, wrapper, keyboard, touched, layerPresent, resize, spread, top, left };
};

describe('usePictureZoom (a fixed area: the desktop viewer)', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resized = callback; }
      observe() {}
      disconnect() {}
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => stageSize.width);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => stageSize.height);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0 } as DOMRect);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('gives the fitted picture the stage as its box, without a transform', async () => {
    const { zoom } = await mountArea();
    expect(zoom.box.value).toEqual({ left: '0px', top: '0px', width: '100%', height: 'calc(100% + 0px)' });
    expect(zoom.isPictureInside()).toBe(true);
  });

  it('keyboard opens or closes: the picture keeps its size, and the touched place moves to the middle of the room', async () => {
    const { zoom, keyboard, touched, resize, top } = await mountArea(289);
    touched.at = { u: 0.5, v: 0.7 };

    keyboard.value = 200;
    await resize({ height: 89 });
    expect(zoom.scale.value).toBe(1);
    // The box is the room plus the keyboard: still 289 px for the picture.
    expect(zoom.box.value.height).toBe('calc(100% + 200px)');
    // 70 % down a 289 px picture, brought to the middle of the 89 px left.
    expect(top() + 0.7 * 289).toBeCloseTo(44.5);
    expect(zoom.isPictureInside()).toBe(false);

    keyboard.value = 0;
    await resize({ height: 289 });
    expect(zoom.scale.value).toBe(1);
    expect(top()).toBe(0);
    expect(zoom.isPictureInside()).toBe(true);
  });

  it('leaves the picture where it is when the touched place is still in sight above the keyboard', async () => {
    const { keyboard, touched, resize, top } = await mountArea(289);
    touched.at = { u: 0.5, v: 0.1 };
    keyboard.value = 200;
    await resize({ height: 89 });
    expect(top()).toBe(0);
  });

  it('a row appears (Control connects, 294 → 289 px): a fitted picture stays fitted, a zoomed one stays zoomed', async () => {
    const fitted = await mountArea(294);
    await fitted.resize({ height: 289 });
    expect(fitted.zoom.scale.value).toBe(1);
    expect(fitted.zoom.isPictureInside()).toBe(true);
    fitted.wrapper.unmount();

    const zoomed = await mountArea(294);
    zoomed.spread(100, 200);
    await zoomed.resize({ height: 289 });
    expect(zoomed.zoom.scale.value).toBeCloseTo(2);
    expect(zoomed.zoom.box.value.width).toBe('200%');
  });

  it('full screen left (390 → 289 px), after the viewer went back to fit: nothing is cut off', async () => {
    const { zoom, resize, top, left } = await mountArea(390);
    zoom.reset();
    await resize({ height: 289 });
    expect(zoom.scale.value).toBe(1);
    expect([left(), top()]).toEqual([0, 0]);
    expect(zoom.isPictureInside()).toBe(true);
  });

  it('a change of width (rotation) returns to fit', async () => {
    const { zoom, resize, spread, top, left } = await mountArea();
    spread(100, 300);
    expect(zoom.scale.value).toBeCloseTo(3);
    await resize({ width: 390, height: 640 });
    expect(zoom.scale.value).toBe(1);
    expect([left(), top()]).toEqual([0, 0]);
  });

  it('keeps the zoom while the gesture layer is absent (Control), and two fingers still pinch', async () => {
    const { zoom, layerPresent, spread } = await mountArea();
    spread(100, 200);
    layerPresent.value = false;
    await flushPromises();
    expect(zoom.scale.value).toBeCloseTo(2);
    spread(200, 300);
    expect(zoom.scale.value).toBeCloseTo(3);
  });

  it('pinches around the fingers and tells the picture point under a place, at any zoom', async () => {
    const { zoom, spread, left, top } = await mountArea();
    const middle = { clientX: WIDTH / 2, clientY: 289 / 2 };
    expect(zoom.pictureAt(middle)).toEqual({ u: 0.5, v: 0.5 });
    spread(100, 200);
    // The stage's middle stays on the picture's middle: the box is twice the stage, around it.
    expect([left(), top()]).toEqual([-WIDTH / 2, -289 / 2]);
    expect(zoom.pictureAt(middle)!.u).toBeCloseTo(0.5);
    expect(zoom.pictureAt(middle)!.v).toBeCloseTo(0.5);
    expect(zoom.isPictureInside()).toBe(false);
  });

  it('counts a picture larger than its stage by rounding alone as inside it', async () => {
    // 1080 × (218 / 1080) is 218.00000000000003: without a tolerance, two fingers would stop scrolling there.
    expect(1080 * Math.min(388 / 1920, 218 / 1080)).toBeGreaterThan(218);
    const { zoom } = await mountArea(218, 388);
    expect(zoom.isPictureInside()).toBe(true);
  });
});
