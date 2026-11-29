import fs from "node:fs/promises";
import fsSync from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MultipartFile } from "@fastify/multipart";
import { writeContextFileUpload, discardUploadedFile } from "../../../src/context-files/services/context-file-upload-writer.js";
import { ContextFileDiskFullError, UnsupportedContextFileTypeError } from "../../../src/context-files/domain/context-file-upload-errors.js";

describe("Neutral context byte writer (no size limit; autobyteus-673 SR-004)", () => {
  let dir: string;
  beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), "context-writer-unit-")); });
  afterEach(async () => { vi.restoreAllMocks(); await fs.rm(dir, { recursive: true, force: true }); });
  const input = (bytes: number, mimetype: string) => {
    const stream = Object.assign(Readable.from([Buffer.alloc(bytes)]), { truncated: false });
    return { file: { filename: "f", mimetype, file: stream } as unknown as MultipartFile, stream };
  };
  const gone = (p: string) => expect(fs.stat(p)).rejects.toMatchObject({ code: "ENOENT" });

  it("refuses an unaccepted type with a typed error before creating a file", async () => {
    const target = path.join(dir, "unsupported");
    const refused = await writeContextFileUpload(input(1, "application/octet-stream").file, target).catch((e) => e);
    expect(refused).toBeInstanceOf(UnsupportedContextFileTypeError);
    expect(refused.mimeType).toBe("application/octet-stream");
    await gone(target);
  });

  it("never replaces an existing file (exclusive create)", async () => {
    const target = path.join(dir, "file");
    await writeContextFileUpload(input(5, "text/plain").file, target);
    await expect(writeContextFileUpload(input(1, "text/plain").file, target)).rejects.toMatchObject({ code: "EEXIST" });
    expect((await fs.stat(target)).size).toBe(5);
  });

  // autobyteus-673 SR-004 (REQ-001): any accepted file is written whatever its size, documents and video alike.
  it.each([["a document", "application/pdf"], ["a video", "video/mp4"], ["an image", "image/png"]])(
    "writes %s of any size whole", async (_kind, mimetype) => {
      const target = path.join(dir, "large");
      expect(await writeContextFileUpload(input(5_000_000, mimetype).file, target)).toBe(5_000_000);
      expect((await fs.stat(target)).size).toBe(5_000_000);
    });

  // autobyteus-673 S-3 (REQ-005, AC-005): a full disk is its own typed error, and the partial file is removed.
  it.each(["ENOSPC", "EDQUOT"])("a write failing with %s gives ContextFileDiskFullError, reads the rest to its end and leaves no file", async (code) => {
    const createWriteStream = fsSync.createWriteStream.bind(fsSync);
    vi.spyOn(fsSync, "createWriteStream").mockImplementation(((filePath: string, options: unknown) => {
      // The real file is created and its first bytes written; the next write finds the disk full.
      const stream = createWriteStream(filePath, options as never);
      const write = stream._write.bind(stream);
      let written = 0;
      const full = Object.assign(new Error(`${code}: no space left on device, write`), { code });
      stream._write = (chunk, encoding, callback) => {
        written += chunk.length;
        if (written > 64) { callback(full); return; }
        write(chunk, encoding, callback);
      };
      stream._writev = (_chunks, callback) => callback(full);
      return stream;
    }) as never);
    const target = path.join(dir, "full.pdf");
    const stream = Object.assign(Readable.from([Buffer.alloc(50), Buffer.alloc(50), Buffer.alloc(50)]), { truncated: false });
    const file = { filename: "f", mimetype: "application/pdf", file: stream } as unknown as MultipartFile;
    const refused = await writeContextFileUpload(file, target).catch((e) => e);
    expect(refused).toBeInstanceOf(ContextFileDiskFullError);
    expect(refused).toMatchObject({ causeCode: code, message: "The node has no free disk space for this file." });
    // Drained like an over-limit file (not cut off): the request can finish and the reply be read.
    expect(stream.readableEnded).toBe(true);
    expect(stream.errored).toBeNull();
    await gone(target);
  });

  it("discardUploadedFile reads a part to its end and tolerates a part that is already gone", async () => {
    const { file, stream } = input(500, "text/plain");
    await discardUploadedFile(file);
    expect(stream.readableEnded).toBe(true);
    await discardUploadedFile(file);
    const broken = { file: Object.assign(Readable.from([]), {}) } as unknown as MultipartFile;
    broken.file.destroy(new Error("client went away"));
    await expect(discardUploadedFile(broken)).resolves.toBeUndefined();
  });
});
