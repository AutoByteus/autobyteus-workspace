import { vi } from 'vitest';

type ImageLoad = { address: string; load: () => void; fail: () => void };

/**
 * Stands in for the browser's `Image`: the test environment loads no pictures. Each load ends when the test ends it, or
 * by itself in the next microtask as `outcomeOf` says. `vi.unstubAllGlobals()` takes it away.
 */
export const stubImageLoading = (outcomeOf?: (address: string) => 'load' | 'fail'): { loads: ImageLoad[] } => {
  const loads: ImageLoad[] = [];
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(address: string) {
      const load = { address, load: () => this.onload?.(), fail: () => this.onerror?.() };
      loads.push(load);
      if (outcomeOf) queueMicrotask(load[outcomeOf(address)]);
    }
  });
  return { loads };
};
