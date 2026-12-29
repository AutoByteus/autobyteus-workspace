import assert from 'node:assert/strict';
import test from 'node:test';

import { showComputerTapLayer } from '../dist/computer-tap-layer.js';

/** As much of an element as the layer uses: children and listeners by event name. */
const fakeTarget = () => {
  const target = {
    listeners: new Map(),
    children: [],
    style: {},
    addEventListener: (type, listener, options) => target.listeners.set(type, { listener, options }),
    removeEventListener: (type, listener) => {
      if (target.listeners.get(type)?.listener === listener) target.listeners.delete(type);
    },
    appendChild: (child) => {
      target.children.push(child);
      child.remove = () => target.children.splice(target.children.indexOf(child), 1);
    },
  };
  return target;
};

const show = () => {
  const page = { ...fakeTarget(), createElement: () => fakeTarget() };
  const box = fakeTarget();
  let taps = 0;
  const remove = showComputerTapLayer(page, box, () => { taps += 1; });
  return { page, box, remove, taps: () => taps };
};

test('the layer over the picture reports a tap and goes when it is removed', () => {
  const { box, remove, taps } = show();

  assert.equal(box.children.length, 1);
  box.children[0].listeners.get('click').listener();
  assert.equal(taps(), 1);

  remove();
  assert.equal(box.children.length, 0);
});

test('the document hears touches while the layer is shown, so an iPhone does not take the next tap for a hover', () => {
  const { page, remove } = show();

  assert.deepEqual(page.listeners.get('touchstart')?.options, { passive: true });

  remove();
  assert.equal(page.listeners.has('touchstart'), false);
});
