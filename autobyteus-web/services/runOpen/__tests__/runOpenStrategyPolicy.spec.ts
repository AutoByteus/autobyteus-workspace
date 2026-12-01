import { describe, expect, it } from 'vitest';
import { decideRunOpenStrategy } from '~/services/runOpen/runOpenStrategyPolicy';

describe('runOpenStrategyPolicy (autobyteus-688 C-1: every run opens from its own stream)', () => {
  it('keeps a context whose stream is connected, active or stopped', () => {
    expect(decideRunOpenStrategy({ hasExistingContext: true, isExistingContextSubscribed: true })).toBe('KEEP_STREAMED_CONTEXT');
  });

  it('opens from the stream when there is no context, or its stream is not connected', () => {
    expect(decideRunOpenStrategy({ hasExistingContext: false, isExistingContextSubscribed: false })).toBe('OPEN_FROM_STREAM');
    expect(decideRunOpenStrategy({ hasExistingContext: true, isExistingContextSubscribed: false })).toBe('OPEN_FROM_STREAM');
  });
});
