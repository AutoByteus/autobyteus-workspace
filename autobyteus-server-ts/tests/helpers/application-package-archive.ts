import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { create, Header } from "tar";

/** A released application package file for tests: a `.tar.gz` of an importable package root (design-spec C-2). */
export type TestPackageFile = Readonly<{ bytes: Buffer; sha256: string }>;

export const sha256Of = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** A `.tar.gz` of one small file per name, written header by header, so a name can be absolute or hold `..` as a hostile archive does. */
export const packTestEntryNames = (names: readonly string[]): TestPackageFile => {
  const body = Buffer.from("x");
  const blocks: Buffer[] = [];
  for (const name of names) {
    const header = new Header({ path: name, type: "File", size: body.length, mode: 0o644 });
    header.encode();
    blocks.push(header.block as Buffer, Buffer.concat([body, Buffer.alloc(512 - body.length)]));
  }
  blocks.push(Buffer.alloc(1024));
  const bytes = gzipSync(Buffer.concat(blocks));
  return { bytes, sha256: sha256Of(bytes) };
};

/** Packs `files` (relative path → text) into a `.tar.gz`. `links` adds symbolic links (relative path → target). */
export const packTestPackageFile = async (input: Readonly<{
  files: Readonly<Record<string, string>>;
  links?: Readonly<Record<string, string>>;
}>): Promise<TestPackageFile> => {
  const work = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-test-package-"));
  try {
    const source = path.join(work, "source");
    for (const [name, text] of Object.entries(input.files)) {
      const target = path.join(source, name);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, text);
    }
    for (const [name, target] of Object.entries(input.links ?? {})) {
      await fs.mkdir(path.dirname(path.join(source, name)), { recursive: true });
      await fs.symlink(target, path.join(source, name));
    }
    const archive = path.join(work, "package.tar.gz");
    await create({ gzip: true, file: archive, cwd: source, portable: true },
      [...Object.keys(input.files), ...Object.keys(input.links ?? {})]);
    const bytes = await fs.readFile(archive);
    return { bytes, sha256: sha256Of(bytes) };
  } finally {
    await fs.rm(work, { recursive: true, force: true });
  }
};

/** A package holding one application folder with a manifest naming `name`; `extra` adds files under the package root. */
export const packTestApplication = (applicationId: string, options: Readonly<{ name?: string; version?: string; extra?: Record<string, string> }> = {}) =>
  packTestPackageFile({
    files: {
      [`applications/${applicationId}/application.json`]: JSON.stringify({ manifestVersion: "5", id: applicationId, name: options.name ?? applicationId }),
      [`applications/${applicationId}/version.txt`]: options.version ?? "1.0.0",
      ...(options.extra ?? {}),
    },
  });
