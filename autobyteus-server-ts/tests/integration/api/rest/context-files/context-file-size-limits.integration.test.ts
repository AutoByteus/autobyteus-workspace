// Context-file uploads over real HTTP with no size limit (autobyteus-673 SR-004): any size is accepted, a full disk answers
// 507 with nothing left, the old size settings change nothing and `size-limits` is gone (404).
// The multipart plugin is registered without limits, as `build-studio-server.ts` does: its own file limit is then the
// app's body limit, 1 MiB, so each route must pass its own `limits.fileSize` (Infinity; AR-001) — the 2 MiB and 40 MiB
// cases fail if a route omits it.
// Also: any type accepted (autobyteus-101), owner-field errors, abort (P3), memory (AC-015) and the Project Task route's envelope (AC-012).
// Every refusal case also closes the app within a few seconds: an undrained refusal keeps the connection busy (P4).
// Run: pnpm -C autobyteus-server-ts exec vitest run tests/integration/api/rest/context-files/context-file-size-limits.integration.test.ts --no-watch
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import fastify, { type FastifyInstance } from "fastify";
import multipart from "@fastify/multipart";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ root: "", settings: new Map<string, string>() }));
vi.mock("../../../../../src/config/app-config-provider.js", () => ({
  appConfigProvider: { config: {
    getAppDataDir: (): string => state.root,
    getMemoryDir: (): string => `${state.root}/memory`,
    getBaseUrl: (): string => "http://localhost:8000",
    get: (key: string): string | undefined => state.settings.get(key),
  } },
}));

const projectTaskUploads = vi.hoisted(() => ({ dir: "" }));
vi.mock("../../../../../src/projects/services/project-task-context-drafts.js", async () => {
  const { writeContextFileUpload } = await import("../../../../../src/context-files/services/context-file-upload-writer.js");
  const { buildStoredFilename } = await import("../../../../../src/context-files/domain/context-file-upload-policy.js");
  const nodePath = await import("node:path");
  // The route's collaborator, replaced by the same writer the real store calls; the store is covered by its unit tests.
  return { getProjectTaskContextDrafts: () => ({
    uploadContextFile: async (_p: string, _d: string, file: { filename: string; mimetype: string }) =>
      writeContextFileUpload(file as never, nodePath.join(projectTaskUploads.dir, buildStoredFilename(file.filename, file.mimetype)))
        .then((sizeBytes) => ({ sizeBytes })),
  }) };
});

import { registerContextFileRoutes } from "../../../../../src/api/rest/context-files.js";
import { noDelegations } from "../../../../helpers/no-delegations.js";
import { registerProjectTaskContextRoutes } from "../../../../../src/api/rest/project-task-context-files.js";
const MiB = 1024 * 1024;

/** Makes the next context-file write find the disk full after its first bytes (the file exists, then ENOSPC). */
const diskFullAfterFirstWrite = () => {
  const createWriteStream = fs.createWriteStream.bind(fs);
  return vi.spyOn(fs, "createWriteStream").mockImplementation(((filePath: string, options: unknown) => {
    const stream = createWriteStream(filePath, options as never);
    const write = stream._write.bind(stream);
    let writes = 0;
    const full = Object.assign(new Error("ENOSPC: no space left on device, write"), { code: "ENOSPC" });
    stream._write = (chunk, encoding, callback) => { writes += 1; if (writes > 1) callback(full); else write(chunk, encoding, callback); };
    stream._writev = (_chunks, callback) => callback(full);
    return stream;
  }) as never);
};

const boundary = "----limits-boundary";
const draftOwner = { kind: "agent_draft", draftRunId: "draft-limits" };
const head = (owner: string | null, filename: string, type: string) => Buffer.from(
  (owner === null ? "" : `--${boundary}\r\nContent-Disposition: form-data; name="owner"\r\n\r\n${owner}\r\n`) +
  `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${type}\r\n\r\n`);
const tail = Buffer.from(`\r\n--${boundary}--\r\n`);

type Outcome = { status: number | null; body: string; json: Record<string, unknown> | null };
/** Streams a multipart body of `bytes` file bytes over real HTTP; `abortAfter` destroys the socket mid-body. */
const streamUpload = (port: number, urlPath: string, opts: {
  bytes: number; filename?: string; type?: string; owner?: string | null; abortAfter?: number;
}) => new Promise<Outcome>((resolve) => {
  const h = head(opts.owner === undefined ? JSON.stringify(draftOwner) : opts.owner, opts.filename ?? "clip.mp4", opts.type ?? "video/mp4");
  const req = http.request({ port, path: urlPath, method: "POST", headers: {
    "content-type": `multipart/form-data; boundary=${boundary}`, "content-length": h.length + opts.bytes + tail.length,
  } }, (res) => {
    let body = ""; res.on("data", (c) => { body += c; });
    res.on("end", () => resolve({ status: res.statusCode ?? null, body, json: body.startsWith("{") ? JSON.parse(body) : null }));
  });
  req.on("error", () => resolve({ status: null, body: "", json: null }));
  const chunk = Buffer.alloc(MiB, 7);
  let sent = 0;
  const pump = () => {
    if (sent === 0) req.write(h);
    while (sent < opts.bytes) {
      if (opts.abortAfter !== undefined && sent >= opts.abortAfter) { req.destroy(); return; }
      const n = Math.min(MiB, opts.bytes - sent); sent += n;
      if (!req.write(n === MiB ? chunk : chunk.subarray(0, n))) { req.once("drain", pump); return; }
    }
    req.end(tail);
  };
  pump();
});

const filesUnder = (dir: string): string[] => fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name)) : [];

describe("context-file uploads over real HTTP (no size limit)", () => {
  let tempDir: string; let app: FastifyInstance; let port: number;
  const draftFiles = () => filesUnder(tempDir);
  const upload = (opts: Parameters<typeof streamUpload>[2]) => streamUpload(port, "/rest/context-files/upload", opts);
  /** The server must be able to close right after a refusal: no request is left unread (P4). */
  const expectPromptClose = async () => {
    const closed = await Promise.race([app.close().then(() => "closed"), new Promise((r) => setTimeout(() => r("close-timeout"), 4000))]);
    expect(closed).toBe("closed");
  };

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "context-file-limits-"));
    state.root = tempDir; state.settings.clear(); projectTaskUploads.dir = path.join(tempDir, "task-uploads");
    fs.mkdirSync(projectTaskUploads.dir);
    app = fastify();
    await app.register(multipart);
    await app.register((scope) => registerContextFileRoutes(scope), { prefix: "/rest" });
    await app.register(registerProjectTaskContextRoutes, { prefix: "/rest" });
    await app.listen({ port: 0 }); port = (app.server.address() as { port: number }).port;
  });
  afterEach(async () => { vi.restoreAllMocks(); await app.close().catch(() => undefined); fs.rmSync(tempDir, { recursive: true, force: true }); });

  // AR-001 (REQ-001): through the registered plugin. With the route's limit omitted the plugin would stop each file at
  // 1 MiB; with Infinity both files are stored whole.
  it.each([
    ["a 2 MiB document", 2 * MiB, "deck.pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
    ["a 40 MiB document", 40 * MiB, "report.pdf", "application/pdf"],
    ["a 26 MiB video", 26 * MiB, "clip.mp4", "video/mp4"],
  ])("%s is accepted and its bytes are on disk (AR-001, REQ-001)", async (_name, bytes, filename, type) => {
    const result = await upload({ bytes, filename, type });
    expect(result.status).toBe(200);
    expect(result.json).toMatchObject({ phase: "draft", displayName: filename });
    expect(draftFiles().map((f) => fs.statSync(f).size)).toEqual([bytes]);
  }, 60_000);

  it("the old size settings change nothing: with either key set to 1, a 40 MiB document is accepted (AC-002)", async () => {
    state.settings.set("AUTOBYTEUS_CONTEXT_FILE_OTHER_MAX_MB", "1");
    state.settings.set("AUTOBYTEUS_CONTEXT_FILE_AUDIO_VIDEO_MAX_MB", "1");
    expect((await upload({ bytes: 40 * MiB, filename: "a.pdf", type: "application/pdf" })).status).toBe(200);
    expect((await upload({ bytes: 3 * MiB, filename: "b.mp4", type: "video/mp4" })).status).toBe(200);
    expect(draftFiles().map((f) => fs.statSync(f).size).sort((x, y) => x - y)).toEqual([3 * MiB, 40 * MiB]);
  }, 60_000);

  it("GET /context-files/size-limits is gone: 404 (AC-003)", async () => {
    expect((await app.inject({ method: "GET", url: "/rest/context-files/size-limits" })).statusCode).toBe(404);
  });

  it("a full disk answers 507 CONTEXT_FILE_DISK_FULL and leaves no file (AC-005)", async () => {
    diskFullAfterFirstWrite();
    const result = await upload({ bytes: 8 * MiB, filename: "full.pdf", type: "application/pdf" });
    expect(result).toMatchObject({ status: 507, json: { code: "CONTEXT_FILE_DISK_FULL", detail: "The node has no free disk space for this file." } });
    expect(draftFiles()).toEqual([]);
    await expectPromptClose();
  }, 60_000);

  // autobyteus-101 REQ-001: no type is refused; a 30 MiB file declared as octet-stream is stored whole, under its own name.
  it("a file of any type is accepted and stored whole under its own extension (autobyteus-101)", async () => {
    const result = await upload({ bytes: 30 * MiB, filename: "tool.exe", type: "application/octet-stream" });
    expect(result.status).toBe(200);
    expect(result.json).toMatchObject({ phase: "draft", displayName: "tool.exe", storedFilename: expect.stringMatching(/__tool\.exe$/) });
    expect(draftFiles().map((f) => fs.statSync(f).size)).toEqual([30 * MiB]);
    await expectPromptClose();
  }, 60_000);

  it.each([
    ["a missing owner field", null],
    ["an owner that is not JSON", "not json"],
    ["an owner that is not a draft owner", JSON.stringify({ kind: "agent_final", runId: "x" })],
  ])("%s answers 400 with detail only, reads the rest of the file, and closes promptly (AR-008)", async (_name, owner) => {
    const result = await upload({ bytes: 30 * MiB, owner });
    expect(result.status).toBe(400);
    expect(result.json).toEqual({ detail: expect.any(String) });
    expect(draftFiles()).toEqual([]);
    await expectPromptClose();
  }, 60_000);

  it("a client that disconnects mid-upload leaves no file (AC-007, AC-008; P3)", async () => {
    const result = await upload({ bytes: 40 * MiB, abortAfter: 8 * MiB });
    expect(result.status).toBeNull();
    await new Promise((r) => setTimeout(r, 1000));
    expect(draftFiles()).toEqual([]);
  }, 60_000);

  it("streams a 300 MiB video without holding it in memory (AC-015, P2)", async () => {
    global.gc?.();
    const base = process.memoryUsage().rss; let peak = base;
    const timer = setInterval(() => { peak = Math.max(peak, process.memoryUsage().rss); }, 50);
    const result = await upload({ bytes: 300 * MiB });
    clearInterval(timer);
    expect(result.status).toBe(200);
    expect(draftFiles().map((f) => fs.statSync(f).size)).toEqual([300 * MiB]);
    expect((peak - base) / MiB).toBeLessThan(150);
  }, 120_000);

  describe("Project Task upload route (AC-012)", () => {
    const taskUpload = (opts: Parameters<typeof streamUpload>[2]) =>
      streamUpload(port, "/rest/projects/p1/task-context-drafts/d1/context-files", opts);

    it("accepts a 26 MiB document, a 26 MiB video and a file of any type; answers 507 in its own error envelope, leaving no file", async () => {
      expect((await taskUpload({ bytes: 26 * MiB, filename: "a.pdf", type: "application/pdf" })).status).toBe(200);
      expect((await taskUpload({ bytes: 26 * MiB })).status).toBe(200);
      expect((await taskUpload({ bytes: 5 * MiB, filename: "a.exe", type: "application/octet-stream" })).status).toBe(200);
      diskFullAfterFirstWrite();
      const full = await taskUpload({ bytes: 8 * MiB, filename: "full.pdf", type: "application/pdf" });
      expect(full).toMatchObject({ status: 507, json: { error: { code: "CONTEXT_FILE_DISK_FULL", message: "The node has no free disk space for this file." } } });
      expect(filesUnder(projectTaskUploads.dir).map((f) => fs.statSync(f).size).sort((x, y) => x - y)).toEqual([5 * MiB, 26 * MiB, 26 * MiB]);
      await expectPromptClose();
    }, 60_000);
  });
});
