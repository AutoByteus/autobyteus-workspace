/** The image a computer with AutoByteus starts from (advanced setting; validation builds use a locally built image). */
export const COMPUTER_NODE_IMAGE_SETTING = "AUTOBYTEUS_COMPUTER_NODE_IMAGE";
/** The release this node runs, given by the desktop app that started it (DESIGN rule 9: a computer's node runs the same). */
export const RELEASE_VERSION_SETTING = "AUTOBYTEUS_RELEASE_VERSION";

/**
 * Limits per node (autobyteus-808 REQ-021): computers running at a time (temporary and kept counted together), kept
 * computers, and the idle minutes after which a running computer goes (temporary: removed; kept: stopped).
 */
export const COMPUTER_LIMITS = Object.freeze({
  maxRunning: 4,
  maxKept: 4,
  memory: "6g",
  cpus: "4",
  idleMinutes: 30,
});
