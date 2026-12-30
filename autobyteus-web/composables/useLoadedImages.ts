import { onBeforeUnmount } from 'vue';

export type ImageLoadState = 'loading' | 'loaded' | 'failed';

/**
 * Loads pictures off the page (autobyteus-1002): one that is loaded has its full size in the step that puts it on the
 * page, also when its message is drawn again. `settled` is called once per address, when it is loaded or has failed.
 */
export const useLoadedImages = (settled: () => void): {
  /** Where this address stands; asked for the first time, its load starts. */
  stateOf: (address: string) => ImageLoadState;
  /** Drops every other address: named again later, it is loaded again. */
  keepOnly: (addresses: ReadonlySet<string>) => void;
} => {
  // The image object is kept with its state: the browser has the picture as long as something holds it.
  const loads = new Map<string, { image: HTMLImageElement; state: ImageLoadState }>();
  const start = (address: string): ImageLoadState => {
    const load = { image: new Image(), state: 'loading' as ImageLoadState };
    loads.set(address, load);
    const settle = (state: ImageLoadState) => () => {
      if (loads.get(address) !== load) return;
      load.state = state;
      settled();
    };
    load.image.onload = settle('loaded');
    load.image.onerror = settle('failed');
    load.image.src = address;
    return load.state;
  };
  onBeforeUnmount(() => loads.clear());
  return {
    stateOf: (address) => loads.get(address)?.state ?? start(address),
    keepOnly: (addresses) => { for (const address of [...loads.keys()]) if (!addresses.has(address)) loads.delete(address); },
  };
};
