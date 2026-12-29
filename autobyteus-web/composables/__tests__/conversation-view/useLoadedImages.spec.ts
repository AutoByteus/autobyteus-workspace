// autobyteus-1002: a picture is loaded off the page before it is put in, so it has its full height in that step.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
import { mount } from '@vue/test-utils';
import { useLoadedImages } from '~/composables/useLoadedImages';
import { stubImageLoading } from '~/test-support/imageLoading';

const setUp = () => {
  const { loads } = stubImageLoading();
  const settled = vi.fn();
  let images!: ReturnType<typeof useLoadedImages>;
  const wrapper = mount(defineComponent({ setup() { images = useLoadedImages(settled); return () => null; } }));
  return { loads, settled, images, wrapper };
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('useLoadedImages', () => {
  it('loads an address once, and says when it is loaded', () => {
    const { loads, settled, images } = setUp();
    expect(images.stateOf('blob:one')).toBe('loading');
    expect(images.stateOf('blob:one')).toBe('loading');
    expect(loads.map((load) => load.address)).toEqual(['blob:one']);
    expect(settled).not.toHaveBeenCalled();
    loads[0]!.load();
    expect(images.stateOf('blob:one')).toBe('loaded');
    expect(settled).toHaveBeenCalledTimes(1);
  });

  it('says when an address is not a picture', () => {
    const { loads, settled, images } = setUp();
    images.stateOf('blob:text');
    loads[0]!.fail();
    expect(images.stateOf('blob:text')).toBe('failed');
    expect(settled).toHaveBeenCalledTimes(1);
  });

  it('drops an address nothing names any more: its answer is ignored, and named again it is loaded again', () => {
    const { loads, settled, images } = setUp();
    images.stateOf('blob:one'); images.stateOf('blob:two');
    images.keepOnly(new Set(['blob:two']));
    expect(images.stateOf('blob:one')).toBe('loading');
    expect(loads.map((load) => load.address)).toEqual(['blob:one', 'blob:two', 'blob:one']);
    loads[0]!.load();
    expect(settled).not.toHaveBeenCalled();
    expect(images.stateOf('blob:one')).toBe('loading');
    loads[2]!.load();
    expect(images.stateOf('blob:one')).toBe('loaded');
  });

  it('says nothing after the component is gone', () => {
    const { loads, settled, images, wrapper } = setUp();
    images.stateOf('blob:one');
    wrapper.unmount();
    loads[0]!.load();
    expect(settled).not.toHaveBeenCalled();
  });
});
