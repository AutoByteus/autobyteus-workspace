/**
 * The shared signed-list, download and archive code that Extensions and the application listing both use
 * (`src/distribution/`). The Extensions' own behavior through it is proved by tests/unit/extensions (REQ-012).
 */
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { create } from "tar";
import { CheckedDownloadError, downloadChecked } from "../../../src/distribution/checked-download.js";
import { unpackPackageArchive } from "../../../src/distribution/package-archive.js";
import { compareReleaseVersions } from "../../../src/distribution/release-version.js";

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
const answering = (body: Buffer, init: ResponseInit = {}): typeof fetch => async () => new Response(new Uint8Array(body), init);

describe("compareReleaseVersions", () => {
  it("compares x.y.z numerically", () => {
    expect(compareReleaseVersions("1.10.0", "1.9.9")).toBeGreaterThan(0);
    expect(compareReleaseVersions("1.0.0", "1.0.1")).toBeLessThan(0);
    expect(compareReleaseVersions("2.0.0", "2.0.0")).toBe(0);
  });
});

describe("downloadChecked", () => {
  const bytes = Buffer.from("a package");
  const request = { url: "https://example/p.tar.gz", sha256: sha256(bytes), timeoutMs: 1000, label: "Hello 1.0.0" };

  it("returns the bytes when their SHA-256 is the published one", async () => {
    expect((await downloadChecked(answering(bytes), request)).equals(bytes)).toBe(true);
  });

  it("refuses other bytes, naming nothing as installed", async () => {
    await expect(downloadChecked(answering(Buffer.from("other")), request)).rejects.toMatchObject({
      reason: "checksum", message: expect.stringContaining("Nothing was installed"),
    });
  });

  it("reports an unreachable server and an HTTP error with the label", async () => {
    const down: typeof fetch = async () => { throw new Error("offline"); };
    await expect(downloadChecked(down, request)).rejects.toThrow("The package of Hello 1.0.0 could not be downloaded: offline");
    await expect(downloadChecked(answering(bytes, { status: 404 }), request)).rejects.toThrow("HTTP 404.");
    await expect(downloadChecked(down, request)).rejects.toBeInstanceOf(CheckedDownloadError);
  });

  it("has no size limit unless maxBytes is given (the Extensions pass none)", async () => {
    const big = Buffer.alloc(3 * 1024 * 1024, 7);
    expect((await downloadChecked(answering(big), { ...request, sha256: sha256(big) })).length).toBe(big.length);
  });

  it("refuses a body over maxBytes, by its declared length and by what it really sends", async () => {
    const big = Buffer.alloc(2 * 1024 * 1024, 7);
    const limited = { ...request, sha256: sha256(big), maxBytes: 1024 * 1024 };
    await expect(downloadChecked(answering(big, { headers: { "content-length": String(big.length) } }), limited))
      .rejects.toMatchObject({ reason: "too-large" });
    const lying: typeof fetch = async () => new Response(new Uint8Array(big), { headers: { "content-length": "10" } });
    await expect(downloadChecked(lying, limited)).rejects.toMatchObject({ reason: "too-large" });
  });
});

describe("unpackPackageArchive", () => {
  let root: string;
  beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-distribution-")); });
  afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

  const pack = async (files: Record<string, string>, link?: { name: string; target: string }): Promise<string> => {
    const source = await fs.mkdtemp(path.join(root, "src-"));
    for (const [name, text] of Object.entries(files)) {
      await fs.mkdir(path.dirname(path.join(source, name)), { recursive: true });
      await fs.writeFile(path.join(source, name), text);
    }
    if (link) await fs.symlink(link.target, path.join(source, link.name));
    const archive = `${source}.tar.gz`;
    await create({ gzip: true, file: archive, cwd: source, portable: true }, [".", ...(link ? [link.name] : [])]);
    return archive;
  };

  it("unpacks files and folders into the target it creates", async () => {
    const target = path.join(root, "out", "deep");
    await unpackPackageArchive(await pack({ "applications/todo/application.json": "{}" }), target);
    expect(await fs.readFile(path.join(target, "applications", "todo", "application.json"), "utf8")).toBe("{}");
  });

  it("refuses the whole archive for a link", async () => {
    await expect(unpackPackageArchive(await pack({ "a.txt": "x" }, { name: "link", target: "/etc/passwd" }), path.join(root, "out")))
      .rejects.toThrow(/entry it may not have: link/);
  });
});
