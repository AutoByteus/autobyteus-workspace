import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Replaces `destination` with `text` in one rename: a reader sees the old file or the new one, never half of one.
 * The file gets exactly `mode` (no umask). Callers must not await between validation and this rename.
 */
export function writeAtomicTextSync(destination: string, text: string, mode: number): void {
  const temporary = path.join(path.dirname(destination), `.${path.basename(destination)}.${randomUUID()}.tmp`);
  let fd: number | undefined;
  try {
    fd = fs.openSync(temporary, "wx", mode);
    fs.fchmodSync(fd, mode);
    fs.writeFileSync(fd, text, "utf8");
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    fs.renameSync(temporary, destination);
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    try { fs.unlinkSync(temporary); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.warn("Metadata temporary cleanup failed", error);
    }
  }
}
