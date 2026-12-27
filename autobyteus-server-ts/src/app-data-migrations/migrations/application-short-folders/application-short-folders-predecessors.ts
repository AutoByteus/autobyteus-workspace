/**
 * How each migration registered before `20261204_application_short_folders` acts on what it moves (guideline §4,
 * "Registry order and late predecessors"): `workspaceRootPath` values that point into an application's folder. Checked
 * against each migration's code (autobyteus-732 implementation, A-07): `none` writes no `workspaceRootPath`, so neither
 * of them can write an old folder path after this one ran, and neither gets a follow-up.
 */
export type ApplicationShortFoldersPredecessorClass = "none";

export const APPLICATION_SHORT_FOLDERS_PREDECESSORS: Readonly<Record<string, ApplicationShortFoldersPredecessorClass>> = Object.freeze({
  "20261130_message_sender_marks": "none",
  "20261201_peers_to_node_keys": "none",
});
