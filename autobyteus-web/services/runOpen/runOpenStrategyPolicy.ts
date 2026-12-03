/**
 * How a run opens (autobyteus-688 C-1, UC-2): its view is its own stream's snapshot, folded, whether the run is active
 * or stopped. A context whose stream is connected is kept: the stream keeps it current. Otherwise the run opens with an
 * empty view and its stream's snapshot fills it.
 */
export type RunOpenStrategy = 'KEEP_STREAMED_CONTEXT' | 'OPEN_FROM_STREAM';

export interface RunOpenStrategyInput {
  hasExistingContext: boolean;
  isExistingContextSubscribed: boolean;
}

export const decideRunOpenStrategy = (input: RunOpenStrategyInput): RunOpenStrategy =>
  input.hasExistingContext && input.isExistingContextSubscribed ? 'KEEP_STREAMED_CONTEXT' : 'OPEN_FROM_STREAM';
