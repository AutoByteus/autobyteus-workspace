import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import { DECIDE_AFTER_PX, useControlTouchGestures } from '../useControlTouchGestures';

/** autobyteus-986 DS-004: whose touch it is on the desktop viewer's stage in Control. */
type Finger = { identifier: number; clientX: number; clientY: number; target: Element };

const mountGestures = async () => {
  const control = { on: true };
  const inside = { whole: true };
  const zoom = {
    startPinch: vi.fn(() => ({ startDistance: 1, startScale: 1, contentPoint: { x: 0, y: 0 } })),
    movePinch: vi.fn(),
    isPictureInside: vi.fn(() => inside.whole),
    pictureAt: vi.fn(() => ({ u: 0.25, v: 0.75 })),
  };
  const input = { cancelTouch: vi.fn(), scrollAt: vi.fn() };
  let gestures!: ReturnType<typeof useControlTouchGestures>;
  const wrapper = mount(defineComponent({
    setup() {
      const stage = ref<HTMLElement | null>(null);
      const picture = ref<HTMLElement | null>(null);
      gestures = useControlTouchGestures(stage, { active: () => control.on, picture, zoom: () => zoom, input });
      return () => h('div', [
        h('div', { ref: stage, 'data-testid': 'stage' }, [
          h('div', { ref: picture }, [h('canvas')]),
          h('p', 'the letterbox'),
        ]),
        h('span', 'a bar'),
      ]);
    },
  }), { attachTo: document.body });
  await flushPromises();

  const element = (selector: string) => wrapper.element.querySelector(selector) as Element;
  const canvas = element('canvas');
  /** What noVNC, listening on its canvas alone, is still told. */
  const heard: string[] = [];
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) canvas.addEventListener(type, () => heard.push(type));

  const down = new Map<number, Finger>();
  const send = (type: string, target: Element) => {
    const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: [...down.values()] });
    target.dispatchEvent(event);
    return event;
  };
  /** Sets fingers down, all in one event when there are several. */
  const press = (...fingers: Finger[]) => {
    for (const finger of fingers) down.set(finger.identifier, finger);
    return send('touchstart', fingers[0]!.target);
  };
  const move = (identifier: number, clientX: number, clientY: number) => {
    const finger = { ...down.get(identifier)!, clientX, clientY };
    down.set(identifier, finger);
    return send('touchmove', finger.target);
  };
  const lift = (identifier: number, type = 'touchend') => {
    const finger = down.get(identifier)!;
    down.delete(identifier);
    return send(type, finger.target);
  };
  const at = (identifier: number, clientX: number, clientY: number, target: Element = canvas): Finger =>
    ({ identifier, clientX, clientY, target });

  return { wrapper, gestures, control, inside, zoom, input, canvas, heard, press, move, lift, at, element };
};

describe('useControlTouchGestures', () => {
  beforeEach(() => { document.body.innerHTML = ''; });
  afterEach(() => { document.body.innerHTML = ''; });

  it('leaves one finger to noVNC and remembers the place it touched', async () => {
    const view = await mountGestures();
    const started = view.press(view.at(7, 100, 100));
    view.move(7, 160, 100);
    view.lift(7);
    expect(view.heard).toEqual(['touchstart', 'touchmove', 'touchend']);
    expect(started.defaultPrevented).toBe(false);
    expect(view.input.cancelTouch).not.toHaveBeenCalled();
    expect(view.zoom.startPinch).not.toHaveBeenCalled();
    expect(view.gestures.lastTouched()).toEqual({ u: 0.25, v: 0.75 });
  });

  it('takes the gesture when a second finger lands: noVNC gives up its finger and hears nothing more', async () => {
    const view = await mountGestures();
    view.press(view.at(7, 100, 100));
    const second = view.press(view.at(8, 200, 100));
    expect(view.input.cancelTouch).toHaveBeenCalledExactlyOnceWith(7);
    expect(view.zoom.startPinch).toHaveBeenCalledTimes(1);
    expect(second.defaultPrevented).toBe(true);
    view.move(7, 100, 140);
    view.lift(7);
    // The finger still down is part of the gesture that was taken, until it is up too.
    view.move(8, 200, 160);
    view.lift(8);
    expect(view.heard).toEqual(['touchstart']);

    // The next single finger is noVNC's again.
    view.press(view.at(9, 100, 100));
    view.lift(9);
    expect(view.heard).toEqual(['touchstart', 'touchstart', 'touchend']);
    expect(view.input.cancelTouch).toHaveBeenCalledTimes(1);
  });

  it('lets the made-up fingers that tell noVNC to give a finger up reach its canvas', async () => {
    const view = await mountGestures();
    const told: string[][] = [];
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error ?? event.message);
    window.addEventListener('error', onError);
    // The shape `useVncSession.cancelTouch` sends: a plain event with `changedTouches` alone, which passes the stage's
    // capture listener on its way to the canvas.
    view.input.cancelTouch.mockImplementation((identifier: number) => {
      for (const type of ['touchstart', 'touchend']) {
        view.canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { changedTouches: [{ identifier }] }));
      }
    });
    view.canvas.addEventListener('touchstart', (event) => told.push(['touchstart', `${event.defaultPrevented}`]));
    view.canvas.addEventListener('touchend', (event) => told.push(['touchend', `${event.defaultPrevented}`]));
    view.press(view.at(7, 100, 100));
    told.length = 0;
    view.press(view.at(8, 200, 100));
    window.removeEventListener('error', onError);
    expect(told).toEqual([['touchstart', 'false'], ['touchend', 'false']]);
    expect(errors).toEqual([]);
  });

  it('settles only a finger noVNC was told of: not one on the letterbox, nor two set down at once', async () => {
    const view = await mountGestures();
    view.press(view.at(1, 100, 10, view.element('p')));
    view.press(view.at(2, 200, 100));
    expect(view.zoom.startPinch).toHaveBeenCalledTimes(1);
    view.lift(1);
    view.lift(2);

    view.press(view.at(3, 100, 100), view.at(4, 200, 100));
    expect(view.zoom.startPinch).toHaveBeenCalledTimes(2);
    view.lift(3);
    view.lift(4);
    expect(view.input.cancelTouch).not.toHaveBeenCalled();
    expect(view.heard).toEqual([]);
  });

  it('scrolls the computer where the fingers came down when the whole picture is in the stage and they do not spread', async () => {
    const view = await mountGestures();
    view.press(view.at(1, 100, 100), view.at(2, 200, 100));
    view.move(1, 100, 100 + DECIDE_AFTER_PX - 1);
    view.move(2, 200, 100 + DECIDE_AFTER_PX - 1);
    expect(view.input.scrollAt).not.toHaveBeenCalled();

    view.move(1, 100, 130);
    view.move(2, 200, 130);
    view.move(1, 100, 150);
    view.move(2, 200, 150);
    // Against the movement, at the first centre, each step once: the content follows the fingers.
    expect(view.input.scrollAt.mock.calls.every(([point]) => point.x === 150 && point.y === 100)).toBe(true);
    const total = view.input.scrollAt.mock.calls.reduce((sum, [, x, y]) => [sum[0]! + x, sum[1]! + y], [0, 0]);
    expect(total).toEqual([0, -50]);
    expect(view.zoom.movePinch).not.toHaveBeenCalled();
    // Decided once: spreading later goes on scrolling.
    view.move(1, 20, 150);
    expect(view.zoom.movePinch).not.toHaveBeenCalled();
  });

  it('pinches and moves the picture when the fingers spread', async () => {
    const view = await mountGestures();
    view.press(view.at(1, 100, 100), view.at(2, 200, 100));
    view.move(1, 60, 100);
    expect(view.zoom.movePinch).toHaveBeenCalledTimes(1);
    view.move(2, 240, 100);
    expect(view.zoom.movePinch).toHaveBeenCalledTimes(2);
    expect(view.input.scrollAt).not.toHaveBeenCalled();
  });

  it('moves the picture, not the computer, when part of the picture is outside the stage', async () => {
    const view = await mountGestures();
    view.inside.whole = false;
    view.press(view.at(1, 100, 100), view.at(2, 200, 100));
    view.move(1, 100, 140);
    view.move(2, 200, 140);
    expect(view.zoom.movePinch).toHaveBeenCalled();
    expect(view.input.scrollAt).not.toHaveBeenCalled();
  });

  it('keeps the decision when a finger is set down anew during the gesture, and starts from where the fingers are', async () => {
    const view = await mountGestures();
    view.press(view.at(1, 100, 100), view.at(2, 200, 100));
    view.move(1, 40, 100);
    expect(view.zoom.movePinch).toHaveBeenCalledTimes(1);
    view.lift(2);
    view.press(view.at(3, 220, 100));
    expect(view.zoom.startPinch).toHaveBeenCalledTimes(2);
    view.move(3, 220, 102);
    expect(view.zoom.movePinch).toHaveBeenCalledTimes(2);
    expect(view.input.cancelTouch).not.toHaveBeenCalled();
  });

  it('a cancelled gesture ends like a lifted one', async () => {
    const view = await mountGestures();
    view.press(view.at(1, 100, 100), view.at(2, 200, 100));
    view.lift(1, 'touchcancel');
    view.lift(2, 'touchcancel');
    view.press(view.at(3, 100, 100));
    expect(view.heard).toEqual(['touchstart']);
  });

  it('does not count a finger that rests on a bar', async () => {
    const view = await mountGestures();
    view.press(view.at(1, 10, 400, view.element('span')));
    view.press(view.at(2, 100, 100));
    view.move(2, 150, 100);
    view.lift(2);
    expect(view.zoom.startPinch).not.toHaveBeenCalled();
    expect(view.heard).toEqual(['touchstart', 'touchmove', 'touchend']);
  });

  it('does nothing in View only, where the gestures are the zoom\'s own', async () => {
    const view = await mountGestures();
    view.control.on = false;
    view.press(view.at(1, 100, 100));
    const second = view.press(view.at(2, 200, 100));
    view.move(2, 260, 100);
    expect(view.zoom.startPinch).not.toHaveBeenCalled();
    expect(view.input.cancelTouch).not.toHaveBeenCalled();
    expect(second.defaultPrevented).toBe(false);
    expect(view.gestures.lastTouched()).toBeNull();
  });

  it('stops listening when the viewer goes', async () => {
    const view = await mountGestures();
    const stage = view.element('[data-testid="stage"]');
    view.wrapper.unmount();
    stage.appendChild(view.canvas);
    view.press(view.at(1, 100, 100), view.at(2, 200, 100));
    expect(view.zoom.startPinch).not.toHaveBeenCalled();
  });
});
