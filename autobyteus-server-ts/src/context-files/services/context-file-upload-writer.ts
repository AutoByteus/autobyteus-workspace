import fs from "node:fs";
import { finished, pipeline } from "node:stream/promises";
import { Transform, Writable } from "node:stream";
import type { MultipartFile } from "@fastify/multipart";
import { allowedMimeTypes } from "../domain/context-file-upload-policy.js";
import {
  ContextFileDiskFullError, UnsupportedContextFileTypeError, isDiskFullError,
} from "../domain/context-file-upload-errors.js";

/** Reads the rest of an upload and throws it away; a route calls it before every refusal after `request.file()`, so the connection can finish. */
export async function discardUploadedFile(file: MultipartFile): Promise<void> {
  try { await pipeline(file.file, new Transform({ transform(_chunk, _encoding, callback) { callback(); } })); }
  catch { /* the client went away; nothing is left to read */ }
}

/**
 * Neutral, exclusive byte writer. Ownership and names are supplied by the caller. There is no size limit (autobyteus-673
 * SR-004): the node's free disk is the bound. A write the disk has no room for reads the rest of the file and discards
 * it (not cut off: an undrained request keeps the connection busy), removes the partial file, and fails with
 * `ContextFileDiskFullError`.
 */
export async function writeContextFileUpload(file: MultipartFile, filePath: string): Promise<number> {
  if (!allowedMimeTypes.has(file.mimetype)) throw new UnsupportedContextFileTypeError(file.mimetype);
  let bytes = 0;
  const count = new Transform({ transform(chunk, _encoding, callback) { bytes += chunk.length; callback(null, chunk); } });
  let created = false;
  const output = fs.createWriteStream(filePath, { flags: "wx" });
  output.on("open", () => { created = true; });
  // The file's own errors reach the sink's callbacks; this keeps a later one from being unhandled.
  output.on("error", () => undefined);
  let diskFull: NodeJS.ErrnoException | null = null;
  const settle = (error: Error | null | undefined, callback: (error?: Error | null) => void) => {
    if (error && isDiskFullError(error)) { diskFull = error as NodeJS.ErrnoException; callback(); } else callback(error);
  };
  // Writes to the file until the disk is full; from then on it reads the rest and discards it.
  const sink = new Writable({
    write(chunk, _encoding, callback) {
      if (diskFull) { callback(); return; }
      output.write(chunk, (error) => settle(error, callback));
    },
    final(callback) {
      if (diskFull) { output.destroy(); callback(); return; }
      output.end();
      finished(output).then(() => callback(), (error: Error) => settle(error, callback));
    },
  });
  try {
    await pipeline(file.file, count, sink);
    if (diskFull) throw new ContextFileDiskFullError(String((diskFull as NodeJS.ErrnoException).code));
    return bytes;
  } catch (error) {
    output.destroy();
    if (created) await fs.promises.rm(filePath, { force: true });
    throw error;
  }
}
