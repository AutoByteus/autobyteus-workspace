import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { pathInside } from "../../../file-shares/file-share.js";
import type { FileShares } from "../../../file-shares/file-shares.js";
import { isAbsenceError, type WorkspaceSkillLinks, type WorkspaceSkillSyncFileSystem } from "./workspace-skill-links.js";
import type { AcquisitionOutcome } from "./workspace-skill-registry.js";

export type SharedSkillShares = Pick<FileShares, "shareOf" | "skillLinksDir" | "onChanged">;

/** What is at a path: nothing, a link, or a file or folder that is not one. */
type Found =
  | Readonly<{ kind: "link"; text: string; target: string }>
  | Readonly<{ kind: "non-symlink"; pathType: "file" | "directory" | "other" }>
  | null;

type Hold = Readonly<{ link: string; source: string }>;
type Publish = Readonly<{ claim: boolean; previous: string | null; name: string }>;

const READY: AcquisitionOutcome = Object.freeze({ kind: "ready" });
const ABSENT: AcquisitionOutcome = Object.freeze({ kind: "absent" });

/**
 * A skill in a workspace of a shared folder (autobyteus-834). Every computer that shares the folder sees the same entry
 * `<workspace>/<tool folder>/skills/<name>`, so it points to `<skill links folder>/<hash of its shared path>`: the same
 * text everywhere, and on each computer a link of its own to its own copy of the skill. This owner decides that link's
 * name, what may be done with the workspace's entry, and which held entries use a link. While the folder is shared, the
 * workspace's entry is never removed. The materializer's registry decides who holds an entry.
 */
export class SharedWorkspaceSkillEntry {
  /** By workspace entry: the same folder can be held by its real and its shared path, both using one link. */
  private readonly held = new Map<string, Hold>();
  private watching = false;

  constructor(private readonly deps: Readonly<{
    shares(): SharedSkillShares;
    links: Pick<WorkspaceSkillLinks, "sourceCollisionError" | "pathStateCollisionError">;
    fileSystem: WorkspaceSkillSyncFileSystem;
    /** The materializer goes through the entries it holds (`settle`), when sharing begins or ends. */
    settleHeld(): Promise<void>;
  }>) {}

  /** Listens to the shares, from before the first entry is held. */
  watch(): void {
    if (this.watching) return;
    this.deps.shares().onChanged(() => this.deps.settleHeld());
    this.watching = true;
  }

  /** The entry of a workspace in a share; null when it is in none, and the ordinary rules apply. */
  async acquire(entry: string, source: string, claim: boolean, name: string): Promise<AcquisitionOutcome | null> {
    const link = await this.linkFor(entry);
    if (link === null) {
      await this.forgetStaleLink(entry);
      return null;
    }
    return this.publish(entry, link, source, { claim, previous: null, name });
  }

  /** Where the entry of a workspace in a share points to; null outside every share. */
  async linkFor(entry: string): Promise<string | null> {
    const shares = this.deps.shares();
    const share = await shares.shareOf(entry);
    const directory = share ? await shares.skillLinksDir() : null;
    return share && directory ? path.join(directory, createHash("sha256").update(share.sharedPath).digest("hex").slice(0, 32)) : null;
  }

  /**
   * Makes the link and the workspace's entry. Without an await, so that no release and no change of the shares comes
   * between them. `previous` is the source this entry had before a managed skill moved on.
   */
  publish(entry: string, link: string, source: string, { claim, previous, name }: Publish): AcquisitionOutcome {
    const { fileSystem } = this.deps;
    const found = this.at(entry);
    const collision = (taken: NonNullable<Found>): AcquisitionOutcome => ({ kind: "workspace-owned",
      error: this.deps.links.pathStateCollisionError(name, entry, source, taken.kind === "link"
        ? { kind: "live-different-symlink", rawTargetPath: taken.text, resolvedTargetPath: taken.target } : taken) });
    if (found === null) {
      if (!claim) return ABSENT;
      this.point(link, source, previous, name, entry);
      fileSystem.mkdirSync(path.dirname(entry), { recursive: true });
      fileSystem.symlinkSync(link, entry, "dir");
    } else if (found.kind !== "link") {
      return collision(found);
    } else if (found.text === link) {
      // A discoverable skill that already has it here needs no hold, as today.
      if (!claim && this.same(link, source)) return ABSENT;
      this.point(link, source, previous, name, entry);
    } else if (this.same(found.target, source) || (previous !== null && this.same(found.target, previous))) {
      // A relative link is the project's own and means the same on every computer. An absolute one is this computer's
      // ordinary link: it ends at the same skill, so replacing it in one step is not seen by a running agent.
      if (!path.isAbsolute(found.text)) return ABSENT;
      this.point(link, source, previous, name, entry);
      this.replace(entry, link);
    } else if (!this.exists(found.target)) {
      // A broken link with another text: an ordinary link of another computer, left by a crash.
      this.point(link, source, previous, name, entry);
      this.replace(entry, link);
    } else {
      return collision(found);
    }
    this.held.set(entry, Object.freeze({ link, source }));
    return READY;
  }

  /** Releases a held entry's link; the entry stays. Null when the entry is not one of a share. */
  release(entry: string): Promise<void> | null {
    const hold = this.held.get(entry);
    if (!hold) return null;
    try {
      this.dropLink(hold, entry);
      this.held.delete(entry);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    }
  }

  /** A skill that is not there any more: in a share the entry stays, and its link here goes unless another uses it. */
  async keep(entry: string): Promise<boolean> {
    const link = await this.linkFor(entry);
    const found = link === null ? null : this.at(entry);
    if (link === null || found?.kind !== "link" || found.text !== link) return false;
    if (!this.used(link) && this.at(link)?.kind === "link") this.deps.fileSystem.unlinkSync(link);
    return true;
  }

  /**
   * Sharing began or ended for an entry the materializer holds: into the share, the entry is replaced by the shared one;
   * out of it, by an ordinary link again. A running agent finds its skill at every moment. `stillHeld` is asked after
   * the shares were read, so that a released entry is left alone.
   */
  async settle(entry: string, source: string, name: string, stillHeld: () => boolean): Promise<void> {
    const link = await this.linkFor(entry);
    if (!stillHeld()) return;
    const hold = this.held.get(entry);
    if (link !== null) {
      if (hold?.link === link || this.at(entry) === null) return;
      const outcome = this.publish(entry, link, source, { claim: true, previous: hold?.source ?? null, name });
      if (outcome.kind === "ready" && hold) this.dropLink(hold, entry);
      return;
    }
    if (!hold) return;
    // Gone with the share: only released. Otherwise the ordinary link, before the link it used goes.
    const found = this.at(entry);
    if (found?.kind === "link" && found.text === hold.link) this.replace(entry, hold.source);
    this.held.delete(entry);
    this.dropLink(hold, entry);
  }

  /** The link in the skill links folder, to `source`. One that no held entry uses is ours, and is replaced. */
  private point(link: string, source: string, previous: string | null, name: string, entry: string): void {
    const { fileSystem } = this.deps;
    const found = this.at(link);
    if (found === null) {
      fileSystem.mkdirSync(path.dirname(link), { recursive: true });
      fileSystem.symlinkSync(source, link, "dir");
      return;
    }
    if (found.kind !== "link") throw this.deps.links.sourceCollisionError(name, link, "an entry that is not a link", source);
    if (this.same(found.target, source)) return;
    const usedElsewhere = [...this.held].some(([other, hold]) => other !== entry && hold.link === link && !this.same(hold.source, source));
    if (usedElsewhere && !(previous !== null && this.same(found.target, previous))) {
      throw this.deps.links.sourceCollisionError(name, link, found.target, source);
    }
    this.replace(link, source);
  }

  /** Removes a released link unless another held entry uses it. */
  private dropLink(hold: Hold, entry: string): void {
    if (this.used(hold.link, entry)) return;
    const found = this.at(hold.link);
    if (found?.kind === "link" && this.same(found.target, hold.source)) this.deps.fileSystem.unlinkSync(hold.link);
  }

  private used(link: string, except?: string): boolean {
    return [...this.held].some(([entry, hold]) => entry !== except && hold.link === link);
  }

  /** Outside every share an entry may still name a link that no run holds any more: it goes, and the entry is broken. */
  private async forgetStaleLink(entry: string): Promise<void> {
    const directory = await this.deps.shares().skillLinksDir();
    const found = directory === null ? null : this.at(entry);
    if (directory === null || found?.kind !== "link" || !pathInside(directory, found.target) || this.used(found.target)) return;
    if (this.at(found.target)?.kind === "link") this.deps.fileSystem.unlinkSync(found.target);
  }

  private at(target: string): Found {
    const { fileSystem } = this.deps;
    try {
      const stats = fileSystem.lstatSync(target);
      if (!stats.isSymbolicLink()) {
        return { kind: "non-symlink", pathType: stats.isFile() ? "file" : stats.isDirectory() ? "directory" : "other" };
      }
      const text = String(fileSystem.readlinkSync(target));
      return { kind: "link", text, target: path.resolve(path.dirname(target), text) };
    } catch (error) {
      if (isAbsenceError(error)) return null;
      throw error;
    }
  }

  /** Puts a link to `text` in the place of the link at `target`, in one step. */
  private replace(target: string, text: string): void {
    const { fileSystem } = this.deps;
    const temporary = path.join(path.dirname(target), `.skill-link-${randomUUID()}`);
    fileSystem.symlinkSync(text, temporary, "dir");
    try {
      fileSystem.renameSync(temporary, target);
    } catch (error) {
      fileSystem.unlinkSync(temporary);
      throw error;
    }
  }

  private exists(target: string): boolean {
    try {
      this.deps.fileSystem.statSync(target);
      return true;
    } catch (error) {
      if (isAbsenceError(error)) return false;
      throw error;
    }
  }

  private same(left: string, right: string): boolean {
    if (path.resolve(left) === path.resolve(right)) return true;
    try {
      return this.deps.fileSystem.realpathSync(left) === this.deps.fileSystem.realpathSync(right);
    } catch (error) {
      if (isAbsenceError(error)) return false;
      throw error;
    }
  }
}
