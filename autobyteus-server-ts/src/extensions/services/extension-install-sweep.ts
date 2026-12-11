import fs from "node:fs/promises";
import { isExtensionId } from "../domain/extension-description.js";
import { errorMessage } from "../domain/extension-error.js";
import { SERVER_PART_STOP_TIMEOUT_MS, type ServerPartHost } from "../server-parts/server-part-host.js";
import type { ExtensionLog } from "../storage/extension-log.js";
import type { ExtensionStateStore } from "../storage/extension-state-store.js";
import { readInstalledExtension } from "../storage/installed-extension.js";

export type ExtensionInstallSweepDependencies = Readonly<{ store: ExtensionStateStore; host: ServerPartHost; log: ExtensionLog }>;

/** The Extension Manager's per-extension reservation: the step runs with the extension marked busy, or it throws. */
export type ExtensionReservation = (id: string, step: () => Promise<void>) => Promise<void>;

/**
 * autobyteus-770 DS-001 (MP-1, REQ-004): what an Install or Update cut by a quit or a crash left. A folder with no
 * `state.json` entry and no `package/` (Install writes the entry only after the swap) is deleted, and a `package.new/`
 * beside an installed `package/` too; each after its staged part's `stop(ctx)` when it loads. An unfinished Install's
 * short folder (`ctx.shortDir`, SR-007) is deleted with it; an Update's is kept. Nothing when `state.json`
 * cannot be read. Each extension under its reservation, so an Install the owner starts meanwhile is never deleted; a
 * busy one is skipped.
 */
export const sweepUnfinishedInstalls = async (deps: ExtensionInstallSweepDependencies, reserve: ExtensionReservation): Promise<void> => {
  const states = await deps.store.readIfReadable();
  if (!states) return;
  const exists = (target: string) => fs.access(target).then(() => true, () => false);
  for (const id of (await deps.store.folderNames()).filter(isExtensionId)) {
    await reserve(id, async () => {
      const staged = deps.store.stagedPackageDir(id);
      const unfinished = !states[id] && !(await exists(deps.store.packageDir(id)));
      if (!unfinished && !(await exists(staged))) return;
      // Its own description decides its context (a `computer-engine` part's machine is in its short folder, SR-007).
      const description = await readInstalledExtension(staged, id).then((read) => (read.kind === "readable" ? read.description : null));
      const part = await deps.host.load(id, staged, deps.store.dataDir(id), description, deps.store.shortDir(id)).catch(() => null);
      await part?.stop(SERVER_PART_STOP_TIMEOUT_MS).catch((error) => deps.log.append(id, `stop failed: ${errorMessage(error)}`));
      // The short folder first, so a sweep cut here finds `<id>/` again at the next start.
      if (unfinished) await fs.rm(deps.store.shortDir(id), { recursive: true, force: true });
      await fs.rm(unfinished ? deps.store.folder(id) : staged, { recursive: true, force: true });
      if (!unfinished) deps.log.append(id, "start: removed an unfinished update's package.new");
    }).catch((error) => console.warn(`EXTENSION_SWEEP_SKIPPED: ${id}: ${errorMessage(error)}`));
  }
};
