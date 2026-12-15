/** The client keeps one margin inside its tool call; transport consumes one more.
 * Only the receiving node deducts the time for starting the copy (SR-028). */
const TRANSPORT_MS = 10_000;
const START_MS = 10_000;
const MIN_ROUTING_MS = 10_000;

export const peerStartWindow = (callBoundMs: number) => {
  const httpTimeoutMs = callBoundMs - TRANSPORT_MS;
  return { httpTimeoutMs, answerWithinMs: httpTimeoutMs - TRANSPORT_MS };
};

/** An older sender waits 50 s and provides no field: retain the original 40 s routing window. */
export const startRoutingMs = (limitMs: number, answerWithinMs = 50_000): number => {
  const budget = Math.min(limitMs, answerWithinMs - START_MS);
  return budget < MIN_ROUTING_MS ? 0 : budget;
};
