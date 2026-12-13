import type { ComputerDocker } from "./computer-docker.js";
import { ComputerRefusal } from "./computer-refusal.js";
import type { ComputerProgress } from "./computer-views.js";

/** Docker's answers for an image that does not exist or cannot be pulled. */
const UNKNOWN_IMAGE = /manifest unknown|not found|pull access denied|repository does not exist/i;

/**
 * A computer's image preparation (DS-L3): the image is pulled when the engine does not have it, with the bytes so far
 * in the progress map the list shows (C-E `progress`), cleared when the pull ends either way. `signal` cancels the pull
 * (a kept computer's start that was ended): it rejects with the signal's reason.
 */
export class ComputerImagePulls {
  private readonly progress = new Map<string, ComputerProgress>();

  constructor(private readonly deps: Readonly<{ docker: Pick<ComputerDocker, "imagePresent" | "pullImage"> }>) {}

  /** Each downloading computer's progress, by computer ID. */
  current(): ReadonlyMap<string, ComputerProgress> {
    return this.progress;
  }

  async prepare(
    computerId: string,
    image: string,
    shownAs: Readonly<{ what: ComputerProgress["what"]; version: string | null }>,
    signal?: AbortSignal,
  ): Promise<void> {
    if (await this.deps.docker.imagePresent(image)) return;
    signal?.throwIfAborted();
    this.progress.set(computerId, Object.freeze({ ...shownAs, doneBytes: 0, totalBytes: 0 }));
    try {
      await this.deps.docker.pullImage(image, (bytes) => this.progress.set(computerId, Object.freeze({ ...shownAs, ...bytes })), signal);
    } catch (error) {
      signal?.throwIfAborted();
      const message = error instanceof Error ? error.message : String(error);
      if (UNKNOWN_IMAGE.test(message)) throw new ComputerRefusal("COMPUTER_IMAGE_UNKNOWN", `The image ${image} is not available.`);
      throw new ComputerRefusal("COMPUTER_START_FAILED", `The computer's image could not be downloaded: ${message.slice(0, 300)}`);
    } finally {
      this.progress.delete(computerId);
    }
  }
}
