import syncFs from "node:fs";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

/** Filesystem operations the workspace skill materializer performs on `<workspace>/<skills root>/<name>`. */
export type WorkspaceSkillFileSystem = Pick<typeof fs,
  "lstat" | "readlink" | "stat" | "realpath" | "mkdir" | "symlink" | "unlink">;

export type WorkspaceSkillSyncFileSystem = Pick<typeof syncFs,
  "lstatSync" | "readlinkSync" | "realpathSync" | "statSync" | "mkdirSync" | "symlinkSync" | "renameSync" | "unlinkSync">;

export type BrokenSymlinkState = { kind: "broken-symlink"; rawTargetPath: string; resolvedTargetPath: string; device: number; inode: number };

export type WorkspaceSkillPathState =
  | { kind: "missing" }
  | { kind: "same-source-symlink"; rawTargetPath: string; resolvedTargetPath: string }
  | BrokenSymlinkState
  | { kind: "live-different-symlink"; rawTargetPath: string; resolvedTargetPath: string }
  | { kind: "non-symlink"; pathType: "file" | "directory" | "other" };

export const isAbsenceError = (error: unknown): boolean => {
  const code = (error as NodeJS.ErrnoException)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
};

const resolveSymlinkTargetPath = (linkPath: string, targetPath: string): string =>
  path.resolve(path.dirname(linkPath), targetPath);

const pathTypeForStats = (
  stats: Awaited<ReturnType<typeof fs.lstat>>,
): "file" | "directory" | "other" =>
  stats.isFile() ? "file" : stats.isDirectory() ? "directory" : "other";

/** The folder name of a skill's link under a runtime's skills folder. */
export const workspaceSkillFolderName = (skillName: string): string =>
  skillName.replace(/\s+/g, " ").trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "skill";

/** Whether two paths are the same folder, by name or through links. */
export const sameFolderSync = (left: string, right: string,
  realpathSync: WorkspaceSkillSyncFileSystem["realpathSync"] = syncFs.realpathSync): boolean => {
  if (path.resolve(left) === path.resolve(right)) return true;
  try {
    return realpathSync(left) === realpathSync(right);
  } catch (error) {
    if (isAbsenceError(error)) return false;
    throw error;
  }
};

/**
 * A skill's link path is taken by something else. `found` is where a link that AutoByteus can have made there leads
 * (its text is an absolute path); null for a file, a folder or a relative link. `requested` is the source the run
 * asked for. `held` marks the refusals about a path that this server holds for another source.
 */
export class WorkspaceSkillCollisionError extends Error {
  constructor(message: string, readonly skillName: string, readonly entry: string,
    readonly found: string | null, readonly requested: string | null, readonly held: boolean) {
    super(message);
    this.name = "WorkspaceSkillCollisionError";
  }
}

/**
 * Link-level operations on one workspace skill path. They never decide ownership: the
 * materializer's registry does, and calls these inside its exclusive phases.
 */
export class WorkspaceSkillLinks {
  constructor(private readonly runtimeLabel: string, private readonly fileSystem: WorkspaceSkillFileSystem,
    private readonly sync: WorkspaceSkillSyncFileSystem = syncFs) {}

  async hasValidSkillManifest(sourceRootPath: string): Promise<boolean> {
    try {
      const stats = await this.fileSystem.stat(path.join(sourceRootPath, "SKILL.md"));
      return stats.isFile();
    } catch (error) {
      if (isAbsenceError(error)) return false;
      throw error;
    }
  }

  async inspectPath(materializedRootPath: string, sourceRootPath: string | null): Promise<WorkspaceSkillPathState> {
    let stats: Awaited<ReturnType<typeof fs.lstat>>;
    try {
      stats = await this.fileSystem.lstat(materializedRootPath);
    } catch (error) {
      if (isAbsenceError(error)) return { kind: "missing" };
      throw error;
    }
    if (!stats.isSymbolicLink()) {
      return { kind: "non-symlink", pathType: pathTypeForStats(stats) };
    }
    const rawTargetPath = await this.fileSystem.readlink(materializedRootPath);
    const resolvedTargetPath = resolveSymlinkTargetPath(materializedRootPath, rawTargetPath);
    try {
      await this.fileSystem.stat(resolvedTargetPath);
    } catch (error) {
      if (isAbsenceError(error)) {
        return { kind: "broken-symlink", rawTargetPath, resolvedTargetPath, device: stats.dev, inode: stats.ino };
      }
      throw error;
    }
    if (sourceRootPath && await this.pathsReferToSameTarget(resolvedTargetPath, sourceRootPath)) {
      return { kind: "same-source-symlink", rawTargetPath, resolvedTargetPath };
    }
    return { kind: "live-different-symlink", rawTargetPath, resolvedTargetPath };
  }

  async unlinkBrokenLinkIfStillMatching(materializedRootPath: string, expected: BrokenSymlinkState): Promise<boolean> {
    let stats: Awaited<ReturnType<typeof fs.lstat>>;
    try {
      stats = await this.fileSystem.lstat(materializedRootPath);
    } catch (error) {
      if (isAbsenceError(error)) return true;
      throw error;
    }
    if (!stats.isSymbolicLink() || stats.dev !== expected.device || stats.ino !== expected.inode) {
      return false;
    }
    const rawTargetPath = await this.fileSystem.readlink(materializedRootPath);
    if (rawTargetPath !== expected.rawTargetPath) return false;
    try {
      await this.fileSystem.stat(expected.resolvedTargetPath);
      return false;
    } catch (error) {
      if (!isAbsenceError(error)) throw error;
    }
    await this.unlinkIfPresent(materializedRootPath);
    return true;
  }

  async createOrAcceptSameSourceLink(materializedRootPath: string, sourceRootPath: string, skillName: string): Promise<void> {
    await this.fileSystem.mkdir(path.dirname(materializedRootPath), { recursive: true });
    try {
      await this.fileSystem.symlink(sourceRootPath, materializedRootPath, "dir");
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code !== "EEXIST") throw error;
      const state = await this.inspectPath(materializedRootPath, sourceRootPath);
      if (state.kind === "same-source-symlink") return;
      throw this.pathStateCollisionError(skillName, materializedRootPath, sourceRootPath, state);
    }
  }

  /** Removes the link only while it still points at `sourceRootPath` (never a replacement or user entry). */
  async removeLinkToSource(materializedRootPath: string, sourceRootPath: string): Promise<void> {
    let stats: Awaited<ReturnType<typeof fs.lstat>>;
    try {
      stats = await this.fileSystem.lstat(materializedRootPath);
    } catch (error) {
      if (isAbsenceError(error)) return;
      throw error;
    }
    if (!stats.isSymbolicLink()) return;
    const rawTargetPath = await this.fileSystem.readlink(materializedRootPath);
    const resolvedTargetPath = resolveSymlinkTargetPath(materializedRootPath, rawTargetPath);
    if (!(await this.pathsReferToSameTarget(resolvedTargetPath, sourceRootPath))) return;
    await this.unlinkIfPresent(materializedRootPath);
  }

  /** Exclusive, no-await managed-generation publication. No unowned entry is ever replaced. */
  replaceOwnedLinkSync(destination: string, previous: string | null, current: string,
    name: string, claim: boolean): boolean {
    if (!this.sync.statSync(path.join(current, "SKILL.md")).isFile()) throw new Error("Current skill manifest is unavailable.");
    const same = (left: string, right: string) => sameFolderSync(left, right, this.sync.realpathSync);
    const inspect = () => {
      try {
        const stats = this.sync.lstatSync(destination);
        if (!stats.isSymbolicLink()) {
          throw this.pathStateCollisionError(name, destination, current, { kind: "non-symlink", pathType: pathTypeForStats(stats) });
        }
        const raw = this.sync.readlinkSync(destination);
        const target = resolveSymlinkTargetPath(destination, raw);
        let broken = false;
        try { this.sync.statSync(target); } catch (error) {
          if (!isAbsenceError(error)) throw error;
          broken = true;
        }
        if (!same(target, current) && (!previous || !same(target, previous)) && !(!previous && broken)) {
          throw this.pathStateCollisionError(name, destination, current, broken
            ? { kind: "broken-symlink", rawTargetPath: raw, resolvedTargetPath: target, device: stats.dev, inode: stats.ino }
            : { kind: "live-different-symlink", rawTargetPath: raw, resolvedTargetPath: target });
        }
        return { raw, stats, target, broken };
      } catch (error) { if (isAbsenceError(error)) return null; throw error; }
    };
    const old = inspect();
    if (!claim && !old?.broken) return false;
    if (old && same(old.target, current)) return true;
    const temporary = path.join(path.dirname(destination), `.skill-link-${randomUUID()}`);
    this.sync.symlinkSync(current, temporary, "dir");
    try {
      const final = inspect();
      if (Boolean(final) !== Boolean(old) || (final && old &&
          (final.raw !== old.raw || final.stats.dev !== old.stats.dev || final.stats.ino !== old.stats.ino))) {
        throw new Error("Workspace skill link changed during transfer.");
      }
      if (!old) {
        // symlink is exclusive, unlike rename onto an absent path observed earlier.
        this.sync.symlinkSync(current, destination, "dir");
      } else {
        try { this.sync.renameSync(temporary, destination); }
        catch (error) {
          // Windows may not replace a directory symlink by rename. Re-prove ownership.
          if (process.platform !== "win32" || !["EEXIST", "EPERM", "EACCES"].includes((error as NodeJS.ErrnoException).code ?? "")) throw error;
          const retry = inspect();
          if (!retry || retry.raw !== old.raw || retry.stats.ino !== old.stats.ino || retry.stats.dev !== old.stats.dev) throw error;
          this.sync.unlinkSync(destination);
          try { this.sync.symlinkSync(current, destination, "dir"); }
          catch (createError) {
            try {
              this.sync.lstatSync(destination);
            } catch (absent) {
              if (isAbsenceError(absent)) {
                try { this.sync.symlinkSync(old.raw, destination, "dir"); } catch { /* owned entry remains retryable */ }
              }
            }
            throw createError;
          }
        }
      }
      return true;
    } finally {
      try { this.sync.unlinkSync(temporary); } catch (error) { if (!isAbsenceError(error)) console.warn(error); }
    }
  }

  /** The path, or a shared link, is held here for another source. */
  sourceCollisionError(skillName: string, materializedRootPath: string, existingSource: string,
    requestedSource: string): WorkspaceSkillCollisionError {
    return new WorkspaceSkillCollisionError(
      `Workspace skill path collision for ${this.runtimeLabel} skill '${skillName}': path '${materializedRootPath}' is being materialized from '${existingSource}' instead of '${requestedSource}'.`,
      skillName, path.resolve(materializedRootPath), path.isAbsolute(existingSource) ? existingSource : null, requestedSource, true,
    );
  }

  pathStateCollisionError(
    skillName: string,
    materializedRootPath: string,
    sourceRootPath: string | null,
    state: WorkspaceSkillPathState,
  ): WorkspaceSkillCollisionError {
    const detail = state.kind === "live-different-symlink"
      ? `already points to live target '${state.resolvedTargetPath}'${sourceRootPath ? ` instead of '${sourceRootPath}'` : ""}`
      : state.kind === "non-symlink"
        ? `already exists as a ${state.pathType}`
        : state.kind === "broken-symlink"
          ? `is a broken symlink to '${state.resolvedTargetPath}'`
          : state.kind === "missing"
            ? "changed during an exclusive link creation"
            : `already points to the configured source but is not owned by this request`;
    return new WorkspaceSkillCollisionError(
      `Workspace skill path collision for ${this.runtimeLabel} skill '${skillName}': path '${materializedRootPath}' ${detail}.`,
      skillName, path.resolve(materializedRootPath),
      state.kind === "live-different-symlink" && path.isAbsolute(state.rawTargetPath) ? state.resolvedTargetPath : null,
      sourceRootPath, false,
    );
  }

  private async pathsReferToSameTarget(leftPath: string, rightPath: string): Promise<boolean> {
    if (path.resolve(leftPath) === path.resolve(rightPath)) return true;
    try {
      const [leftRealPath, rightRealPath] = await Promise.all([
        this.fileSystem.realpath(leftPath),
        this.fileSystem.realpath(rightPath),
      ]);
      return leftRealPath === rightRealPath;
    } catch (error) {
      if (isAbsenceError(error)) return false;
      throw error;
    }
  }

  private async unlinkIfPresent(targetPath: string): Promise<void> {
    try {
      await this.fileSystem.unlink(targetPath);
    } catch (error) {
      if (!isAbsenceError(error)) throw error;
    }
  }
}
