/**
 * What an agent turn gives a command tool, so that a message waiting in the turn can move the running command to the
 * background, and the next command is held back until the agent has read it.
 */
export interface ForegroundCommandControl {
  /** A command was moved for a message the agent has not read yet: no further command is started. */
  readonly holdsNextCommand: boolean;
  /** A command runs and `moveToBackground` can move it. The returned function takes the offer back. */
  running(moveToBackground: () => void): () => void;
}
