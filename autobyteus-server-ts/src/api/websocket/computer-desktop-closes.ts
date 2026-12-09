/**
 * The close codes of a computer's desktop stream, one set for both of its routes (autobyteus-752, O-12): Studio's
 * `/ws/computer-desktop` and an application page's `…/computers/:computerId/desktop`. Besides the node access gate's
 * 4401/4403.
 */
export const COMPUTER_DESKTOP_INVALID_REQUEST = { code: 4400, reason: "COMPUTER_DESKTOP_INVALID_REQUEST" } as const;
/** No such computer, not ready, removed, or (a page's route) not this application's. */
export const COMPUTER_DESKTOP_UNAVAILABLE = { code: 4404, reason: "COMPUTER_DESKTOP_UNAVAILABLE" } as const;
export const COMPUTER_DESKTOP_TOO_MANY_VIEWERS = { code: 4429, reason: "COMPUTER_DESKTOP_TOO_MANY_VIEWERS" } as const;
/** The stream's own closes: the viewer broke the protocol; the computer went away while viewed. */
export const COMPUTER_DESKTOP_STREAM_CLOSES = Object.freeze({
  viewerProtocol: { code: 4400, reason: "COMPUTER_DESKTOP_VIEWER_PROTOCOL" },
  disconnected: { code: 4502, reason: "COMPUTER_DESKTOP_DISCONNECTED" },
});
