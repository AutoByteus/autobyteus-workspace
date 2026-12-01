/**
 * Where a member load puts a live tool call that the stored conversation window does not hold (autobyteus-681 S-2,
 * DEC-002). It is **older** than the window when the window does not start at the run's beginning
 * (`hasEarlierActiveTraceEvents`) and the call's own time (its Activity time, a node time like the window's) is before
 * the window's first entry: it stays in the Activity panel only. Otherwise it is **newer** (not yet stored; memory is
 * written beside the stream): it joins the latest agent block. A call with no Activity time counts as newer.
 */
export type UnstoredToolCallPlace = 'older' | 'newer';

export const placeUnstoredToolCall = (input: Readonly<{
  windowHasEarlier: boolean;
  windowStart: Date | null;
  activityTime: Date | null;
}>): UnstoredToolCallPlace =>
  input.windowHasEarlier && input.windowStart && input.activityTime
    && input.activityTime.getTime() < input.windowStart.getTime() ? 'older' : 'newer';
