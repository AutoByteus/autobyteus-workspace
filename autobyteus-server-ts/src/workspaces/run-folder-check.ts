/**
 * Asked before a runtime touches a run's folder (autobyteus-834): the sentence that refuses the start, or null. The
 * composition gives the workspace manager the check of the file shares; a host without one checks nothing.
 */
export type RunFolderCheck = Readonly<{ unavailable(folder: string): Promise<string | null> }>;

/** A run cannot start in its folder now. The message is the sentence the chat shows. */
export class RunFolderUnavailableError extends Error {
  constructor(sentence: string) {
    super(sentence);
    this.name = "RunFolderUnavailableError";
  }
}
